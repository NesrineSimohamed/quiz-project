package com.quiz.quiz_service.dto;

import com.quiz.quiz_service.model.*;
import java.time.LocalDateTime;
import java.util.List;

// Only teachers get this: it contains the correct answers and explanations.
public record QuizReviewResponse(Long id, String title, QuizStatus status, Difficulty difficulty,
                                 Long documentId, LocalDateTime createdAt,
                                 List<QuestionDto> questions) {

    public record QuestionDto(Long id, String text, List<String> options,
                              int correctIndex, String explanation) {}

    public static QuizReviewResponse from(Quiz q) {
        return new QuizReviewResponse(q.getId(), q.getTitle(), q.getStatus(), q.getDifficulty(),
                q.getDocumentId(), q.getCreatedAt(),
                q.getQuestions().stream()
                        .map(x -> new QuestionDto(x.getId(), x.getText(),
                                List.copyOf(x.getOptions()), x.getCorrectIndex(), x.getExplanation()))
                        .toList());
    }
}