package com.quiz.auth_service.service;

import com.quiz.auth_service.dto.RegisterRequest;
import com.quiz.auth_service.model.User;
import com.quiz.auth_service.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

// @Service -> tells Spring "this class holds business logic", and to manage it.
@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    // Constructor injection: we never write "new UserRepository()".
    // Spring sees what we need here and hands us the objects itself.
    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public void register(RegisterRequest request) {
        // Rule 1: an email can only be used once.
        if (userRepository.existsByEmail(request.email())) {
            // Stops here and sends HTTP 409 (Conflict) to the client.
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email already registered");
        }

        // Rule 2: build the user and HASH the password before saving.
        User user = new User();
        user.setEmail(request.email());
        user.setPassword(passwordEncoder.encode(request.password()));

        userRepository.save(user); // INSERT INTO users ...
    }
}