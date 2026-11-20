package com.quiz.quiz_service.dto;

import com.quiz.quiz_service.model.Quiz;
import java.time.LocalDateTime;

public record QuizSummary(Long id, String title, Long documentId,
                          LocalDateTime createdAt, int questionCount) {
    public static QuizSummary from(Quiz q) {
        return new QuizSummary(q.getId(), q.getTitle(), q.getDocumentId(),
                q.getCreatedAt(), q.getQuestions().size());
    }
}
