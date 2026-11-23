package com.quiz.attempt_service.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

// One time a student took a quiz.
@Entity
@Table(name = "attempts")
@Getter @Setter @NoArgsConstructor
public class Attempt {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false) private Long quizId;
    // A COPY of the quiz title and the teacher's id. Each service owns its own data:
    // storing what we need avoids calling quiz-service every time we show a list
    // or build the teacher's dashboard.
    @Column(nullable = false) private String quizTitle;
    @Column(nullable = false) private Long quizOwnerId;

    @Column(nullable = false) private Long userId;      // the student
    @Column(nullable = false) private int score;
    @Column(nullable = false) private int total;
    @Column(nullable = false) private LocalDateTime takenAt;

    // The answer given to each question (needed later for "most missed questions").
    @OneToMany(mappedBy = "attempt", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("id ASC")
    private List<AttemptAnswer> answers = new ArrayList<>();
}