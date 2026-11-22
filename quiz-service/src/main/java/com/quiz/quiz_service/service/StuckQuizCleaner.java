package com.quiz.quiz_service.service;

import com.quiz.quiz_service.model.Quiz;
import com.quiz.quiz_service.model.QuizStatus;
import com.quiz.quiz_service.repository.QuizRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.util.List;

// A CommandLineRunner is run ONCE by Spring, right after the application starts.
// A generation can't survive a restart (its background thread dies with the app),
// so any quiz still marked GENERATING at startup is certainly abandoned.
@Slf4j
@Component
public class StuckQuizCleaner implements CommandLineRunner {

    private final QuizRepository quizRepository;

    public StuckQuizCleaner(QuizRepository quizRepository) {
        this.quizRepository = quizRepository;
    }

    @Override
    public void run(String... args) {
        List<Quiz> stuck = quizRepository.findByStatus(QuizStatus.GENERATING);
        for (Quiz q : stuck) {
            q.setStatus(QuizStatus.FAILED);
            q.setErrorMessage("Interrupted by a restart, please generate again");
        }
        quizRepository.saveAll(stuck);
        if (!stuck.isEmpty()) {
            log.info("Marked {} abandoned quiz(es) as FAILED", stuck.size());
        }
    }
}