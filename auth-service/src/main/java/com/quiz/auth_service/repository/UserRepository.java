package com.quiz.auth_service.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.quiz.auth_service.model.User;

// A repository is the layer that talks to the database.
// "extends JpaRepository<User, Long>" means:
//   - User = the entity (table) this repository manages
//   - Long = the type of the primary key (our "id" field is a Long)
// Just by extending it, we get ready-made methods for free:
//   save(user), findById(id), findAll(), deleteById(id), count() ...
public interface UserRepository extends JpaRepository<User, Long> {

    // Spring reads the METHOD NAME and generates the SQL itself.
    // "findBy" + "Email" -> SELECT * FROM users WHERE email = ?
    // Optional means "the result may or may not exist".
    // If no user has this email, we get an empty Optional instead of an error.
    // We will use this at login to find the user trying to sign in.
    Optional<User> findByEmail(String email);

    // "existsBy" + "Email" -> checks if a row with this email exists.
    // Returns true or false. We will use it at registration
    // to refuse an email that is already taken.
    boolean existsByEmail(String email);
}