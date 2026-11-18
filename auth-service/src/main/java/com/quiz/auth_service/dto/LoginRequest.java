package com.quiz.auth_service.dto;

import jakarta.validation.constraints.NotBlank;

// What the frontend sends to /auth/login.
// We only check "not blank" here: format rules belong to registration.
public record LoginRequest(
        @NotBlank String email,
        @NotBlank String password
) {}