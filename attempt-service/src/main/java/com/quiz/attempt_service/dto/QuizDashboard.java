package com.quiz.attempt_service.dto;

import java.util.List;

public record QuizDashboard(Long quizId, String title, int totalQuestions, int attempts,
                            double averageScore, double averagePercent,
                            List<ScoreCount> scoreDistribution,
                            List<MissedQuestion> mostMissedQuestions) {}