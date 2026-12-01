package com.example.learning.service.impl;

import com.example.learning.dto.EmailMessage;
import com.example.learning.dto.auth.ForgotPasswordRequest;
import com.example.learning.dto.auth.ResetPasswordRequest;
import com.example.learning.entity.PasswordResetToken;
import com.example.learning.entity.User;
import com.example.learning.exception.TokenException;
import com.example.learning.messaging.EmailProducer;
import com.example.learning.repository.PasswordResetTokenRepository;
import com.example.learning.repository.RefreshTokenRepository;
import com.example.learning.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Instant;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PasswordResetServiceImplTest {

    @Mock UserRepository userRepository;
    @Mock PasswordResetTokenRepository tokenRepository;
    @Mock RefreshTokenRepository refreshTokenRepository;
    @Mock EmailProducer emailProducer;
    @Mock PasswordEncoder passwordEncoder;

    @InjectMocks
    private PasswordResetServiceImpl service;

    private User user;

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(service, "frontendUrl", "http://front");
        ReflectionTestUtils.setField(service, "expirationMinutes", 15);
        user = new User();
        user.setId(1L);
        user.setEmail("u@test.com");
        user.setPassword("old");
    }

    private ForgotPasswordRequest forgot(String email) {
        ForgotPasswordRequest r = new ForgotPasswordRequest();
        r.setEmail(email);
        return r;
    }

    private ResetPasswordRequest reset(String token, String pass) {
        ResetPasswordRequest r = new ResetPasswordRequest();
        r.setToken(token);
        r.setNewPassword(pass);
        return r;
    }

    private PasswordResetToken token(boolean used, Instant expiry) {
        PasswordResetToken t = new PasswordResetToken();
        t.setToken("tok");
        t.setUser(user);
        t.setUsed(used);
        t.setExpiryDate(expiry);
        return t;
    }

    @Test
    void forgotPassword_existingUser_shouldQueueResetMessage() {
        when(userRepository.findByEmail("u@test.com")).thenReturn(Optional.of(user));

        service.forgotPassword(forgot("u@test.com"));

        ArgumentCaptor<EmailMessage> captor = ArgumentCaptor.forClass(EmailMessage.class);
        verify(emailProducer).sendEmailMessage(captor.capture());
        assertThat(captor.getValue().getType()).isEqualTo("PASSWORD_RESET");
        assertThat(captor.getValue().getTo()).isEqualTo("u@test.com");
        assertThat(captor.getValue().getLink()).startsWith("http://front/reset-password?token=");
        verify(tokenRepository).deleteAllByUserId(1L);
    }

    @Test
    void forgotPassword_unknownEmail_shouldDoNothing() {
        when(userRepository.findByEmail("ghost@test.com")).thenReturn(Optional.empty());

        service.forgotPassword(forgot("ghost@test.com"));

        verify(emailProducer, never()).sendEmailMessage(any());
        verify(tokenRepository, never()).save(any());
    }

    @Test
    void forgotPassword_whenBrokerFails_shouldNotThrow() {
        when(userRepository.findByEmail("u@test.com")).thenReturn(Optional.of(user));
        doThrow(new RuntimeException("broker down")).when(emailProducer).sendEmailMessage(any());

        assertThatCode(() -> service.forgotPassword(forgot("u@test.com")))
                .doesNotThrowAnyException();
    }

    @Test
    void resetPassword_validToken_shouldChangePasswordRevokeSessionsAndClearLock() {
        user.setFailedLoginAttempts(5);
        user.setLockedUntil(Instant.now().plusSeconds(600));
        PasswordResetToken t = token(false, Instant.now().plusSeconds(600));
        when(tokenRepository.findByToken("tok")).thenReturn(Optional.of(t));
        when(passwordEncoder.encode("NewPassw0rd!")).thenReturn("encoded-new");

        service.resetPassword(reset("tok", "NewPassw0rd!"));

        assertThat(user.getPassword()).isEqualTo("encoded-new");
        assertThat(user.getFailedLoginAttempts()).isEqualTo(0);
        assertThat(user.getLockedUntil()).isNull();
        assertThat(t.isUsed()).isTrue();
        verify(refreshTokenRepository).revokeAllByUserId(1L);
    }

    @Test
    void resetPassword_usedToken_shouldThrow() {
        when(tokenRepository.findByToken("tok"))
                .thenReturn(Optional.of(token(true, Instant.now().plusSeconds(600))));

        assertThatThrownBy(() -> service.resetPassword(reset("tok", "NewPassw0rd!")))
                .isInstanceOf(TokenException.class);

        verify(refreshTokenRepository, never()).revokeAllByUserId(any());
    }

    @Test
    void resetPassword_expiredToken_shouldThrow() {
        when(tokenRepository.findByToken("tok"))
                .thenReturn(Optional.of(token(false, Instant.now().minusSeconds(1))));

        assertThatThrownBy(() -> service.resetPassword(reset("tok", "NewPassw0rd!")))
                .isInstanceOf(TokenException.class);
    }
}