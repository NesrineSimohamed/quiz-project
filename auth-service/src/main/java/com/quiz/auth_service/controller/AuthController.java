package com.quiz.auth_service.controller;

import com.quiz.auth_service.dto.LoginRequest;
import com.quiz.auth_service.dto.LoginResponse;
import com.quiz.auth_service.dto.RegisterRequest;
import com.quiz.auth_service.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

// @RestController -> this class answers HTTP requests and returns JSON.
// @RequestMapping -> every URL in this class starts with /auth.
@RestController
@RequestMapping("/auth")
public class AuthController {

    private final AuthService authService;

    // Spring injects the AuthService for us.
    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    // Handles POST http://localhost:8081/auth/register
    // @RequestBody -> converts the incoming JSON into a RegisterRequest object.
    // @Valid       -> runs the rules (@Email, @Size...) BEFORE entering the method.
    @PostMapping("/register")
    public ResponseEntity<Map<String, String>> register(@Valid @RequestBody RegisterRequest request) {
        authService.register(request); // the controller only delegates, no logic here

        // 201 Created + a small JSON message
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(Map.of("message", "User registered successfully"));
    }
    // Handles POST /auth/login. Returns 200 + the token if credentials are right,
    // or 401 (thrown by the service) if they are wrong.
    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(@Valid @RequestBody LoginRequest request) {
        //@RequestBody: Converts incoming JSON into a LoginRequest object. 
        return ResponseEntity.ok(authService.login(request));
    }
}