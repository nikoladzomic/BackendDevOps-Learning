package com.example.learning.service.impl;

import com.example.learning.service.GoogleTokenVerifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.JwtTimestampValidator;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class GoogleTokenVerifierImpl implements GoogleTokenVerifier {

    private static final String JWKS_URI = "https://www.googleapis.com/oauth2/v3/certs";

    private final String clientId;
    private final JwtDecoder decoder;

    public GoogleTokenVerifierImpl(@Value("${app.google.client-id:}") String clientId) {
        this.clientId = clientId;
        NimbusJwtDecoder nimbus = NimbusJwtDecoder.withJwkSetUri(JWKS_URI).build();
        OAuth2TokenValidator<Jwt> claims = this::validateClaims;
        nimbus.setJwtValidator(new DelegatingOAuth2TokenValidator<>(new JwtTimestampValidator(), claims));
        this.decoder = nimbus;
    }

    @Override
    public GoogleIdentity verify(String idToken) {
        if (clientId == null || clientId.isBlank()) {
            throw new BadCredentialsException("Google login is not configured");
        }
        Jwt jwt;
        try {
            jwt = decoder.decode(idToken);
        } catch (JwtException ex) {
            org.slf4j.LoggerFactory.getLogger(GoogleTokenVerifierImpl.class).warn("Google token rejected: {}", ex.getMessage());
            throw new BadCredentialsException("Invalid Google token");
        }
        String email = jwt.getClaimAsString("email");
        if (email == null || email.isBlank()) {
            throw new BadCredentialsException("Invalid Google token");
        }
        return new GoogleIdentity(email, jwt.getClaimAsString("given_name"), jwt.getClaimAsString("family_name"));
    }

    private OAuth2TokenValidatorResult validateClaims(Jwt jwt) {
        String iss = jwt.getClaimAsString("iss");
        boolean issOk = "https://accounts.google.com".equals(iss) || "accounts.google.com".equals(iss);
        List<String> aud = jwt.getAudience();
        boolean audOk = aud != null && aud.contains(clientId);
        boolean emailVerified = Boolean.TRUE.equals(jwt.getClaimAsBoolean("email_verified"));
        if (issOk && audOk && emailVerified) {
            return OAuth2TokenValidatorResult.success();
        }
        return OAuth2TokenValidatorResult.failure(
                new OAuth2Error("invalid_token", "Google token claims are not valid", null));
    }
}