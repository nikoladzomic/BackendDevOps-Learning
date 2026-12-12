package com.example.learning.service;

public interface GoogleTokenVerifier {

    /** Proverava Google ID token i vraca podatke o korisniku; baca BadCredentialsException ako token ne valja. */
    GoogleIdentity verify(String idToken);

    record GoogleIdentity(String email, String firstName, String lastName) {}
}