package com.example.learning.service;

import com.example.learning.dto.auth.AuthResponse;

public interface GoogleAuthService {

    AuthResponse login(String idToken);
}