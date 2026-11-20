package com.quiz.quiz_service.controller;

import com.quiz.quiz_service.dto.*;
import com.quiz.quiz_service.service.QuizService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/quizzes")
public class QuizController {

    private final QuizService quizService;

    public QuizController(QuizService quizService) {
        this.quizService = quizService;
    }

    @PostMapping("/generate")
    public ResponseEntity<QuizResponse> generate(@Valid @RequestBody GenerateRequest request,
                                                 @RequestHeader("X-User-Id") Long userId) {
        return ResponseEntity.status(HttpStatus.CREATED).body(quizService.generate(request, userId));
    }

    @GetMapping
    public List<QuizSummary> list(@RequestHeader("X-User-Id") Long userId) {
        return quizService.list(userId);
    }

    @GetMapping("/{id}")
    public QuizResponse get(@PathVariable Long id, @RequestHeader("X-User-Id") Long userId) {
        return quizService.get(id, userId);
    }

    @PostMapping("/{id}/submit")
    public ResultResponse submit(@PathVariable Long id,
                                 @Valid @RequestBody SubmitRequest request,
                                 @RequestHeader("X-User-Id") Long userId) {
        return quizService.submit(id, request, userId);
    }
}