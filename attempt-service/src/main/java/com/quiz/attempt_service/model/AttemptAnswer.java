package com.quiz.attempt_service.model;

import jakarta.persistence.*;
import lombok.*;

// The student's answer to ONE question inside an attempt.
@Entity
@Table(name = "attempt_answers")
@Getter @Setter @NoArgsConstructor
public class AttemptAnswer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "attempt_id")
    private Attempt attempt;

    @Column(nullable = false)
    private Long questionId;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String questionText;   // copied, so the dashboard can show it

    private Integer chosenIndex;   // null = the student left it blank

    @Column(nullable = false)
    private boolean correct;
}