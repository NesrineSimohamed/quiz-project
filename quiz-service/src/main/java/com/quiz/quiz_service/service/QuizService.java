package com.quiz.quiz_service.service;

import com.quiz.quiz_service.client.DocumentClient;
import com.quiz.quiz_service.client.GeminiClient;
import com.quiz.quiz_service.dto.*;
import com.quiz.quiz_service.model.*;
import com.quiz.quiz_service.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
public class QuizService {

    private final QuizRepository quizRepository;
    private final AttemptRepository attemptRepository;
    private final DocumentClient documentClient;
    private final GeminiClient geminiClient;

    public QuizService(QuizRepository quizRepository, AttemptRepository attemptRepository,
                       DocumentClient documentClient, GeminiClient geminiClient) {
        this.quizRepository = quizRepository;
        this.attemptRepository = attemptRepository;
        this.documentClient = documentClient;
        this.geminiClient = geminiClient;
    }

    // NOT @Transactional on purpose: the slow AI call must not keep a
    // database connection open. Only save() opens its own short transaction.
    public QuizResponse generate(GenerateRequest request, Long userId) {
        // 1. Get the text from document-service
        var doc = documentClient.getDocument(request.documentId(), userId);

        // 2. Ask the AI
        var generated = geminiClient.generateQuiz(doc.extractedText(), request.numberOfQuestions());

        // 3. Convert the AI result into our models
        Quiz quiz = new Quiz();
        quiz.setUserId(userId);
        quiz.setDocumentId(doc.id());
        quiz.setTitle(generated.title());
        quiz.setCreatedAt(LocalDateTime.now());

        for (var g : generated.questions()) {
            Question q = new Question();
            q.setQuiz(quiz);                       // link the question to its quiz
            q.setText(g.text());
            q.setOptions(new ArrayList<>(g.options()));
            q.setCorrectIndex(g.correctIndex());
            q.setExplanation(g.explanation());
            quiz.getQuestions().add(q);
        }

        // 4. Save (cascade saves the questions too)
        return QuizResponse.from(quizRepository.save(quiz));
    }

    @Transactional(readOnly = true)
    public List<QuizSummary> list(Long userId) {
        return quizRepository.findByUserIdOrderByCreatedAtDesc(userId)
                .stream().map(QuizSummary::from).toList();
    }

    @Transactional(readOnly = true)
    public QuizResponse get(Long id, Long userId) {
        return QuizResponse.from(findOwnedQuiz(id, userId));
    }

    // Grading happens HERE, on the server, never in Angular.
    @Transactional
    public ResultResponse submit(Long id, SubmitRequest request, Long userId) {
        Quiz quiz = findOwnedQuiz(id, userId);
        List<Question> questions = quiz.getQuestions();
        List<Integer> answers = request.answers();

        int score = 0;
        List<ResultResponse.Detail> details = new ArrayList<>();
        for (int i = 0; i < questions.size(); i++) {
            Question q = questions.get(i);
            Integer answer = i < answers.size() ? answers.get(i) : null; // missing = unanswered
            boolean correct = answer != null && answer == q.getCorrectIndex();
            if (correct) score++;
            details.add(new ResultResponse.Detail(q.getId(), q.getText(),
                    List.copyOf(q.getOptions()), answer, q.getCorrectIndex(),
                    correct, q.getExplanation()));
        }

        Attempt attempt = new Attempt();
        attempt.setQuizId(quiz.getId());
        attempt.setUserId(userId);
        attempt.setScore(score);
        attempt.setTotal(questions.size());
        attempt.setTakenAt(LocalDateTime.now());
        attemptRepository.save(attempt);

        return new ResultResponse(attempt.getId(), score, questions.size(), details);
    }

    private Quiz findOwnedQuiz(Long id, Long userId) {
        return quizRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Quiz not found"));
    }
}