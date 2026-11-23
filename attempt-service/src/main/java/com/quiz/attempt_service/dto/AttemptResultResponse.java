package com.quiz.attempt_service.dto;

import java.util.List;

// Immediate result: the score plus the detail of each answer.
public record AttemptResultResponse(Long attemptId, Long quizId, String quizTitle,
                                    int score, int total, List<Detail> details) {

    public record Detail(Long questionId, String text, List<String> options,
                         Integer yourAnswer, int correctIndex,
                         boolean correct, String explanation) {}
}