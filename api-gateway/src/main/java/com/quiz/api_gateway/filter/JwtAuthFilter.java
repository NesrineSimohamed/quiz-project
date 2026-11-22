package com.quiz.api_gateway.filter;

import java.nio.charset.StandardCharsets;
import java.util.List;

import javax.crypto.SecretKey;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import reactor.core.publisher.Mono;

// A GlobalFilter runs on EVERY request that goes through the gateway.
// (The gateway is "reactive": methods return Mono, which means
//  "a result that will be available later". You can read it as a normal answer.)
@Component
public class JwtAuthFilter implements GlobalFilter, Ordered {

    // URLs that can be called WITHOUT a token (you have no token before logging in!)
    private static final List<String> PUBLIC_PATHS = List.of("/auth/register", "/auth/login");

    private final SecretKey key;

    public JwtAuthFilter(@Value("${jwt.secret}") String secret) {
        // Same key construction as in auth-service's JwtService.
        this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
    }

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        String path = exchange.getRequest().getURI().getPath();

        // SECURITY: whatever X-User-Id the client sent is thrown away.
        // Otherwise someone could pretend to be another user.
        exchange = exchange.mutate()
                .request(r -> r.headers(h -> { h.remove("X-User-Id"); h.remove("X-User-Role"); }))
                .build();

        // Public URLs and browser "preflight" (OPTIONS) requests pass freely.
        if (PUBLIC_PATHS.contains(path)
                || exchange.getRequest().getMethod() == HttpMethod.OPTIONS) {
            return chain.filter(exchange);
        }

        // The token must come as:  Authorization: Bearer <token>
        String authHeader = exchange.getRequest().getHeaders().getFirst("Authorization");
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            return reject(exchange);
        }
        String token = authHeader.substring(7); // remove "Bearer "

        try {
            // Checks the signature AND the expiry. Throws an exception if invalid.
            Claims claims = Jwts.parser()
                    .verifyWith(key)
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();

            // The id we stored in the token at login.
            long userId = ((Number) claims.get("userId")).longValue();
            String role = String.valueOf(claims.get("role"));   // STUDENT or TEACHER, from the signed token
            
            exchange = exchange.mutate()
            .request(r -> r.headers(h -> {
            h.set("X-User-Id", String.valueOf(userId));
            h.set("X-User-Role", role);               // other services trust this header
        }))
        .build();

            // Add the TRUSTED header that the other services read.
            exchange = exchange.mutate()
                    .request(r -> r.headers(h -> h.set("X-User-Id", String.valueOf(userId))))
                    .build();
            return chain.filter(exchange);

        } catch (Exception e) {
            // Fake, tampered or expired token
            return reject(exchange);
        }
    }

    private Mono<Void> reject(ServerWebExchange exchange) {
        exchange.getResponse().setStatusCode(HttpStatus.UNAUTHORIZED);
        return exchange.getResponse().setComplete();
    }

    // Run this filter before the others.
    @Override
    public int getOrder() {
        return -1;
    }
}