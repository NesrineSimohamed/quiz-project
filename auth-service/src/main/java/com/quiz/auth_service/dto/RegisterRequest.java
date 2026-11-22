package com.quiz.auth_service.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.Pattern;

// A "record" is a short way to write a class that only holds data.
// Java automatically creates the constructor, the getters (email(), password())
// and equals/toString for us. Its fields can't change once created.
// This is the DTO: it describes the JSON the frontend sends to /auth/register.
public record RegisterRequest(

        // @NotBlank -> the value can't be null, empty, or just spaces.
        // @Email    -> the value must look like an email (has an @ and a domain).
        // If either rule fails, Spring rejects the request with status 400
        // BEFORE our code even runs.
        @Email @NotBlank String email,

        // @Size(min = 6) -> password must have at least 6 characters.
        // "message" is the error text sent back when the rule is broken.
        @NotBlank @Size(min = 6, message = "Password must be at least 6 characters") String password,
        // @Pattern = the value must match this regular expression.
        // "STUDENT|TEACHER" means: exactly one of those two words. Anything else
        // (like "ADMIN") is rejected with 400. This is why we use a DTO with rules.
        @NotBlank @Pattern(regexp = "STUDENT|TEACHER", message = "Role must be STUDENT or TEACHER")
        String role
) {}