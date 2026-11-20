package com.quiz.quiz_service.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

// One time a user took a quiz, with the score.
@Entity
@Table(name = "attempts")
@Getter @Setter @NoArgsConstructor
public class Attempt {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false) private Long quizId;
    @Column(nullable = false) private Long userId;
    @Column(nullable = false) private int score;   // number of correct answers
    @Column(nullable = false) private int total;   // number of questions
    @Column(nullable = false) private LocalDateTime takenAt;
}