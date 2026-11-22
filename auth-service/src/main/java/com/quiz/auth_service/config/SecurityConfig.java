package com.quiz.auth_service.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;

// @Configuration -> Spring reads this class at startup to set things up.
@Configuration
public class SecurityConfig {

    // @Bean -> Spring creates this object once and shares it wherever it's needed.
    // BCrypt turns "123456" into a long scrambled string that can't be reversed.
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    // Defines WHO can access WHAT.
    //Define which HTTP requests are public and which require authentication.
    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
            // CSRF protection is for apps using browser cookies/sessions.
            // We will use JWT tokens instead, so we turn it off.
            .csrf(csrf -> csrf.disable())
            .authorizeHttpRequests(auth -> auth
                // Anyone can call /auth/register and /auth/login (no account yet!)
                .requestMatchers("/auth/**", "/error").permitAll()
                // Everything else requires the user to be authenticated
                .anyRequest().authenticated());
        return http.build();
    }
}