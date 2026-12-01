package com.example.learning.integration;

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
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.verify;

/**
 * Tok porudzbine na pravom MySQL-u i Redisu: korpa -> porudzbina -> zalihe.
 * Mejl i RabbitMQ producer su mokovani.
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
class OrderFlowIT {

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

    /** Registruje, verifikuje i uloguje novog korisnika; vraca access token. */
    private String newVerifiedUserToken() throws Exception {
        String email = "order-" + UUID.randomUUID() + "@test.com";
        String reg = """
                {"email":"%s","password":"Passw0rd!123","firstName":"Test","lastName":"User"}""".formatted(email);
        assertEquals(200, call("POST", "/api/v1/auth/register", reg, null).status());

        ArgumentCaptor<String> link = ArgumentCaptor.forClass(String.class);
        verify(emailService, atLeastOnce()).sendVerificationEmail(eq(email), link.capture());
        String last = link.getAllValues().getLast();
        String token = last.substring(last.indexOf("token=") + "token=".length());
        assertEquals(200, call("GET", "/api/v1/auth/verify?token=" + token, null, null).status());

        String login = """
                {"email":"%s","password":"Passw0rd!123"}""".formatted(email);
        Resp r = call("POST", "/api/v1/auth/login", login, null);
        assertEquals(200, r.status(), r.body());
        Matcher m = Pattern.compile("\"accessToken\"\\s*:\\s*\"([^\"]+)\"").matcher(r.body());
        assertTrue(m.find(), r.body());
        return m.group(1);
    }

    private long newProduct(int stock) {
        String name = "IT-product-" + UUID.randomUUID();
        jdbc.update("INSERT INTO products (name, price, stock, active, created_at) "
                + "VALUES (?, 10.00, ?, b'1', NOW(6))", name, stock);
        return jdbc.queryForObject("SELECT id FROM products WHERE name = ?", Long.class, name);
    }

    private int stockOf(long productId) {
        return jdbc.queryForObject("SELECT stock FROM products WHERE id = ?", Integer.class, productId);
    }

    private static String addItemJson(long productId, int quantity) {
        return "{\"productId\":" + productId + ",\"quantity\":" + quantity + "}";
    }

    @Test
    void orderCreatedFromCartDecreasesStock() throws Exception {
        String token = newVerifiedUserToken();
        long productId = newProduct(10);

        assertEquals(200, call("POST", "/api/v1/cart/items", addItemJson(productId, 2), token).status());

        Resp order = call("POST", "/api/v1/orders", null, token);
        assertEquals(201, order.status(), order.body());
        assertTrue(order.body().contains("PENDING"), order.body());
        assertEquals(8, stockOf(productId));
    }

    @Test
    void notEnoughStockIsRejectedAndStockUntouched() throws Exception {
        String token = newVerifiedUserToken();
        long productId = newProduct(3);

        Resp add = call("POST", "/api/v1/cart/items", addItemJson(productId, 5), token);
        int status = add.status() == 200
                ? call("POST", "/api/v1/orders", null, token).status()
                : add.status();

        assertEquals(409, status);
        assertEquals(3, stockOf(productId));
    }

    @Test
    void orderFromEmptyCartIsRejected() throws Exception {
        String token = newVerifiedUserToken();
        assertEquals(409, call("POST", "/api/v1/orders", null, token).status());
    }
}