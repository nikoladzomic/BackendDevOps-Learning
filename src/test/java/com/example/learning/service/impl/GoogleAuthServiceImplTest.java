package com.example.learning.service.impl;

import com.example.learning.dto.auth.AuthResponse;
import com.example.learning.entity.RefreshToken;
import com.example.learning.entity.Role;
import com.example.learning.entity.User;
import com.example.learning.repository.RoleRepository;
import com.example.learning.repository.UserRepository;
import com.example.learning.security.JwtUtil;
import com.example.learning.service.GoogleTokenVerifier;
import com.example.learning.service.GoogleTokenVerifier.GoogleIdentity;
import com.example.learning.service.RefreshTokenService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class GoogleAuthServiceImplTest {

    @Mock GoogleTokenVerifier verifier;
    @Mock UserRepository userRepository;
    @Mock RoleRepository roleRepository;
    @Mock PasswordEncoder passwordEncoder;
    @Mock JwtUtil jwtUtil;
    @Mock RefreshTokenService refreshTokenService;
    @InjectMocks GoogleAuthServiceImpl service;

    private RefreshToken refreshToken() {
        RefreshToken t = new RefreshToken();
        t.setToken("refresh");
        return t;
    }

    private User existing(boolean verified, boolean enabled) {
        User u = new User();
        u.setEmail("ana@example.com");
        u.setPassword("old-hash");
        u.setEmailVerified(verified);
        u.setEnabled(enabled);
        return u;
    }

    @Test
    void createsVerifiedUserWhenEmailIsNew() {
        when(verifier.verify("tok")).thenReturn(new GoogleIdentity("ana@example.com", "Ana", "Petrovic"));
        when(userRepository.findByEmail("ana@example.com")).thenReturn(Optional.empty());
        when(roleRepository.findByName("ROLE_USER")).thenReturn(new Role("ROLE_USER"));
        when(passwordEncoder.encode(anyString())).thenReturn("hash");
        when(userRepository.save(any(User.class))).thenAnswer(i -> i.getArgument(0));
        when(jwtUtil.generateToken(any(User.class))).thenReturn("access");
        when(refreshTokenService.createRefreshToken(any(User.class))).thenReturn(refreshToken());

        AuthResponse response = service.login("tok");

        assertEquals("access", response.getAccessToken());
        assertEquals("refresh", response.getRefreshToken());
        ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(captor.capture());
        User saved = captor.getValue();
        assertTrue(saved.isEmailVerified());
        assertTrue(saved.getEnabled());
        assertEquals("Ana", saved.getFirstName());
        assertEquals(1, saved.getRoles().size());
    }

    @Test
    void verifiesUnverifiedAccountAndReplacesItsPassword() {
        User user = existing(false, false);
        when(verifier.verify("tok")).thenReturn(new GoogleIdentity("ana@example.com", "Ana", "P"));
        when(userRepository.findByEmail("ana@example.com")).thenReturn(Optional.of(user));
        when(passwordEncoder.encode(anyString())).thenReturn("new-hash");
        when(jwtUtil.generateToken(any(User.class))).thenReturn("access");
        when(refreshTokenService.createRefreshToken(any(User.class))).thenReturn(refreshToken());

        service.login("tok");

        assertTrue(user.isEmailVerified());
        assertTrue(user.getEnabled());
        assertEquals("new-hash", user.getPassword());
        verify(userRepository).save(user);
    }

    @Test
    void logsInExistingActiveUserWithoutChangingIt() {
        User user = existing(true, true);
        when(verifier.verify("tok")).thenReturn(new GoogleIdentity("ana@example.com", "Ana", "P"));
        when(userRepository.findByEmail("ana@example.com")).thenReturn(Optional.of(user));
        when(jwtUtil.generateToken(user)).thenReturn("access");
        when(refreshTokenService.createRefreshToken(user)).thenReturn(refreshToken());

        AuthResponse response = service.login("tok");

        assertEquals("access", response.getAccessToken());
        verify(userRepository, never()).save(any(User.class));
        assertEquals("old-hash", user.getPassword());
    }

    @Test
    void rejectsBannedUser() {
        when(verifier.verify("tok")).thenReturn(new GoogleIdentity("ana@example.com", "Ana", "P"));
        when(userRepository.findByEmail("ana@example.com")).thenReturn(Optional.of(existing(true, false)));

        assertThrows(DisabledException.class, () -> service.login("tok"));
        verify(jwtUtil, never()).generateToken(any(User.class));
    }

    @Test
    void invalidTokenStopsBeforeAnyDatabaseAccess() {
        when(verifier.verify("bad")).thenThrow(new BadCredentialsException("Invalid Google token"));

        assertThrows(BadCredentialsException.class, () -> service.login("bad"));
        verifyNoInteractions(userRepository);
    }
}