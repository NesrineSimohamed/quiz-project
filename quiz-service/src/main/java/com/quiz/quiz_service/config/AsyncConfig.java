package com.quiz.quiz_service.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableAsync;

// Turns on support for @Async methods (without it, @Async is ignored).
@Configuration
@EnableAsync
public class AsyncConfig {}