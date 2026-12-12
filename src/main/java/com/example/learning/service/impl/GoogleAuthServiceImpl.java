package com.example.learning.service.impl;

import com.example.learning.dto.auth.AuthResponse;
import com.example.learning.entity.RefreshToken;
import com.example.learning.entity.Role;
import com.example.learning.entity.User;
import com.example.learning.repository.RoleRepository;
import com.example.learning.repository.UserRepository;
import com.example.learning.security.JwtUtil;
import com.example.learning.service.GoogleAuthService;
import com.example.learning.service.GoogleTokenVerifier;
import com.example.learning.service.GoogleTokenVerifier.GoogleIdentity;
import com.example.learning.service.RefreshTokenService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Date;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class GoogleAuthServiceImpl implements GoogleAuthService {

    private final GoogleTokenVerifier googleTokenVerifier;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final RefreshTokenService refreshTokenService;

    @Override
    @Transactional
    public AuthResponse login(String idToken) {
        GoogleIdentity identity = googleTokenVerifier.verify(idToken);

        User user = userRepository.findByEmail(identity.email()).orElse(null);
        if (user == null) {
            user = createUser(identity);
        } else if (user.isEmailVerified() && !Boolean.TRUE.equals(user.getEnabled())) {
            throw new DisabledException("Account is disabled");
        } else if (!user.isEmailVerified()) {
            // Google je potvrdio vlasnistvo nad mejlom. Lozinku menjamo nasumicnom da neko ko je
            // unapred registrovao tudj mejl ne zadrzi pristup.
            user.setEmailVerified(true);
            user.setEnabled(true);
            user.setPassword(randomPasswordHash());
            userRepository.save(user);
        }

        String accessToken = jwtUtil.generateToken(user);
        RefreshToken refreshToken = refreshTokenService.createRefreshToken(user);
        log.info("Google login successful for email: {}", identity.email());
        return new AuthResponse(accessToken, refreshToken.getToken());
    }

    private User createUser(GoogleIdentity identity) {
        User user = new User();
        user.setEmail(identity.email());
        user.setFirstName(blankToDefault(identity.firstName(), "Google"));
        user.setLastName(blankToDefault(identity.lastName(), "User"));
        user.setPassword(randomPasswordHash());
        user.setEnabled(true);
        user.setEmailVerified(true);
        user.setCreatedAt(new Date());
        Role role = roleRepository.findByName("ROLE_USER");
        user.getRoles().add(role);
        return userRepository.save(user);
    }

    private String randomPasswordHash() {
        return passwordEncoder.encode(UUID.randomUUID().toString());
    }

    private static String blankToDefault(String value, String def) {
        return (value == null || value.isBlank()) ? def : value;
    }
}