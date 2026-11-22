package com.quiz.quiz_service.model;

// The possible states of a quiz. An enum = a fixed list of allowed values.
public enum QuizStatus {
    GENERATING,  // the AI is working in the background
    DRAFT,       // generated, waiting for the teacher's review
    PUBLISHED,   // validated by the teacher, visible to students
    FAILED       // the AI could not generate it
}