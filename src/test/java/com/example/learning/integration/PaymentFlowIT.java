package com.example.learning.integration;

import com.example.learning.dto.EmailMessage;
import com.example.learning.messaging.EmailProducer;
import com.example.learning.service.EmailService;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.mysql.MySQLContainer;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.verify;

/**
 * Checkout: placanje (demo) se obavlja pri kreiranju porudzbine, status je odmah CONFIRMED.
 * Posebna klasa da ne probije login rate limit (10/min po IP) iz OrderFlowIT.
 */
@SpringBootTest(
        webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = {
                "spring.flyway.enabled=true",
                "spring.jpa.hibernate.ddl-auto=validate",
                "spring.datasource.driver-class-name=com.mysql.cj.jdbc.Driver"
        })
@ActiveProfiles("test")
@Testcontainers
class PaymentFlowIT {

    @Container
    @ServiceConnection
    static MySQLContainer mysql = new MySQLContainer("mysql:8.0");

    @Container
    static GenericContainer<?> redis = new GenericContainer<>("redis:7-alpine").withExposedPorts(6379);

    @DynamicPropertySource
    static void redisProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.data.redis.host", redis::getHost);
        registry.add("spring.data.redis.port", () -> redis.getMappedPort(6379));
    }

    @MockitoBean
    EmailService emailService;

    @MockitoBean
    EmailProducer emailProducer;

    @Autowired
    JdbcTemplate jdbc;

    @Value("${local.server.port}")
    int port;

    private final HttpClient http = HttpClient.newHttpClient();

    private record Resp(int status, String body) {}

    private Resp call(String method, String path, String json, String bearer) throws Exception {
        HttpRequest.Builder b = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path))
                .header("Content-Type", "application/json");
        if (bearer != null) {
            b.header("Authorization", "Bearer " + bearer);
        }
        b.method(method, json == null
                ? HttpRequest.BodyPublishers.noBody()
                : HttpRequest.BodyPublishers.ofString(json));
        HttpResponse<String> r = http.send(b.build(), HttpResponse.BodyHandlers.ofString());
        return new Resp(r.statusCode(), r.body());
    }

    private String newVerifiedUserToken() throws Exception {
        String email = "pay-" + UUID.randomUUID() + "@test.com";
        String reg = """
                {"email":"%s","password":"Passw0rd!123","firstName":"Test","lastName":"User"}""".formatted(email);
        assertEquals(200, call("POST", "/api/v1/auth/register", reg, null).status());

        ArgumentCaptor<EmailMessage> msg = ArgumentCaptor.forClass(EmailMessage.class);
        verify(emailProducer, atLeastOnce()).sendEmailMessage(msg.capture());
        String last = msg.getAllValues().stream()
                .filter(m -> "VERIFICATION".equals(m.getType()) && email.equals(m.getTo()))
                .reduce((a, b) -> b)
                .orElseThrow()
                .getLink();
        String token = last.substring(last.indexOf("token=") + "token=".length());
        assertEquals(200, call("GET", "/api/v1/auth/verify?token=" + token, null, null).status());

        String login = """
                {"email":"%s","password":"Passw0rd!123"}""".formatted(email);
        return accessToken(call("POST", "/api/v1/auth/login", login, null));
    }

    private String adminToken() throws Exception {
        return accessToken(call("POST", "/api/v1/auth/login",
                "{\"email\":\"admin@admin.com\",\"password\":\"admin123\"}", null));
    }

    private static String accessToken(Resp r) {
        assertEquals(200, r.status(), r.body());
        Matcher m = Pattern.compile("\"accessToken\"\\s*:\\s*\"([^\"]+)\"").matcher(r.body());
        assertTrue(m.find(), r.body());
        return m.group(1);
    }

    private long newProduct(int stock) {
        String name = "IT-pay-product-" + UUID.randomUUID();
        jdbc.update("INSERT INTO products (name, price, stock, active, created_at) "
                + "VALUES (?, 10.00, ?, b'1', NOW(6))", name, stock);
        return jdbc.queryForObject("SELECT id FROM products WHERE name = ?", Long.class, name);
    }

    private long placeOrder(String userToken, long productId, int quantity) throws Exception {
        String item = "{\"productId\":" + productId + ",\"quantity\":" + quantity + "}";
        assertEquals(200, call("POST", "/api/v1/cart/items", item, userToken).status());
        Resp order = call("POST", "/api/v1/orders", null, userToken);
        assertEquals(201, order.status(), order.body());
        Matcher m = Pattern.compile("\"id\"\\s*:\\s*(\\d+)").matcher(order.body());
        assertTrue(m.find(), order.body());
        return Long.parseLong(m.group(1));
    }

    @Test
    void checkoutCreatesPaidConfirmedOrderAndClearsCart() throws Exception {
        String user = newVerifiedUserToken();
        long orderId = placeOrder(user, newProduct(5), 1);

        Resp order = call("GET", "/api/v1/orders/" + orderId, null, user);
        assertEquals(200, order.status(), order.body());
        assertTrue(order.body().contains("CONFIRMED"), order.body());
        assertTrue(order.body().contains("\"paidAt\":\""), order.body());

        Resp cart = call("GET", "/api/v1/cart", null, user);
        assertEquals(200, cart.status(), cart.body());
        assertTrue(cart.body().contains("\"items\":[]"), cart.body());
    }

    @Test
    void adminCannotSetPaidStatusAndOrderFlowsToDelivered() throws Exception {
        String user = newVerifiedUserToken();
        long orderId = placeOrder(user, newProduct(5), 1);
        String admin = adminToken();

        assertNotEquals(200, call("PATCH", "/api/v1/admin/orders/" + orderId + "/status?status=PAID",
                null, admin).status());
        assertEquals(200, call("PATCH", "/api/v1/admin/orders/" + orderId + "/status?status=SHIPPED",
                null, admin).status());
        assertEquals(200, call("PATCH", "/api/v1/admin/orders/" + orderId + "/status?status=DELIVERED",
                null, admin).status());
    }
}