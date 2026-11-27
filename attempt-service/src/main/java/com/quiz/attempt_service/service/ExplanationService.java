package com.quiz.attempt_service.service;

import com.quiz.attempt_service.client.GeminiStreamClient;
import com.quiz.attempt_service.model.Attempt;
import com.quiz.attempt_service.model.AttemptAnswer;
import com.quiz.attempt_service.repository.AttemptAnswerRepository;
import com.quiz.attempt_service.repository.AttemptRepository;
import com.quiz.grpc.AnswerKeyReply;
import com.quiz.grpc.AnswerKeyRequest;
import com.quiz.grpc.QuestionKey;
import com.quiz.grpc.QuizGradingGrpc;
import io.grpc.StatusRuntimeException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@Slf4j
@Service
public class ExplanationService {

    private final AttemptRepository attemptRepository;
    private final AttemptAnswerRepository answerRepository;
    private final QuizGradingGrpc.QuizGradingBlockingStub quizGrading;
    private final GeminiStreamClient gemini;

    // The streaming runs in its own thread, so the request thread is freed at once.
    // Virtual threads are very light (almost no memory), perfect for "waiting" tasks.
    private final ExecutorService executor = Executors.newVirtualThreadPerTaskExecutor();

    public ExplanationService(AttemptRepository attemptRepository,
                              AttemptAnswerRepository answerRepository,
                              QuizGradingGrpc.QuizGradingBlockingStub quizGrading,
                              GeminiStreamClient gemini) {
        this.attemptRepository = attemptRepository;
        this.answerRepository = answerRepository;
        this.quizGrading = quizGrading;
        this.gemini = gemini;
    }

    public SseEmitter explain(Long attemptId, Long questionId, Long userId, String role) {
        // ---------- 1. All checks FIRST, so errors are normal HTTP errors ----------
        if (!"STUDENT".equals(role)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only students can ask for explanations");
        }

        // Must be MY attempt (404 otherwise: we don't reveal that it exists).
        Attempt attempt = attemptRepository.findById(attemptId)
                .filter(a -> a.getUserId().equals(userId))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Attempt not found"));

        AttemptAnswer answer = answerRepository.findByAttemptIdAndQuestionId(attemptId, questionId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Question not found in this attempt"));

        // The assignment: explanations are for MISSED questions only.
        // This also stops students from reading the correct answer of a question they got right... or never saw.
        if (answer.isCorrect()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only missed questions can be explained");
        }

        // Get the question's details from quiz-service (gRPC, already built).
        AnswerKeyReply key;
        try {
            key = quizGrading.getAnswerKey(AnswerKeyRequest.newBuilder().setQuizId(attempt.getQuizId()).build());
        } catch (StatusRuntimeException e) {
            log.error("gRPC call to quiz-service failed", e);
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Quiz service is unavailable");
        }
        if (!key.getFound()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Quiz not found");
        }
        QuestionKey question = key.getQuestionsList().stream()
                .filter(q -> q.getQuestionId() == questionId)
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Question not found"));

        String prompt = buildPrompt(question, answer.getChosenIndex());

        // ---------- 2. Stream the answer in the background ----------
        SseEmitter emitter = new SseEmitter(120_000L);   // the connection may stay open 2 minutes
        executor.execute(() -> {
            try {
                gemini.stream(prompt, piece -> {
                    try {
                        // Each call sends one SSE message to the browser, immediately.
                        emitter.send(SseEmitter.event().data(piece));
                    } catch (IOException e) {
                        throw new UncheckedIOException(e);   // the student closed the page
                    }
                });
                emitter.complete();                          // end of the stream
            } catch (Exception e) {
               log.warn("Explanation stream failed", e);
                try {
                    emitter.send(SseEmitter.event().name("error")
                            .data("The explanation is unavailable right now, please try again."));
                    emitter.complete();
                } catch (Exception ignored) {
                    // the client is already gone
                }
            }
        });
        return emitter;
    }

    private String buildPrompt(QuestionKey q, Integer chosenIndex) {
        StringBuilder options = new StringBuilder();
        for (int i = 0; i < q.getOptionsCount(); i++) {
            options.append((char) ('A' + i)).append(". ").append(q.getOptions(i)).append("\n");
        }

        String studentAnswer = "(left blank)";
        if (chosenIndex != null && chosenIndex >= 0 && chosenIndex < q.getOptionsCount()) {
            studentAnswer = q.getOptions(chosenIndex);
        }
        String correctAnswer = q.getOptions(q.getCorrectIndex());

        return """
            You are a patient tutor helping a student who got a quiz question wrong.

            Question: %s
            Options:
            %s
            Student's answer: %s
            Correct answer: %s
            Teacher's note: %s

            Explain in at most 120 words why the correct answer is right and why the
            student's answer is wrong (if it was left blank, explain how to reason to the answer).
            Write in the same language as the question. Plain text only: no markdown, no headings.
            """.formatted(q.getText(), options, studentAnswer, correctAnswer, q.getExplanation());
    }
}