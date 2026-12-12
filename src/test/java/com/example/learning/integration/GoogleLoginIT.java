package com.example.learning.integration;

import com.example.learning.service.EmailService;
import com.example.learning.messaging.EmailProducer;
import com.example.learning.service.GoogleTokenVerifier;
import com.example.learning.service.GoogleTokenVerifier.GoogleIdentity;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.security.authentication.BadCredentialsException;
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
import java.util.List;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

/** Google login na pravom MySQL-u i Redisu; provera Google tokena je mokovana. */
@SpringBootTest(
        webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = {
                "spring.flyway.enabled=true",
                "spring.jpa.hibernate.ddl-auto=validate",
                "spring.datasource.driver-class-name=com.mysql.cj.jdbc.Driver"
        })
@ActiveProfiles("test")
@Testcontainers
class GoogleLoginIT {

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

    @MockitoBean EmailService emailService;
    @MockitoBean EmailProducer emailProducer;
    @MockitoBean GoogleTokenVerifier googleTokenVerifier;

    @Value("${local.server.port}")
    int port;

    private final HttpClient http = HttpClient.newHttpClient();

    private record Resp(int status, String body, List<String> cookies) {}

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
        return new Resp(r.statusCode(), r.body(), r.headers().allValues("set-cookie"));
    }

    @Test
    void googleLoginCreatesVerifiedUserAndIssuesTokens() throws Exception {
        String email = "google-" + UUID.randomUUID() + "@test.com";
        when(googleTokenVerifier.verify("good-token"))
                .thenReturn(new GoogleIdentity(email, "Gina", "Google"));

        Resp login = call("POST", "/api/v1/auth/google", "{\"idToken\":\"good-token\"}", null);
        assertEquals(200, login.status(), login.body());
        assertTrue(login.cookies().stream().anyMatch(c -> c.startsWith("refreshToken=")), login.cookies().toString());

        Matcher m = Pattern.compile("\"accessToken\"\\s*:\\s*\"([^\"]+)\"").matcher(login.body());
        assertTrue(m.find(), login.body());

        Resp me = call("GET", "/api/v1/auth/me", null, m.group(1));
        assertEquals(200, me.status(), me.body());
        assertTrue(me.body().contains(email), me.body());

        // drugi login istim nalogom radi i ne pravi duplikat
        assertEquals(200, call("POST", "/api/v1/auth/google", "{\"idToken\":\"good-token\"}", null).status());
    }

    @Test
    void invalidGoogleTokenIsRejected() throws Exception {
        when(googleTokenVerifier.verify("bad-token"))
                .thenThrow(new BadCredentialsException("Invalid Google token"));

        Resp r = call("POST", "/api/v1/auth/google", "{\"idToken\":\"bad-token\"}", null);
        assertEquals(401, r.status(), r.body());
    }
}