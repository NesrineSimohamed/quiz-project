package com.quiz.quiz_service.dto;

import jakarta.validation.constraints.NotNull;
import java.util.List;

// Body of POST /quizzes/{id}/submit.
// answers.get(0) = chosen option index for question 1, and so on.
// Use null for an unanswered question.
public record SubmitRequest(@NotNull List<Integer> answers) {}