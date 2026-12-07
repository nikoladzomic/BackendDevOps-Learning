package com.example.learning.dto;

import jakarta.validation.constraints.Size;

public record ChatTurn(
        @Size(max = 20) String role,
        @Size(max = 2000) String text) {
}