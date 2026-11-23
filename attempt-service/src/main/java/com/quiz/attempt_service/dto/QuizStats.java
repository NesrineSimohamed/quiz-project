package com.quiz.attempt_service.dto;

public record QuizStats(Long quizId, String title, int attempts,
                        double averageScore, double averagePercent) {}