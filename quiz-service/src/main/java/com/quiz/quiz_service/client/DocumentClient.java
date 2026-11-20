package com.quiz.quiz_service.client;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;
@Slf4j

// @Component = a generic Spring bean. Its only job: talk to document-service.
@Component
public class DocumentClient {

    // The part of document-service's answer that we care about.
    public record DocumentData(Long id, String fileName, String extractedText) {}

    private final RestClient restClient;

    public DocumentClient(@Value("${documents.service.url}") String baseUrl) {
        this.restClient = RestClient.builder().baseUrl(baseUrl).build();
    }

    public DocumentData getDocument(Long documentId, Long userId) {
        try {
            return restClient.get()
                    .uri("/documents/{id}", documentId)
                    .header("X-User-Id", String.valueOf(userId)) // pass the user along
                    .retrieve()
                    .body(DocumentData.class);
        } catch (RestClientResponseException e) {
            // document-service answered with an error (404 = not found / not yours)
            if (e.getStatusCode().value() == 404) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Document not found");
            }
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Document service error");
        } catch (Exception e) {
            // "log" is created by @Slf4j. It prints the REAL cause in the terminal.
            log.error("Call to document-service failed", e);
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Document service is unavailable");
        }
    }
}