package com.quiz.quiz_service.dto;

import jakarta.validation.constraints.*;
import java.util.List;

public record UpdateQuestionRequest(
        @NotBlank String text,
        @NotNull @Size(min = 4, max = 4, message = "Exactly 4 options are required")
        List<@NotBlank String> options,
        @Min(0) @Max(3) int correctIndex,
        String explanation
) {}