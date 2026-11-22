package com.quiz.quiz_service.repository;

import com.quiz.quiz_service.model.Quiz;
import com.quiz.quiz_service.model.QuizStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface QuizRepository extends JpaRepository<Quiz, Long> {

    // All quizzes of one teacher, newest first.
    List<Quiz> findByUserIdOrderByCreatedAtDesc(Long userId);

    // Returns the quiz only if it belongs to this user.
    Optional<Quiz> findByIdAndUserId(Long id, Long userId);

    // All quizzes in a given status, newest first.
    // Used to list the PUBLISHED quizzes for students.
    // Spring reads the name: "Status" must match the field "status" in Quiz.java.
    List<Quiz> findByStatusOrderByCreatedAtDesc(QuizStatus status);


        // All quizzes in a given status (no ordering).
    List<Quiz> findByStatus(QuizStatus status);
}