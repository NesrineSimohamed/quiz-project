package com.quiz.quiz_service.service;

import com.quiz.quiz_service.client.DocumentClient;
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
    private final QuizGenerationWorker generationWorker;

    public QuizService(QuizRepository quizRepository, AttemptRepository attemptRepository,
                       DocumentClient documentClient, QuizGenerationWorker generationWorker) {
        this.quizRepository = quizRepository;
        this.attemptRepository = attemptRepository;
        this.documentClient = documentClient;
        this.generationWorker = generationWorker;
    }

    // ================= TEACHER =================

    // Returns immediately; the AI works in the background.
    public QuizSummary requestGeneration(GenerateRequest request, Long userId, String role) {
        requireTeacher(role);

        // Also checks that this document really belongs to this teacher.
        var doc = documentClient.getDocument(request.documentId(), userId);

        Quiz quiz = new Quiz();
        quiz.setUserId(userId);
        quiz.setDocumentId(doc.id());
        quiz.setTitle("Quiz: " + doc.fileName());      // temporary, the AI will give a real title
        quiz.setStatus(QuizStatus.GENERATING);
        quiz.setDifficulty(request.difficulty());
        quiz.setCreatedAt(LocalDateTime.now());
        quiz = quizRepository.save(quiz);              // committed NOW, before the worker starts

        generationWorker.generate(quiz.getId(), doc.extractedText(),
                request.numberOfQuestions(), request.difficulty());

        return QuizSummary.from(quiz);
    }

    @Transactional(readOnly = true)
    public List<QuizSummary> listMine(Long userId, String role) {
        requireTeacher(role);
        return quizRepository.findByUserIdOrderByCreatedAtDesc(userId)
                .stream().map(QuizSummary::from).toList();
    }

    @Transactional(readOnly = true)
    public QuizReviewResponse review(Long id, Long userId, String role) {
        requireTeacher(role);
        return QuizReviewResponse.from(findOwnedQuiz(id, userId));
    }

    @Transactional
    public QuizReviewResponse updateQuestion(Long quizId, Long questionId,
                                             UpdateQuestionRequest req, Long userId, String role) {
        Quiz quiz = findOwnedDraft(quizId, userId, role);
        Question q = quiz.getQuestions().stream()
                .filter(x -> x.getId().equals(questionId)).findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Question not found"));

        q.setText(req.text());
        q.getOptions().clear();                 // replace the options in place
        q.getOptions().addAll(req.options());
        q.setCorrectIndex(req.correctIndex());
        q.setExplanation(req.explanation());
        return QuizReviewResponse.from(quiz);   // saved automatically at the end of the transaction
    }

    @Transactional
    public void deleteQuestion(Long quizId, Long questionId, Long userId, String role) {
        Quiz quiz = findOwnedDraft(quizId, userId, role);
        // orphanRemoval = a question removed from the list is deleted from the database.
        boolean removed = quiz.getQuestions().removeIf(x -> x.getId().equals(questionId));
        if (!removed) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Question not found");
        }
    }

    @Transactional
    public QuizSummary publish(Long quizId, Long userId, String role) {
        Quiz quiz = findOwnedDraft(quizId, userId, role);
        if (quiz.getQuestions().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Cannot publish a quiz without questions");
        }
        quiz.setStatus(QuizStatus.PUBLISHED);   // from now on, students can see it
        return QuizSummary.from(quiz);
    }

    // ================= STUDENTS (and everyone) =================

    // Only PUBLISHED quizzes are ever visible here.
    @Transactional(readOnly = true)
    public List<QuizSummary> listPublished() {
        return quizRepository.findByStatusOrderByCreatedAtDesc(QuizStatus.PUBLISHED)
                .stream().map(QuizSummary::from).toList();
    }

    // The quiz WITHOUT answers. A draft is treated as "not found" for students.
    @Transactional(readOnly = true)
    public QuizResponse getPublished(Long id) {
        return QuizResponse.from(findPublished(id));
    }

    // TEMPORARY: grading stays here for now. In Step 4 it moves to attempt-service.
    @Transactional
    public ResultResponse submit(Long id, SubmitRequest request, Long userId) {
        Quiz quiz = findPublished(id);
        List<Question> questions = quiz.getQuestions();
        List<Integer> answers = request.answers();

        int score = 0;
        List<ResultResponse.Detail> details = new ArrayList<>();
        for (int i = 0; i < questions.size(); i++) {
            Question q = questions.get(i);
            Integer answer = i < answers.size() ? answers.get(i) : null;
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

    // ================= helpers =================

    private void requireTeacher(String role) {
        if (!"TEACHER".equals(role)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Teacher role required");
        }
    }

    private Quiz findOwnedQuiz(Long id, Long userId) {
        return quizRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Quiz not found"));
    }

    // A quiz can only be modified by its owner AND only while it is a DRAFT.
    private Quiz findOwnedDraft(Long id, Long userId, String role) {
        requireTeacher(role);
        Quiz quiz = findOwnedQuiz(id, userId);
        if (quiz.getStatus() != QuizStatus.DRAFT) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Only a DRAFT quiz can be modified (current status: " + quiz.getStatus() + ")");
        }
        return quiz;
    }

    private Quiz findPublished(Long id) {
        return quizRepository.findById(id)
                .filter(q -> q.getStatus() == QuizStatus.PUBLISHED)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Quiz not found"));
    }
}