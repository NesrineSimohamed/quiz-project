package com.quiz.attempt_service.controller;

import com.quiz.attempt_service.dto.*;
import com.quiz.attempt_service.service.AttemptService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;

// X-User-Id and X-User-Role are added by the gateway from the signed JWT.
@RestController
@RequestMapping("/attempts")
public class AttemptController {

    private final AttemptService attemptService;

    public AttemptController(AttemptService attemptService) {
        this.attemptService = attemptService;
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
}