package com.quiz.quiz_service.repository;

import com.quiz.quiz_service.model.Quiz;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface QuizRepository extends JpaRepository<Quiz, Long> {
    List<Quiz> findByUserIdOrderByCreatedAtDesc(Long userId);
    // Only returns the quiz if it belongs to this user.
    Optional<Quiz> findByIdAndUserId(Long id, Long userId);
}