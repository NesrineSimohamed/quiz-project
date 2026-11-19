package com.quiz.document_service.dto;

import com.quiz.document_service.model.Document;
import java.time.LocalDateTime;

// What we send back in lists. It does NOT contain the full text:
// sending 50 pages of text for every document in a list would be wasteful.
public record DocumentResponse(
        Long id,
        String fileName,
        LocalDateTime uploadedAt,
        int textLength   // number of characters, handy for the UI
) {
    // Converts a Document (model) into a DocumentResponse (DTO).
    public static DocumentResponse from(Document d) {
        return new DocumentResponse(d.getId(), d.getFileName(),
                d.getUploadedAt(), d.getExtractedText().length());
    }
}