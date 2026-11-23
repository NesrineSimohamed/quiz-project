package com.quiz.attempt_service.dto;

public record MissedQuestion(Long questionId, String text,
                             int timesAnswered, int timesMissed, double missRate) {}