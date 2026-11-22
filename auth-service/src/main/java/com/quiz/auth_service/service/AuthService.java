package com.quiz.auth_service.service;

import com.quiz.auth_service.dto.LoginRequest;
import com.quiz.auth_service.dto.LoginResponse;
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
    private final JwtService jwtService; // new: Spring injects it like the others


    // Constructor injection: we never write "new UserRepository()".
    // Spring sees what we need here and hands us the objects itself.
    public AuthService(UserRepository userRepository,
                       PasswordEncoder passwordEncoder,
                       JwtService jwtService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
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
        user.setRole(request.role());   // STUDENT or TEACHER (already validated by the DTO)
        userRepository.save(user); // INSERT INTO users ...
    }
    public LoginResponse login(LoginRequest request) {
        // 1. Find the user by email. orElseThrow = if the Optional is empty, throw this error.
        User user = userRepository.findByEmail(request.email())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "Invalid email or password"));

        // 2. Compare the typed password with the stored hash.
        // matches() re-hashes the typed password using the salt stored in the hash.
        if (!passwordEncoder.matches(request.password(), user.getPassword())) {
            // SAME message as above on purpose: we don't tell an attacker
            // whether the email exists or only the password was wrong.
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password");
        }

        // 3. Credentials are correct -> create the token and return it.
        String token = jwtService.generateToken(user);
        return new LoginResponse(token, user.getEmail(), user.getRole());
    }
}