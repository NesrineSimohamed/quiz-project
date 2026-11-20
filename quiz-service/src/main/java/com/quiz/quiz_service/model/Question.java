package com.quiz.quiz_service.model;

import jakarta.persistence.*;
import lombok.*;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "questions")
@Getter @Setter @NoArgsConstructor
public class Question {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Many questions belong to one quiz (this creates the quiz_id column).
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "quiz_id")
    private Quiz quiz;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String text;

    // The 4 answer choices, stored in a separate small table.
    // @OrderColumn remembers the order (index 0,1,2,3), which matters
    // because correctIndex points to a position in this list.
    @ElementCollection(fetch = FetchType.EAGER)
    @OrderColumn
    @Column(length = 1000)
    private List<String> options = new ArrayList<>();

    // Position (0-3) of the right answer in "options".
    @Column(nullable = false)
    private int correctIndex;

    @Column(columnDefinition = "TEXT")
    private String explanation;
}