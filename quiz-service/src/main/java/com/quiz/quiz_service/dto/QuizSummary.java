package com.quiz.quiz_service.dto;

import com.quiz.quiz_service.model.*;
import java.time.LocalDateTime;

// A quiz in a list: no questions inside, but with its status.
public record QuizSummary(Long id, String title, Long documentId, QuizStatus status,
                          Difficulty difficulty, String errorMessage,
                          LocalDateTime createdAt, int questionCount) {
    public static QuizSummary from(Quiz q) {
        return new QuizSummary(q.getId(), q.getTitle(), q.getDocumentId(), q.getStatus(),
                q.getDifficulty(), q.getErrorMessage(), q.getCreatedAt(), q.getQuestions().size());
    }
}