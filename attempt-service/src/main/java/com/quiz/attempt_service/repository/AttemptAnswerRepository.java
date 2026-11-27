package com.quiz.attempt_service.repository;

import com.quiz.attempt_service.model.AttemptAnswer;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface AttemptAnswerRepository extends JpaRepository<AttemptAnswer, Long> {
    // "AttemptId" is read as attempt.id (the link to the attempt).
    Optional<AttemptAnswer> findByAttemptIdAndQuestionId(Long attemptId, Long questionId);
}