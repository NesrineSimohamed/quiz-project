package com.quiz.quiz_service.dto;

import com.quiz.quiz_service.model.Difficulty;
import jakarta.validation.constraints.*;

// Body of POST /quizzes/generate. The assignment says 5 to 20 questions.
public record GenerateRequest(
        @NotNull Long documentId,
        @Min(5) @Max(20) int numberOfQuestions,
        @NotNull Difficulty difficulty   // "EASY", "MEDIUM" or "HARD"; anything else gives 400
) {}