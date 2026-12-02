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
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.verify;

/**
 * End-to-end tok autentifikacije na pravom MySQL-u (Flyway) i pravom Redisu:
 * register -> verifikacioni mejl -> verify -> login -> /me.
 * Slanje mejla je mokovano, link se hvata iz poziva EmailService.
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
class AuthFlowIT {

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

    private static String registerJson(String email) {
        return """
                {"email":"%s","password":"Passw0rd!123","firstName":"Test","lastName":"User"}"""
                .formatted(email);
    }

    private static String loginJson(String email, String password) {
        return """
                {"email":"%s","password":"%s"}""".formatted(email, password);
    }

    private String captureVerificationToken(String email) {
        ArgumentCaptor<EmailMessage> msg = ArgumentCaptor.forClass(EmailMessage.class);
        verify(emailProducer, atLeastOnce()).sendEmailMessage(msg.capture());
        String last = msg.getAllValues().stream()
                .filter(m -> "VERIFICATION".equals(m.getType()) && email.equals(m.getTo()))
                .reduce((a, b) -> b)
                .orElseThrow()
                .getLink();
        assertTrue(last.contains("token="), "Link ne sadrzi token: " + last);
        return last.substring(last.indexOf("token=") + "token=".length());
    }

    @Test
    void registerVerifyLoginAndMe() throws Exception {
        String email = "flow-" + UUID.randomUUID() + "@test.com";

        assertEquals(200, call("POST", "/api/v1/auth/register", registerJson(email), null).status());

        String token = captureVerificationToken(email);
        assertEquals(200, call("GET", "/api/v1/auth/verify?token=" + token, null, null).status());

        Resp login = call("POST", "/api/v1/auth/login", loginJson(email, "Passw0rd!123"), null);
        assertEquals(200, login.status(), login.body());
        assertTrue(login.cookies().stream().anyMatch(c -> c.startsWith("refreshToken=")),
                "Nedostaje refreshToken cookie: " + login.cookies());

        Matcher m = Pattern.compile("\"accessToken\"\\s*:\\s*\"([^\"]+)\"").matcher(login.body());
        assertTrue(m.find(), "Nema accessToken u odgovoru: " + login.body());

        Resp me = call("GET", "/api/v1/auth/me", null, m.group(1));
        assertEquals(200, me.status(), me.body());
        assertTrue(me.body().contains(email), me.body());
    }

    @Test
    void configReportsDemoModeOff() throws Exception {
        Resp r = call("GET", "/api/v1/config", null, null);
        assertEquals(200, r.status(), r.body());
        assertTrue(r.body().contains("\"demoMode\":false"), r.body());
    }

    @Test
    void loginBeforeVerificationIsRejected() throws Exception {
        String email = "unverified-" + UUID.randomUUID() + "@test.com";
        assertEquals(200, call("POST", "/api/v1/auth/register", registerJson(email), null).status());

        Resp login = call("POST", "/api/v1/auth/login", loginJson(email, "Passw0rd!123"), null);
        assertNotEquals(200, login.status(), "Neverifikovan nalog ne sme da se uloguje: " + login.body());
    }

    @Test
    void duplicateRegistrationReturnsConflict() throws Exception {
        String email = "dup-" + UUID.randomUUID() + "@test.com";
        assertEquals(200, call("POST", "/api/v1/auth/register", registerJson(email), null).status());
        assertEquals(409, call("POST", "/api/v1/auth/register", registerJson(email), null).status());
    }

    @Test
    void loginDoesNotRevealWhetherAccountExists() throws Exception {
        String verified = "enum-ok-" + UUID.randomUUID() + "@test.com";
        assertEquals(200, call("POST", "/api/v1/auth/register", registerJson(verified), null).status());
        String token = captureVerificationToken(verified);
        assertEquals(200, call("GET", "/api/v1/auth/verify?token=" + token, null, null).status());

        String unverified = "enum-unv-" + UUID.randomUUID() + "@test.com";
        assertEquals(200, call("POST", "/api/v1/auth/register", registerJson(unverified), null).status());

        String wrong = "WrongPass!999";
        Resp wrongPassword = call("POST", "/api/v1/auth/login", loginJson(verified, wrong), null);
        Resp unknownEmail = call("POST", "/api/v1/auth/login",
                loginJson("ghost-" + UUID.randomUUID() + "@test.com", wrong), null);
        Resp unverifiedWrongPassword = call("POST", "/api/v1/auth/login", loginJson(unverified, wrong), null);

        assertEquals(401, wrongPassword.status(), wrongPassword.body());
        assertEquals(wrongPassword.status(), unknownEmail.status());
        assertEquals(wrongPassword.body(), unknownEmail.body());
        assertEquals(wrongPassword.status(), unverifiedWrongPassword.status());
        assertEquals(wrongPassword.body(), unverifiedWrongPassword.body());
    }
}