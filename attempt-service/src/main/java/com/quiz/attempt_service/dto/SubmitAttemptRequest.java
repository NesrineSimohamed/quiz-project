package com.quiz.attempt_service.dto;

import jakarta.validation.constraints.NotNull;
import java.util.List;

// answers.get(0) = the option index chosen for question 1, and so on.
// Use null for an unanswered question.
public record SubmitAttemptRequest(
        @NotNull Long quizId,
        @NotNull List<Integer> answers
) {}