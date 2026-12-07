package com.example.learning.service;

import com.example.learning.dto.ChatTurn;

import java.util.List;

public interface ChatService {
    String chat(String message, List<ChatTurn> history, boolean signedIn);
}