package com.example.learning.dto;

public record PublicConfigDTO(boolean demoMode, boolean demoBanner, boolean chatEnabled, String googleClientId) {

    public PublicConfigDTO(boolean demoMode, boolean demoBanner, boolean chatEnabled) {
        this(demoMode, demoBanner, chatEnabled, "");
    }

    public PublicConfigDTO(boolean demoMode) {
        this(demoMode, demoMode, false, "");
    }
}