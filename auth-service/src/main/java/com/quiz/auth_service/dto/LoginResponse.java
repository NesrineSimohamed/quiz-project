package com.quiz.auth_service.dto;

// What we send back after a successful login.
// Notice there is NO password field: we never send it out, not even hashed.
public record LoginResponse(
        String token,   // the JWT the frontend must keep and send later
        String email,
        String role
) {}