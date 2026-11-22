package com.quiz.document_service.controller;

import com.quiz.document_service.dto.DocumentDetailResponse;
import com.quiz.document_service.dto.DocumentResponse;
import com.quiz.document_service.service.DocumentService;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;

@RestController
@RequestMapping("/documents")
public class DocumentController {

    private final DocumentService documentService;

    public DocumentController(DocumentService documentService) {
        this.documentService = documentService;
    }

    // POST /documents  (multipart/form-data, field name "file")
    // @RequestParam("file")  -> the uploaded file
    // @RequestHeader("X-User-Id") -> the user id, which the gateway will add later
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<DocumentResponse> upload(
            @RequestParam("file") MultipartFile file,
            @RequestHeader("X-User-Id") Long userId,
            // Added by the gateway from the signed token: the client can't fake it.
            @RequestHeader("X-User-Role") String role) {

        // Only teachers deposit courses (assignment: "l'enseignant dépose un cours").
        if (!"TEACHER".equals(role)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only teachers can upload courses");
        }
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(documentService.upload(file, userId));
    }

    // GET /documents -> the user's documents
    @GetMapping
    public List<DocumentResponse> list(@RequestHeader("X-User-Id") Long userId) {
        return documentService.list(userId);
    }

    // GET /documents/5 -> one document with its text
    // @PathVariable takes the {id} from the URL.
    @GetMapping("/{id}")
    public DocumentDetailResponse get(@PathVariable Long id,
                                      @RequestHeader("X-User-Id") Long userId) {
        return documentService.get(id, userId);
    }
}