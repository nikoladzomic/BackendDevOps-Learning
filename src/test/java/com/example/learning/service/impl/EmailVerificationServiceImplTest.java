package com.example.learning.service.impl;

import com.example.learning.dto.EmailMessage;
import com.example.learning.entity.User;
import com.example.learning.exception.ConflictException;
import com.example.learning.messaging.EmailProducer;
import com.example.learning.repository.UserRepository;
import com.example.learning.repository.VerificationTokenRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class EmailVerificationServiceImplTest {

    @Mock UserRepository userRepository;
    @Mock VerificationTokenRepository tokenRepository;
    @Mock EmailProducer emailProducer;

    @InjectMocks
    private EmailVerificationServiceImpl service;

    private User user;

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(service, "frontendUrl", "http://front");
        user = new User();
        user.setId(1L);
        user.setEmail("new@test.com");
        user.setEnabled(false);
    }

    @Test
    void sendVerificationEmail_shouldQueueVerificationMessageWithLink() {
        when(userRepository.findByEmail("new@test.com")).thenReturn(Optional.of(user));

        service.sendVerificationEmail("new@test.com");

        ArgumentCaptor<EmailMessage> captor = ArgumentCaptor.forClass(EmailMessage.class);
        verify(emailProducer).sendEmailMessage(captor.capture());
        assertThat(captor.getValue().getType()).isEqualTo("VERIFICATION");
        assertThat(captor.getValue().getTo()).isEqualTo("new@test.com");
        assertThat(captor.getValue().getLink()).startsWith("http://front/verify-email?token=");
    }

    @Test
    void sendVerificationEmail_whenBrokerFails_shouldNotThrow() {
        when(userRepository.findByEmail("new@test.com")).thenReturn(Optional.of(user));
        doThrow(new RuntimeException("broker down")).when(emailProducer).sendEmailMessage(any());

        assertThatCode(() -> service.sendVerificationEmail("new@test.com"))
                .doesNotThrowAnyException();
    }

    @Test
    void sendVerificationEmail_whenAlreadyVerified_shouldThrowConflict() {
        user.setEnabled(true);
        when(userRepository.findByEmail("new@test.com")).thenReturn(Optional.of(user));

        assertThatThrownBy(() -> service.sendVerificationEmail("new@test.com"))
                .isInstanceOf(ConflictException.class);

        verify(emailProducer, never()).sendEmailMessage(any());
    }
}