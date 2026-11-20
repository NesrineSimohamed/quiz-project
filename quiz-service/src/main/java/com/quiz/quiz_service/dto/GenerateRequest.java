package com.quiz.quiz_service.dto;

import jakarta.validation.constraints.*;

// Body of POST /quizzes/generate
public record GenerateRequest(
        @NotNull Long documentId,
        @Min(1) @Max(20) int numberOfQuestions   // limit protects our AI quota
) {}