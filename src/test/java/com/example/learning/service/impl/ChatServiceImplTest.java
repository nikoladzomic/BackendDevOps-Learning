package com.example.learning.service.impl;

import com.example.learning.dto.ChatTurn;
import com.example.learning.dto.OrderDTO;
import com.example.learning.entity.OrderStatus;
import com.example.learning.entity.Product;
import com.example.learning.exception.ChatUnavailableException;
import com.example.learning.repository.ProductRepository;
import com.example.learning.service.LlmClient;
import com.example.learning.service.OrderService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.data.domain.Pageable;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class ChatServiceImplTest {

    @Mock
    LlmClient llmClient;

    @Mock
    ProductRepository productRepository;

    @Mock
    OrderService orderService;

    private ChatServiceImpl service(int dailyLimit) {
        when(llmClient.isConfigured()).thenReturn(true);
        return new ChatServiceImpl(llmClient, productRepository, orderService, dailyLimit);
    }

    private static Map<String, Object> textResponse(String text) {
        return Map.of("candidates", List.of(Map.of("content",
                Map.of("role", "model", "parts", List.of(Map.of("text", text))))));
    }

    private static Map<String, Object> toolCallResponse(String name, Map<String, Object> args) {
        return Map.of("candidates", List.of(Map.of("content",
                Map.of("role", "model", "parts", List.of(
                        Map.of("functionCall", Map.of("name", name, "args", args)))))));
    }

    @Test
    void plainAnswerIsReturned() {
        ChatServiceImpl service = service(10);
        when(llmClient.generate(any())).thenReturn(textResponse("Hello"));

        assertEquals("Hello", service.chat("hi", null, false));
    }

    @Test
    void searchToolIsExecutedAndResultSentBackToModel() {
        ChatServiceImpl service = service(10);
        Product product = mock(Product.class);
        when(product.getName()).thenReturn("Laptop X");
        when(product.getPrice()).thenReturn(new BigDecimal("999.00"));
        when(product.getStock()).thenReturn(3);
        when(product.getDescription()).thenReturn("Fast laptop");
        when(productRepository.searchForChat(eq("laptop"), any(), any(Pageable.class)))
                .thenReturn(List.of(product));
        when(llmClient.generate(any()))
                .thenReturn(toolCallResponse("search_products", Map.of("query", "laptop")))
                .thenReturn(textResponse("We have Laptop X"));

        String answer = service.chat("any laptops?", null, false);

        assertEquals("We have Laptop X", answer);
        verify(productRepository).searchForChat(eq("laptop"), any(), any(Pageable.class));
        verify(llmClient, times(2)).generate(any());
    }

    @Test
    void searchFallsBackToOtherProductsWhenKeywordHasNoMatch() {
        ChatServiceImpl service = service(10);
        Product product = mock(Product.class);
        when(product.getName()).thenReturn("Wireless Headphones");
        when(product.getPrice()).thenReturn(new BigDecimal("79.90"));
        when(product.getStock()).thenReturn(5);
        when(product.getDescription()).thenReturn("Bluetooth");
        when(productRepository.searchForChat(eq("slusalice"), any(), any(Pageable.class)))
                .thenReturn(List.of());
        when(productRepository.searchForChat(eq(""), any(), any(Pageable.class)))
                .thenReturn(List.of(product));
        when(llmClient.generate(any()))
                .thenReturn(toolCallResponse("search_products", Map.of("query", "slusalice")))
                .thenReturn(textResponse("No exact match"));

        service.chat("slusalice do 100", null, false);

        verify(productRepository).searchForChat(eq("slusalice"), any(), any(Pageable.class));
        verify(productRepository).searchForChat(eq(""), any(), any(Pageable.class));
    }

    @Test
    void ordersToolIsBlockedForGuests() {
        ChatServiceImpl service = service(10);
        when(llmClient.generate(any()))
                .thenReturn(toolCallResponse("get_my_orders", Map.of()))
                .thenReturn(textResponse("Please sign in"));

        service.chat("my orders?", null, false);

        verify(orderService, never()).getMyOrders();
    }

    @Test
    void ordersToolWorksForSignedInUser() {
        ChatServiceImpl service = service(10);
        OrderDTO order = new OrderDTO();
        order.setId(5L);
        order.setStatus(OrderStatus.CONFIRMED);
        order.setTotalPrice(BigDecimal.TEN);
        order.setItems(List.of());
        order.setCreatedAt(Instant.now());
        when(orderService.getMyOrders()).thenReturn(List.of(order));
        when(llmClient.generate(any()))
                .thenReturn(toolCallResponse("get_my_orders", Map.of()))
                .thenReturn(textResponse("Your order is confirmed"));

        String answer = service.chat("my orders?", null, true);

        assertEquals("Your order is confirmed", answer);
        verify(orderService).getMyOrders();
    }

    @Test
    void dailyLimitIsEnforced() {
        ChatServiceImpl service = service(1);
        when(llmClient.generate(any())).thenReturn(textResponse("ok"));

        service.chat("one", null, false);

        assertThrows(ChatUnavailableException.class, () -> service.chat("two", null, false));
    }

    @Test
    void notConfiguredAssistantIsUnavailable() {
        when(llmClient.isConfigured()).thenReturn(false);
        ChatServiceImpl service = new ChatServiceImpl(llmClient, productRepository, orderService, 10);

        assertThrows(ChatUnavailableException.class, () -> service.chat("hi", null, false));
        verify(llmClient, never()).generate(any());
    }

    @SuppressWarnings("unchecked")
    @Test
    void historyIsTrimmed() {
        ChatServiceImpl service = service(10);
        when(llmClient.generate(any())).thenReturn(textResponse("ok"));
        List<ChatTurn> history = new ArrayList<>();
        for (int i = 0; i < 15; i++) {
            history.add(new ChatTurn(i % 2 == 0 ? "user" : "model", "message " + i));
        }

        service.chat("latest", history, false);

        ArgumentCaptor<Map<String, Object>> captor = ArgumentCaptor.forClass(Map.class);
        verify(llmClient).generate(captor.capture());
        List<Object> contents = (List<Object>) captor.getValue().get("contents");
        assertTrue(contents.size() <= 11, "history must be limited, was " + contents.size());
    }
}