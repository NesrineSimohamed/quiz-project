package com.quiz.auth_service.model;

import jakarta.persistence.*;
import lombok.*;

// @Entity -> this class maps to a database table.
// @Table  -> the table's name is "users" (we avoid "user", it's a reserved word in PostgreSQL).
@Entity
@Table(name = "users")
// Lombok generates the boilerplate at compile time, so we don't write it:
@Getter             // getEmail(), getPassword()...
@Setter             // setEmail(...), setPassword(...)...
@NoArgsConstructor  // empty constructor (JPA requires one)
@AllArgsConstructor // constructor with all fields
public class User {

    // Primary key. IDENTITY = the database auto-increments it (1, 2, 3...).
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // unique = no two users can share an email. nullable = false -> mandatory.
    @Column(unique = true, nullable = false)
    private String email;

    // This will store the HASHED password, never the original.
    @Column(nullable = false)
    private String password;

    // Every new user is a normal USER by default.
   private String role = "STUDENT";   
}