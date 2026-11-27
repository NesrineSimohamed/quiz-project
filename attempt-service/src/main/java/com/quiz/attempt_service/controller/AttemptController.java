package com.quiz.attempt_service.controller;

import com.quiz.attempt_service.dto.*;
import com.quiz.attempt_service.service.AttemptService;
import com.quiz.attempt_service.service.ExplanationService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.List;

// X-User-Id and X-User-Role are added by the gateway from the signed JWT.
@RestController
@RequestMapping("/attempts")
public class AttemptController {

    private final AttemptService attemptService;
    private final ExplanationService explanationService;

    public AttemptController(AttemptService attemptService, ExplanationService explanationService) {
        this.attemptService = attemptService;
        this.explanationService = explanationService;
    }

    // A student submits answers and gets the grade immediately.
    @PostMapping
    public AttemptResultResponse submit(@Valid @RequestBody SubmitAttemptRequest request,
                                        @RequestHeader("X-User-Id") Long userId,
                                        @RequestHeader("X-User-Role") String role) {
        return attemptService.submit(request, userId, role);
    }

    // My history.
    @GetMapping("/mine")
    public List<AttemptSummary> mine(@RequestHeader("X-User-Id") Long userId) {
        return attemptService.mine(userId);
    }

    // Streams the AI explanation of a missed question (Server-Sent Events).
    // Returning an SseEmitter tells Spring: "keep the response open, I'll push data".
    @GetMapping("/{attemptId}/questions/{questionId}/explanation")
    public SseEmitter explain(@PathVariable Long attemptId,
                              @PathVariable Long questionId,
                              @RequestHeader("X-User-Id") Long userId,
                              @RequestHeader("X-User-Role") String role) {
        return explanationService.explain(attemptId, questionId, userId, role);
    }
}