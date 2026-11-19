package com.quiz.document_service.repository;

import com.quiz.document_service.model.Document;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface DocumentRepository extends JpaRepository<Document, Long> {

    // WHERE user_id = ? ORDER BY uploaded_at DESC  (newest first)
    List<Document> findByUserIdOrderByUploadedAtDesc(Long userId);

    // WHERE id = ? AND user_id = ?
    // Security: a user can only open HIS documents, never someone else's.
    Optional<Document> findByIdAndUserId(Long id, Long userId);
}