package com.quiz.quiz_service.repository;

import com.quiz.quiz_service.model.Attempt;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface AttemptRepository extends JpaRepository<Attempt, Long> {
    List<Attempt> findByQuizIdAndUserIdOrderByTakenAtDesc(Long quizId, Long userId);
}