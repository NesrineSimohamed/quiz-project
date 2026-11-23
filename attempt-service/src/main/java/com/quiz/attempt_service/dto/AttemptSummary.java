package com.quiz.attempt_service.dto;

import com.quiz.attempt_service.model.Attempt;
import java.time.LocalDateTime;

public record AttemptSummary(Long id, Long quizId, String quizTitle,
                             int score, int total, LocalDateTime takenAt) {
    public static AttemptSummary from(Attempt a) {
        return new AttemptSummary(a.getId(), a.getQuizId(), a.getQuizTitle(),
                a.getScore(), a.getTotal(), a.getTakenAt());
    }
}