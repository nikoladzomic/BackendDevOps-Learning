package com.example.learning.service.impl;

import com.example.learning.repository.UserRepository;
import com.example.learning.service.LoginAttemptService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

@Slf4j
@Service
@RequiredArgsConstructor
public class LoginAttemptServiceImpl implements LoginAttemptService {

    private static final int MAX_ATTEMPTS = 5;
    private static final int LOCK_DURATION_MINUTES = 15;

    private final UserRepository userRepository;

    // Nepostojeci email se tiho ignorise: izuzetak bi otkrio da nalog ne postoji.

    @Override
    @Transactional
    public void loginFailed(String email) {
        userRepository.findByEmail(email).ifPresent(user -> {
            user.setFailedLoginAttempts(user.getFailedLoginAttempts() + 1);

            if (user.getFailedLoginAttempts() >= MAX_ATTEMPTS) {
                user.setLockedUntil(Instant.now().plus(LOCK_DURATION_MINUTES, ChronoUnit.MINUTES));
                log.warn("Account locked for user: {} until {}", email, user.getLockedUntil());
            }

            userRepository.save(user);
        });
    }

    @Override
    @Transactional
    public void loginSucceeded(String email) {
        userRepository.findByEmail(email).ifPresent(user -> {
            user.setFailedLoginAttempts(0);
            user.setLockedUntil(null);
            userRepository.save(user);
        });
    }

    @Override
    public boolean isLocked(String email) {
        return userRepository.findByEmail(email)
                .map(user -> user.getLockedUntil() != null
                        && Instant.now().isBefore(user.getLockedUntil()))
                .orElse(false);
    }
}