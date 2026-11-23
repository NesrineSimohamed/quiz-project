package com.quiz.attempt_service.service;

import com.quiz.attempt_service.dto.*;
import com.quiz.attempt_service.model.Attempt;
import com.quiz.attempt_service.model.AttemptAnswer;
import com.quiz.attempt_service.repository.AttemptRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.*;
import java.util.stream.Collectors;

// Computes the teacher's statistics.
// @Transactional(readOnly = true) is needed because each attempt's list of answers
// is loaded lazily, from the database, when we read it.
@Service
public class DashboardService {

    private final AttemptRepository attemptRepository;

    public DashboardService(AttemptRepository attemptRepository) {
        this.attemptRepository = attemptRepository;
    }

    // One summary per quiz of this teacher.
    @Transactional(readOnly = true)
    public List<QuizStats> myQuizStats(Long ownerId) {
        // Group all attempts by quiz id.
        Map<Long, List<Attempt>> byQuiz = attemptRepository.findByQuizOwnerId(ownerId).stream()
                .collect(Collectors.groupingBy(Attempt::getQuizId, LinkedHashMap::new, Collectors.toList()));

        List<QuizStats> result = new ArrayList<>();
        for (List<Attempt> list : byQuiz.values()) {
            Attempt first = list.get(0);
            double avg = average(list);
            result.add(new QuizStats(first.getQuizId(), first.getQuizTitle(), list.size(),
                    round(avg), percent(avg, first.getTotal())));
        }
        return result;
    }

    // Detailed dashboard of one quiz.
    @Transactional(readOnly = true)
    public QuizDashboard quizDashboard(Long quizId, Long ownerId, int missedLimit) {
        List<Attempt> attempts = attemptRepository.findByQuizIdAndQuizOwnerId(quizId, ownerId);
        if (attempts.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND,
                    "No attempts yet for this quiz, or it is not yours");
        }

        Attempt first = attempts.get(0);
        int total = first.getTotal();
        double avg = average(attempts);

        // Score distribution: counts[s] = number of students who got exactly s points.
        // We include scores nobody got (count 0) so a chart has all its bars.
        int[] counts = new int[total + 1];
        for (Attempt a : attempts) {
            if (a.getScore() >= 0 && a.getScore() <= total) {
                counts[a.getScore()]++;
            }
        }
        List<ScoreCount> distribution = new ArrayList<>();
        for (int s = 0; s <= total; s++) {
            distribution.add(new ScoreCount(s, counts[s]));
        }

        // Most missed questions: for each question, count how many times it was
        // answered and how many times the answer was wrong (or blank).
        Map<Long, String> texts = new HashMap<>();
        Map<Long, int[]> stats = new HashMap<>();   // questionId -> [answered, missed]
        for (Attempt a : attempts) {
            for (AttemptAnswer ans : a.getAnswers()) {
                texts.putIfAbsent(ans.getQuestionId(), ans.getQuestionText());
                int[] s = stats.computeIfAbsent(ans.getQuestionId(), k -> new int[2]);
                s[0]++;
                if (!ans.isCorrect()) {
                    s[1]++;
                }
            }
        }
        List<MissedQuestion> missed = stats.entrySet().stream()
                .map(e -> new MissedQuestion(e.getKey(), texts.get(e.getKey()),
                        e.getValue()[0], e.getValue()[1],
                        round(e.getValue()[1] * 100.0 / e.getValue()[0])))
                .sorted(Comparator.comparingInt(MissedQuestion::timesMissed).reversed())
                .limit(Math.max(1, Math.min(missedLimit, 20)))   // keep it between 1 and 20
                .toList();

        return new QuizDashboard(first.getQuizId(), first.getQuizTitle(), total, attempts.size(),
                round(avg), percent(avg, total), distribution, missed);
    }

    // ---- small helpers ----
    private double average(List<Attempt> attempts) {
        return attempts.stream().mapToInt(Attempt::getScore).average().orElse(0);
    }

    private double percent(double avgScore, int total) {
        return total == 0 ? 0 : round(avgScore * 100.0 / total);
    }

    // Rounds to one decimal: 66.6666 becomes 66.7
    private double round(double value) {
        return Math.round(value * 10.0) / 10.0;
    }
}