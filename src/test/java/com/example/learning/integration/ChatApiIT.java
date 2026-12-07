package com.example.learning.integration;

import com.example.learning.messaging.EmailProducer;
import com.example.learning.service.EmailService;
import com.example.learning.service.LlmClient;
import org.junit.jupiter.api.Test;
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
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

/**
 * Chat endpoint je javan (gost moze da pise), validira ulaz i vraca 503 kad asistent nije dostupan.
 * Provajder je mokovan, pa test nikad ne zove pravi API.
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
class ChatApiIT {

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

    @MockitoBean
    LlmClient llmClient;

    @Value("${local.server.port}")
    int port;

    private final HttpClient http = HttpClient.newHttpClient();

    private HttpResponse<String> post(String json) throws Exception {
        HttpRequest request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/api/v1/chat"))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(json))
                .build();
        return http.send(request, HttpResponse.BodyHandlers.ofString());
    }

    @Test
    void anonymousVisitorCanChat() throws Exception {
        when(llmClient.isConfigured()).thenReturn(true);
        when(llmClient.generate(any())).thenReturn(Map.of("candidates", List.of(Map.of("content",
                Map.of("role", "model", "parts", List.of(Map.of("text", "Hello from the assistant")))))));

        HttpResponse<String> response = post("{\"message\":\"hi\",\"history\":[]}");

        assertEquals(200, response.statusCode());
        assertTrue(response.body().contains("Hello from the assistant"));
    }

    @Test
    void blankMessageIsRejected() throws Exception {
        assertEquals(400, post("{\"message\":\"   \"}").statusCode());
    }

    @Test
    void unavailableAssistantReturns503() throws Exception {
        when(llmClient.isConfigured()).thenReturn(false);

        assertEquals(503, post("{\"message\":\"hi\"}").statusCode());
    }
}