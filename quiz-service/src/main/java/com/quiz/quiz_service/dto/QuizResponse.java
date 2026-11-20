package com.quiz.quiz_service.dto;

import com.quiz.quiz_service.model.Quiz;
import java.time.LocalDateTime;
import java.util.List;

public record QuizResponse(
        Long id, String title, Long documentId, LocalDateTime createdAt,
        List<QuestionDto> questions) {

    // Note: no correctIndex and no explanation here, on purpose.
    public record QuestionDto(Long id, String text, List<String> options) {}

    public static QuizResponse from(Quiz q) {
        return new QuizResponse(q.getId(), q.getTitle(), q.getDocumentId(), q.getCreatedAt(),
                q.getQuestions().stream()
                        .map(x -> new QuestionDto(x.getId(), x.getText(), List.copyOf(x.getOptions())))
                        .toList());
    }
}