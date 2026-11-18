package com.quiz.auth_service.service;

import com.quiz.auth_service.model.User;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;

// Only job: create tokens and read tokens. No database, no HTTP.
@Service
public class JwtService {

    private final SecretKey key;      // the signing key built from our secret
    private final long expirationMs;  // how long a token stays valid

    // @Value reads a property from application.properties (or the environment).
    public JwtService(@Value("${jwt.secret}") String secret,
                      @Value("${jwt.expiration}") long expirationMs) {
        // Turns our text secret into a cryptographic key object.
        this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        this.expirationMs = expirationMs;
    }

    // Builds and signs a token for this user.
    public String generateToken(User user) {
        Date now = new Date();
        return Jwts.builder()
                .subject(user.getEmail())                 // "sub": who the token belongs to
                .claim("role", user.getRole())            // custom data inside the payload
                .claim("userId", user.getId())            // other services will need the id
                .issuedAt(now)                            // "iat": creation time
                .expiration(new Date(now.getTime() + expirationMs)) // "exp": after this it's invalid
                .signWith(key)                            // the signature (HS256)
                .compact();                               // produces the final xxx.yyy.zzz string
    }

    // Verifies the signature and expiry, then returns the payload.
    // If the token was tampered with or expired, this throws an exception.
    public Claims parseToken(String token) {
        return Jwts.parser()
                .verifyWith(key)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }
}