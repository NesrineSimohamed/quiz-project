package com.quiz.quiz_service.dto;

import java.util.List;

public record ResultResponse(Long attemptId, int score, int total, List<Detail> details) {
    public record Detail(Long questionId, String text, List<String> options,
                         Integer yourAnswer, int correctIndex,
                         boolean correct, String explanation) {}
}