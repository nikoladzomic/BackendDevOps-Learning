package com.example.learning.dto;

public record PublicConfigDTO(boolean demoMode, boolean demoBanner, boolean chatEnabled) {

    public PublicConfigDTO(boolean demoMode) {
        this(demoMode, demoMode, false);
    }
}