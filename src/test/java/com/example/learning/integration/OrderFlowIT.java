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
        assertTrue(order.body().contains("CONFIRMED"), order.body());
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

    private String adminToken() throws Exception {
        Resp r = call("POST", "/api/v1/auth/login",
                "{\"email\":\"admin@admin.com\",\"password\":\"admin123\"}", null);
        assertEquals(200, r.status(), r.body());
        Matcher m = Pattern.compile("\"accessToken\"\\s*:\\s*\"([^\"]+)\"").matcher(r.body());
        assertTrue(m.find(), r.body());
        return m.group(1);
    }

    private long placeOrder(String userToken, long productId, int quantity) throws Exception {
        assertEquals(200, call("POST", "/api/v1/cart/items", addItemJson(productId, quantity), userToken).status());
        Resp order = call("POST", "/api/v1/orders", null, userToken);
        assertEquals(201, order.status(), order.body());
        Matcher m = Pattern.compile("\"id\"\\s*:\\s*(\\d+)").matcher(order.body());
        assertTrue(m.find(), order.body());
        return Long.parseLong(m.group(1));
    }

    @Test
    void cancellingOrderRestoresStock() throws Exception {
        String user = newVerifiedUserToken();
        long productId = newProduct(10);
        long orderId = placeOrder(user, productId, 2);
        assertEquals(8, stockOf(productId));

        Resp cancel = call("PATCH", "/api/v1/admin/orders/" + orderId + "/status?status=CANCELLED",
                null, adminToken());
        assertEquals(200, cancel.status(), cancel.body());
        assertTrue(cancel.body().contains("CANCELLED"), cancel.body());
        assertEquals(10, stockOf(productId));
    }

    @Test
    void cancelledOrderCannotBeReopened() throws Exception {
        String user = newVerifiedUserToken();
        long productId = newProduct(5);
        long orderId = placeOrder(user, productId, 1);
        String admin = adminToken();

        assertEquals(200, call("PATCH", "/api/v1/admin/orders/" + orderId + "/status?status=CANCELLED",
                null, admin).status());
        assertEquals(409, call("PATCH", "/api/v1/admin/orders/" + orderId + "/status?status=CONFIRMED",
                null, admin).status());
        assertEquals(5, stockOf(productId));
    }

    @Test
    void concurrentPurchaseOfLastItemSellsOnlyOnce() throws Exception {
        long productId = newProduct(1);
        String u1 = newVerifiedUserToken();
        String u2 = newVerifiedUserToken();
        assertEquals(200, call("POST", "/api/v1/cart/items", addItemJson(productId, 1), u1).status());
        assertEquals(200, call("POST", "/api/v1/cart/items", addItemJson(productId, 1), u2).status());

        java.util.concurrent.ExecutorService pool = java.util.concurrent.Executors.newFixedThreadPool(2);
        java.util.concurrent.CountDownLatch start = new java.util.concurrent.CountDownLatch(1);
        java.util.List<java.util.concurrent.Future<Integer>> futures = new java.util.ArrayList<>();
        for (String token : java.util.List.of(u1, u2)) {
            futures.add(pool.submit(() -> {
                start.await();
                return call("POST", "/api/v1/orders", null, token).status();
            }));
        }
        start.countDown();

        java.util.List<Integer> statuses = new java.util.ArrayList<>();
        for (java.util.concurrent.Future<Integer> f : futures) {
            statuses.add(f.get(30, java.util.concurrent.TimeUnit.SECONDS));
        }
        pool.shutdown();

        assertEquals(1, statuses.stream().filter(s -> s == 201).count(), statuses.toString());
        assertEquals(1, statuses.stream().filter(s -> s == 409).count(), statuses.toString());
        assertEquals(0, stockOf(productId));
    }
}