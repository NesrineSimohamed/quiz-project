package com.quiz.document_service.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

// Entity = one row of the "documents" table.
@Entity
@Table(name = "documents")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor
public class Document {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Which user owns this document (comes from the auth-service's user id).
    // It's a plain number, NOT a link to another table: each microservice
    // has its own database, so we can't join with the users table.
    @Column(nullable = false)
    private Long userId;

    @Column(nullable = false)
    private String fileName;

    // The text extracted from the file. A normal String column holds only
    // 255 characters, so we ask for the TEXT type (unlimited length).
    @Column(columnDefinition = "TEXT", nullable = false)
    private String extractedText;

    @Column(nullable = false)
    private LocalDateTime uploadedAt;
}