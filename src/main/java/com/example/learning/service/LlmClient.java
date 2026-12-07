package com.example.learning.service;

import java.util.Map;

/** Tanak interfejs ka LLM provajderu (u testovima se moka, da CI nikad ne zove pravi API). */
public interface LlmClient {
    boolean isConfigured();

    Map<String, Object> generate(Map<String, Object> request);
}