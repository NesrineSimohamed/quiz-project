package com.quiz.attempt_service;

import com.quiz.grpc.QuizGradingGrpc;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.grpc.client.ImportGrpcClients;

// @ImportGrpcClients creates a ready-to-use "stub" bean: an object whose methods
// (getAnswerKey) call quiz-service over gRPC. target = "quiz" refers to the channel
// configured in application.properties (spring.grpc.client.channel.quiz.target).
@SpringBootApplication
@ImportGrpcClients(target = "quiz", types = QuizGradingGrpc.QuizGradingBlockingStub.class)
public class AttemptServiceApplication {
    public static void main(String[] args) {
        SpringApplication.run(AttemptServiceApplication.class, args);
    }
}