package com.example.learning.controller;

import com.example.learning.config.ApiConstants;
import com.example.learning.dto.PublicConfigDTO;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping(ApiConstants.API_V1 + "/config")
public class ConfigController {

    private final boolean demoMode;

    @Value("${app.demo-banner:false}")
    private boolean demoBanner;

    @Value("${app.chat.api-key:}")
    private String chatApiKey = "";

    @Value("${app.google.client-id:}")
    private String googleClientId = "";

    public ConfigController(@Value("${app.demo-mode:false}") boolean demoMode) {
        this.demoMode = demoMode;
    }

    @GetMapping
    public PublicConfigDTO getConfig() {
        return new PublicConfigDTO(demoMode, demoBanner, !chatApiKey.isBlank(), googleClientId);
    }
}