package com.quiz.attempt_service.repository;

import com.quiz.attempt_service.model.Attempt;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface AttemptRepository extends JpaRepository<Attempt, Long> {
    // A student's history, newest first.
    List<Attempt> findByUserIdOrderByTakenAtDesc(Long userId);
}