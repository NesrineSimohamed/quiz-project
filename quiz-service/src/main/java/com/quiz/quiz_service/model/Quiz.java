package com.quiz.quiz_service.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "quizzes")
@Getter @Setter @NoArgsConstructor
public class Quiz {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long userId;       // the teacher who owns it

    @Column(nullable = false)
    private Long documentId;   // the document it was generated from

    @Column(nullable = false)
    private String title;

    @Column(nullable = false)
    private LocalDateTime createdAt;

    // Stored as text ("DRAFT"), not as a number, so reordering the enum is safe.
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private QuizStatus status;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Difficulty difficulty;

    // Filled only if the generation failed.
    @Column(length = 500)
    private String errorMessage;

    @OneToMany(mappedBy = "quiz", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("id ASC")
    private List<Question> questions = new ArrayList<>();
}