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
    private Long userId;       // owner (plain number: the users table is in another database)

    @Column(nullable = false)
    private Long documentId;   // which document it was generated from

    @Column(nullable = false)
    private String title;

    @Column(nullable = false)
    private LocalDateTime createdAt;

    // One quiz has many questions.
    // mappedBy = the "quiz" field in Question owns the link.
    // cascade ALL = saving/deleting a quiz also saves/deletes its questions.
    // @OrderBy keeps questions in creation order.
    @OneToMany(mappedBy = "quiz", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("id ASC")
    private List<Question> questions = new ArrayList<>();
}