package com.quiz.attempt_service.service;

import com.quiz.attempt_service.dto.*;
import com.quiz.attempt_service.model.Attempt;
import com.quiz.attempt_service.model.AttemptAnswer;
import com.quiz.attempt_service.repository.AttemptRepository;
import com.quiz.grpc.AnswerKeyReply;
import com.quiz.grpc.AnswerKeyRequest;
import com.quiz.grpc.QuizGradingGrpc;
import io.grpc.StatusRuntimeException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;    

@Slf4j
@Service
public class AttemptService {

    private final AttemptRepository attemptRepository;
    // The gRPC stub: calling its methods = calling quiz-service remotely.
    private final QuizGradingGrpc.QuizGradingBlockingStub quizGrading;

    public AttemptService(AttemptRepository attemptRepository,
                          QuizGradingGrpc.QuizGradingBlockingStub quizGrading) {
        this.attemptRepository = attemptRepository;
        this.quizGrading = quizGrading;
    }

    // NOT @Transactional on purpose: the remote call must not hold a database connection.
    public AttemptResultResponse submit(SubmitAttemptRequest request, Long userId, String role) {
        if (!"STUDENT".equals(role)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only students can take quizzes");
        }

        // 1. Ask quiz-service for the answer key through gRPC.
        AnswerKeyReply key;
        try {
            key = quizGrading.getAnswerKey(
                    AnswerKeyRequest.newBuilder().setQuizId(request.quizId()).build());
        } catch (StatusRuntimeException e) {
            // quiz-service is down, or its gRPC port is unreachable
            log.error("gRPC call to quiz-service failed", e);
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Quiz service is unavailable");
        }
        if (!key.getFound()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Quiz not found");
        }

        // 2. Grade: compare each answer with the correct index.
        List<Integer> answers = request.answers();
        Attempt attempt = new Attempt();
        attempt.setQuizId(key.getQuizId());
        attempt.setQuizTitle(key.getTitle());
        attempt.setQuizOwnerId(key.getOwnerId());
        attempt.setUserId(userId);
        attempt.setTakenAt(LocalDateTime.now());

        int score = 0;
        List<AttemptResultResponse.Detail> details = new ArrayList<>();
        List<com.quiz.grpc.QuestionKey> questions = key.getQuestionsList();

        for (int i = 0; i < questions.size(); i++) {
            com.quiz.grpc.QuestionKey q = questions.get(i);
            Integer chosen = i < answers.size() ? answers.get(i) : null;   // missing = blank
            boolean correct = chosen != null && chosen == q.getCorrectIndex();
            if (correct) score++;

            AttemptAnswer aa = new AttemptAnswer();
            aa.setAttempt(attempt);
            aa.setQuestionId(q.getQuestionId());
            aa.setQuestionText(q.getText());
            aa.setChosenIndex(chosen);
            aa.setCorrect(correct);
            attempt.getAnswers().add(aa);

            details.add(new AttemptResultResponse.Detail(q.getQuestionId(), q.getText(),
                    List.copyOf(q.getOptionsList()), chosen, q.getCorrectIndex(),
                    correct, q.getExplanation()));
        }
        attempt.setScore(score);
        attempt.setTotal(questions.size());

        // 3. Save the attempt (cascade saves its answers too).
        attemptRepository.save(attempt);
        return new AttemptResultResponse(attempt.getId(), attempt.getQuizId(),
                attempt.getQuizTitle(), score, questions.size(), details);
    }

    public List<AttemptSummary> mine(Long userId) {
        return attemptRepository.findByUserIdOrderByTakenAtDesc(userId)
                .stream().map(AttemptSummary::from).toList();
    }
}