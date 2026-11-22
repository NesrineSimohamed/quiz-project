package com.quiz.quiz_service.controller;

import com.quiz.quiz_service.dto.*;
import com.quiz.quiz_service.service.QuizService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

// X-User-Id and X-User-Role are added by the gateway from the signed JWT.
@RestController
@RequestMapping("/quizzes")
public class QuizController {

    private final QuizService quizService;

    public QuizController(QuizService quizService) {
        this.quizService = quizService;
    }

    // ---------- teacher ----------

    // 202 Accepted = "received, processing continues in the background"
    @PostMapping("/generate")
    public ResponseEntity<QuizSummary> generate(@Valid @RequestBody GenerateRequest request,
                                                @RequestHeader("X-User-Id") Long userId,
                                                @RequestHeader("X-User-Role") String role) {
        return ResponseEntity.accepted().body(quizService.requestGeneration(request, userId, role));
    }

    // All my quizzes with their status (Angular polls this to know when a draft is ready).
    @GetMapping("/mine")
    public List<QuizSummary> mine(@RequestHeader("X-User-Id") Long userId,
                                  @RequestHeader("X-User-Role") String role) {
        return quizService.listMine(userId, role);
    }

    @GetMapping("/{id}/review")
    public QuizReviewResponse review(@PathVariable Long id,
                                     @RequestHeader("X-User-Id") Long userId,
                                     @RequestHeader("X-User-Role") String role) {
        return quizService.review(id, userId, role);
    }

    @PutMapping("/{id}/questions/{questionId}")
    public QuizReviewResponse updateQuestion(@PathVariable Long id, @PathVariable Long questionId,
                                             @Valid @RequestBody UpdateQuestionRequest request,
                                             @RequestHeader("X-User-Id") Long userId,
                                             @RequestHeader("X-User-Role") String role) {
        return quizService.updateQuestion(id, questionId, request, userId, role);
    }

    @DeleteMapping("/{id}/questions/{questionId}")
    public ResponseEntity<Void> deleteQuestion(@PathVariable Long id, @PathVariable Long questionId,
                                               @RequestHeader("X-User-Id") Long userId,
                                               @RequestHeader("X-User-Role") String role) {
        quizService.deleteQuestion(id, questionId, userId, role);
        return ResponseEntity.noContent().build();   // 204
    }

    @PostMapping("/{id}/publish")
    public QuizSummary publish(@PathVariable Long id,
                               @RequestHeader("X-User-Id") Long userId,
                               @RequestHeader("X-User-Role") String role) {
        return quizService.publish(id, userId, role);
    }

    // ---------- students ----------

    @GetMapping
    public List<QuizSummary> listPublished() {
        return quizService.listPublished();
    }

    @GetMapping("/{id}")
    public QuizResponse get(@PathVariable Long id) {
        return quizService.getPublished(id);
    }

    @PostMapping("/{id}/submit")
    public ResultResponse submit(@PathVariable Long id,
                                 @Valid @RequestBody SubmitRequest request,
                                 @RequestHeader("X-User-Id") Long userId) {
        return quizService.submit(id, request, userId);
    }
}