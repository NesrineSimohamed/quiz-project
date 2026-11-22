package com.quiz.quiz_service.service;

import com.quiz.quiz_service.client.GeminiClient;
import com.quiz.quiz_service.model.*;
import com.quiz.quiz_service.repository.QuizRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;

// Runs the slow AI generation in a background thread.
@Slf4j
@Component
public class QuizGenerationWorker {

    private final QuizRepository quizRepository;
    private final GeminiClient geminiClient;
    // Lets us open a SHORT database transaction by hand. We don't want one open
    // during the AI call (it can last a minute and would block a DB connection).
    private final TransactionTemplate tx;

    public QuizGenerationWorker(QuizRepository quizRepository, GeminiClient geminiClient,
                                TransactionTemplate tx) {
        this.quizRepository = quizRepository;
        this.geminiClient = geminiClient;
        this.tx = tx;
    }

    // @Async = this method runs in another thread; the caller does NOT wait for it.
    @Async
    public void generate(Long quizId, String text, int numberOfQuestions, Difficulty difficulty) {
        try {
            // 1. The slow part, with no transaction open.
            var generated = geminiClient.generateQuiz(text, numberOfQuestions, difficulty.name());

            // 2. A short transaction to save the result and switch to DRAFT.
            tx.executeWithoutResult(status -> {
                Quiz quiz = quizRepository.findById(quizId).orElseThrow();
                quiz.setTitle(generated.title());
                for (var g : generated.questions()) {
                    Question q = new Question();
                    q.setQuiz(quiz);
                    q.setText(g.text());
                    q.setOptions(new ArrayList<>(g.options()));
                    q.setCorrectIndex(g.correctIndex());
                    q.setExplanation(g.explanation());
                    quiz.getQuestions().add(q);
                }
                quiz.setStatus(QuizStatus.DRAFT);
                quizRepository.save(quiz);
            });
            log.info("Quiz {} generated, now DRAFT", quizId);

        } catch (Exception e) {
            log.error("Generation failed for quiz {}", quizId, e);
            String reason = (e instanceof ResponseStatusException r) ? r.getReason() : e.getMessage();
            String shortReason = reason == null ? "Unknown error"
                    : reason.substring(0, Math.min(reason.length(), 480));
            tx.executeWithoutResult(status ->
                    quizRepository.findById(quizId).ifPresent(q -> {
                        q.setStatus(QuizStatus.FAILED);
                        q.setErrorMessage(shortReason);
                        quizRepository.save(q);
                    }));
        }
    }
}