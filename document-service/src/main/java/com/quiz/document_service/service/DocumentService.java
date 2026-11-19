package com.quiz.document_service.service;

import com.quiz.document_service.dto.DocumentDetailResponse;
import com.quiz.document_service.dto.DocumentResponse;
import com.quiz.document_service.model.Document;
import com.quiz.document_service.repository.DocumentRepository;
import org.apache.tika.Tika;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.InputStream;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;

@Service
public class DocumentService {

    // File types we accept.
    private static final Set<String> ALLOWED_EXTENSIONS = Set.of("pdf", "docx", "txt");

    // Safety limit: we keep at most this many characters, so we never send
    // an enormous text to the AI later.
    private static final int MAX_TEXT_LENGTH = 50_000;

    private final DocumentRepository documentRepository;
    private final Tika tika = new Tika(); // the text extractor

    public DocumentService(DocumentRepository documentRepository) {
        this.documentRepository = documentRepository;
    }

    public DocumentResponse upload(MultipartFile file, Long userId) {
        // Rule 1: a file must be present.
        if (file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "File is empty");
        }

        // Rule 2: only allowed extensions (pdf, docx, txt).
        String fileName = file.getOriginalFilename() == null ? "unknown" : file.getOriginalFilename();
        String extension = fileName.contains(".")
                ? fileName.substring(fileName.lastIndexOf('.') + 1).toLowerCase()
                : "";
        if (!ALLOWED_EXTENSIONS.contains(extension)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Only PDF, DOCX and TXT files are allowed");
        }

        // Rule 3: extract the text with Tika.
        String text;
        // try-with-resources closes the stream automatically when we're done.
        try (InputStream in = file.getInputStream()) {
            text = tika.parseToString(in).trim();
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY,
                    "Could not read this file");
        }

        // A scanned PDF (just images) gives no text.
        if (text.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY,
                    "No text found in this file");
        }

        // Rule 4: cut the text if it's too long.
        if (text.length() > MAX_TEXT_LENGTH) {
            text = text.substring(0, MAX_TEXT_LENGTH);
        }

        // Build the model and let the repository save it.
        Document doc = new Document();
        doc.setUserId(userId);
        doc.setFileName(fileName);
        doc.setExtractedText(text);
        doc.setUploadedAt(LocalDateTime.now());

        return DocumentResponse.from(documentRepository.save(doc));
    }

    // All documents of one user, converted to DTOs.
    public List<DocumentResponse> list(Long userId) {
        return documentRepository.findByUserIdOrderByUploadedAtDesc(userId)
                .stream()
                .map(DocumentResponse::from)
                .toList();
    }

    // One document with its text. 404 if it doesn't exist OR belongs to someone else.
    public DocumentDetailResponse get(Long id, Long userId) {
        Document doc = documentRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Document not found"));
        return DocumentDetailResponse.from(doc);
    }
}