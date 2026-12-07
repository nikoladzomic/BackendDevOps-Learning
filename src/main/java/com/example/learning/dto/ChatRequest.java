package com.example.learning.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.List;

public record ChatRequest(
        @NotBlank @Size(max = 500) String message,
        @Size(max = 20) List<ChatTurn> history) {
}