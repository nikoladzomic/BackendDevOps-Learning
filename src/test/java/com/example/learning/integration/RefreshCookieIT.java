package com.example.learning.integration;

import com.example.learning.dto.EmailMessage;
import com.example.learning.messaging.EmailProducer;
import com.example.learning.service.EmailService;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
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

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.verify;

/** Refresh token cookie: putanja mora da pokriva /api/v1/auth, a bez cookie-ja refresh vraca 401. */
@SpringBootTest(
        webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = {
                "spring.flyway.enabled=true",
                "spring.jpa.hibernate.ddl-auto=validate",
                "spring.datasource.driver-class-name=com.mysql.cj.jdbc.Driver"
        })
@ActiveProfiles("test")
@Testcontainers
class RefreshCookieIT {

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

    @Value("${local.server.port}")
    int port;

    private final HttpClient http = HttpClient.newHttpClient();

    private record Resp(int status, String body, List<String> cookies) {}

    private Resp call(String method, String path, String json, String cookie) throws Exception {
        HttpRequest.Builder b = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path))
                .header("Content-Type", "application/json");
        if (cookie != null) {
            b.header("Cookie", cookie);
        }
        b.method(method, json == null
                ? HttpRequest.BodyPublishers.noBody()
                : HttpRequest.BodyPublishers.ofString(json));
        HttpResponse<String> r = http.send(b.build(), HttpResponse.BodyHandlers.ofString());
        return new Resp(r.statusCode(), r.body(), r.headers().allValues("set-cookie"));
    }

    @Test
    void refreshWithoutCookieReturns401() throws Exception {
        Resp r = call("POST", "/api/v1/auth/refresh", null, null);
        assertEquals(401, r.status(), r.body());
    }

    @Test
    void loginCookieCoversRefreshEndpointAndRefreshWorks() throws Exception {
        String email = "cookie-" + UUID.randomUUID() + "@test.com";
        String pass = "Passw0rd!123";
        assertEquals(200, call("POST", "/api/v1/auth/register",
                "{\"email\":\"" + email + "\",\"password\":\"" + pass + "\",\"firstName\":\"T\",\"lastName\":\"U\"}", null).status());

        ArgumentCaptor<EmailMessage> msg = ArgumentCaptor.forClass(EmailMessage.class);
        verify(emailProducer, atLeastOnce()).sendEmailMessage(msg.capture());
        String link = msg.getAllValues().stream()
                .filter(m -> "VERIFICATION".equals(m.getType()) && email.equals(m.getTo()))
                .reduce((a, b) -> b).orElseThrow().getLink();
        String token = link.substring(link.indexOf("token=") + "token=".length());
        assertEquals(200, call("GET", "/api/v1/auth/verify?token=" + token, null, null).status());

        Resp login = call("POST", "/api/v1/auth/login",
                "{\"email\":\"" + email + "\",\"password\":\"" + pass + "\"}", null);
        assertEquals(200, login.status(), login.body());
        String setCookie = login.cookies().stream()
                .filter(c -> c.startsWith("refreshToken=")).findFirst().orElseThrow();
        assertTrue(setCookie.contains("Path=/api/v1/auth"), setCookie);

        String cookieValue = setCookie.substring(0, setCookie.indexOf(';'));
        Resp refreshed = call("POST", "/api/v1/auth/refresh", null, cookieValue);
        assertEquals(200, refreshed.status(), refreshed.body());
    }
}