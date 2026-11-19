package com.quiz.document_service.dto;

import com.quiz.document_service.model.Document;
import java.time.LocalDateTime;

// Same as above but WITH the text. Used when opening one document.
// The quiz-service will call this to get the text for the AI.
public record DocumentDetailResponse(
        Long id,
        String fileName,
        LocalDateTime uploadedAt,
        String extractedText
) {
    public static DocumentDetailResponse from(Document d) {
        return new DocumentDetailResponse(d.getId(), d.getFileName(),
                d.getUploadedAt(), d.getExtractedText());
    }
}