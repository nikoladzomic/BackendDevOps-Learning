package com.example.learning.service.impl;

import com.example.learning.exception.ChatUnavailableException;
import com.example.learning.service.LlmClient;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import java.net.http.HttpClient;
import java.time.Duration;
import java.util.Map;

@Slf4j
@Component
public class GeminiClient implements LlmClient {

    private static final String BASE_URL = "https://generativelanguage.googleapis.com/v1beta";

    private final RestClient restClient;
    private final String apiKey;
    private final String model;

    public GeminiClient(@Value("${app.chat.api-key:}") String apiKey,
                        @Value("${app.chat.model:gemini-3.5-flash-lite}") String model) {
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.model = model;

        JdkClientHttpRequestFactory factory = new JdkClientHttpRequestFactory(
                HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build());
        factory.setReadTimeout(Duration.ofSeconds(25));
        this.restClient = RestClient.builder()
                .baseUrl(BASE_URL)
                .requestFactory(factory)
                .build();
    }

    @Override
    public boolean isConfigured() {
        return !apiKey.isBlank();
    }

    @Override
    public Map<String, Object> generate(Map<String, Object> request) {
        try {
            return restClient.post()
                    .uri("/models/{model}:generateContent", model)
                    .header("x-goog-api-key", apiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(request)
                    .retrieve()
                    .body(new ParameterizedTypeReference<Map<String, Object>>() {});
        } catch (RestClientResponseException e) {
            // Ne logujemo telo zahteva ni kljuc, samo status
            log.warn("Gemini API returned status {}", e.getStatusCode().value());
            if (e.getStatusCode().value() == 429) {
                throw new ChatUnavailableException("The assistant is busy right now. Please try again in a minute.");
            }
            throw new ChatUnavailableException("The assistant is unavailable right now.");
        } catch (Exception e) {
            log.warn("Gemini API call failed: {}", e.getClass().getSimpleName());
            throw new ChatUnavailableException("The assistant is unavailable right now.");
        }
    }
}