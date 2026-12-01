package com.example.learning.service.impl;

import com.example.learning.audit.Audited;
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
import com.example.learning.service.PasswordResetService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class PasswordResetServiceImpl implements PasswordResetService {

    private final UserRepository userRepository;
    private final PasswordResetTokenRepository tokenRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final EmailProducer emailProducer;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.frontend.url}")
    private String frontendUrl;

    @Value("${app.reset-token.expiration-minutes}")
    private int expirationMinutes;

    @Override
    @Transactional
    public void forgotPassword(ForgotPasswordRequest request) {

        // Namerno ne bacamo gresku ako user ne postoji
        // jer ne zelimo da otkrijemo da li email postoji u sistemu
        userRepository.findByEmail(request.getEmail()).ifPresent(user -> {

            tokenRepository.deleteAllByUserId(user.getId());

            PasswordResetToken resetToken = new PasswordResetToken();
            resetToken.setToken(UUID.randomUUID().toString());
            resetToken.setUser(user);
            resetToken.setExpiryDate(
                    Instant.now().plus(expirationMinutes, ChronoUnit.MINUTES)
            );
            resetToken.setUsed(false);
            tokenRepository.save(resetToken);

            String resetLink = frontendUrl + "/reset-password?token=" + resetToken.getToken();
            publishResetEmail(user.getEmail(), resetLink);

            log.info("Password reset token created for user: {}", user.getEmail());
        });
    }

    @Override
    @Transactional
    @Audited(action = "PASSWORD_RESET", resourceType = "USER")
    public void resetPassword(ResetPasswordRequest request) {

        PasswordResetToken resetToken = tokenRepository
                .findByToken(request.getToken())
                .orElseThrow(() -> new TokenException("Invalid or expired reset token"));

        if (resetToken.isUsed()) {
            throw new TokenException("Reset token has already been used");
        }

        if (resetToken.getExpiryDate().isBefore(Instant.now())) {
            throw new TokenException("Reset token has expired");
        }

        User user = resetToken.getUser();
        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        // Posle reseta korisnik mora moci da se uloguje, i nijedna stara sesija ne sme da vazi
        user.setFailedLoginAttempts(0);
        user.setLockedUntil(null);
        userRepository.save(user);

        refreshTokenRepository.revokeAllByUserId(user.getId());

        resetToken.setUsed(true);
        tokenRepository.save(resetToken);

        log.info("Password reset successful for user: {}", user.getEmail());
    }

    // Mejl ide u RabbitMQ tek posle commit-a; greska brokera ne sme da otkrije postojanje naloga.
    private void publishResetEmail(String to, String link) {
        EmailMessage message = new EmailMessage(to, "PASSWORD_RESET", link);
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    publish(message);
                }
            });
        } else {
            publish(message);
        }
    }

    private void publish(EmailMessage message) {
        try {
            emailProducer.sendEmailMessage(message);
        } catch (Exception ex) {
            log.error("Failed to queue password reset email for {}: {}", message.getTo(), ex.getMessage());
        }
    }
}