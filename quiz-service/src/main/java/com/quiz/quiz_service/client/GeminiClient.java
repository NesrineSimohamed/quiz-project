package com.quiz.quiz_service.client;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.ObjectMapper;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

// @Slf4j gives us a "log" object to print messages in the terminal.
@Slf4j
@Component
public class GeminiClient {

    // ---- Shapes of the quiz we ASK the AI to produce ----
    public record GeneratedQuiz(String title, List<GeneratedQuestion> questions) {}
    public record GeneratedQuestion(String text, List<String> options,
                                    int correctIndex, String explanation) {}

    // ---- Shape of Gemini's reply (we only map what we need) ----
    public record GeminiResponse(List<Candidate> candidates) {}
    public record Candidate(Content content) {}
    public record Content(List<Part> parts) {}
    public record Part(String text) {}

    // Our own small exception that remembers the HTTP status Google returned.
    private static class GeminiHttpException extends RuntimeException {
        final int status;
        GeminiHttpException(int status) {
            super("Gemini returned HTTP " + status);
            this.status = status;
        }
    }

    private static final String BASE_URL = "https://generativelanguage.googleapis.com/v1beta";

    // The JSON structure we force Gemini to follow.
    private static final String SCHEMA = """
        {
          "type": "object",
          "properties": {
            "title": { "type": "string" },
            "questions": {
              "type": "array",
              "items": {
                "type": "object",
                "properties": {
                  "text": { "type": "string" },
                  "options": { "type": "array", "items": { "type": "string" } },
                  "correctIndex": { "type": "integer" },
                  "explanation": { "type": "string" }
                },
                "required": ["text", "options", "correctIndex", "explanation"]
              }
            }
          },
          "required": ["title", "questions"]
        }
        """;

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();
    private final ObjectMapper objectMapper;
    private final String apiKey;
    private final String model;
    private final String fallbackModel;

    public GeminiClient(ObjectMapper objectMapper,
                        @Value("${gemini.api-key}") String apiKey,
                        @Value("${gemini.model}") String model,
                        @Value("${gemini.fallback-model:}") String fallbackModel) {
        this.objectMapper = objectMapper;
        this.apiKey = apiKey;
        this.model = model;
        this.fallbackModel = fallbackModel;
    }

    public GeneratedQuiz generateQuiz(String documentText, int numberOfQuestions) {
        if (apiKey == null || apiKey.isBlank()) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                    "GEMINI_API_KEY is not set");
        }

        String prompt = """
            You are a teacher. Create a multiple-choice quiz of exactly %d questions
            based ONLY on the document below.
            Rules:
            - Write the quiz in the same language as the document.
            - Each question has exactly 4 options and only one correct answer.
            - correctIndex is the position (0 to 3) of the correct option.
            - explanation: one short sentence saying why the answer is correct.
            - Do not invent facts that are not in the document.

            DOCUMENT:
            %s
            """.formatted(numberOfQuestions, documentText);

        // Models to try, in order: the main one, then the fallback (if configured).
        List<String> models = new ArrayList<>();
        models.add(model);
        if (fallbackModel != null && !fallbackModel.isBlank()) {
            models.add(fallbackModel);
        }

        String lastError = "unknown error";
        int lastStatus = 0;

        for (String m : models) {
            for (int attempt = 1; attempt <= 3; attempt++) {
                try {
                    GeneratedQuiz quiz = callGemini(m, prompt);
                    validate(quiz);
                    return quiz;
                } catch (GeminiHttpException e) {
                    lastStatus = e.status;
                    lastError = e.getMessage() + " (model " + m + ")";
                    log.warn("Attempt {} with model {} failed: HTTP {}", attempt, m, e.status);
                    // 503/500 = Google is busy: wait a bit and retry the same model.
                    // Anything else (429 quota, 400/404 bad model...): switch model.
                    if (e.status != 503 && e.status != 500) {
                        break;
                    }
                    if (!pause(attempt * 3000L)) {
                        break;
                    }
                } catch (Exception e) {
                    // Bad JSON from the AI, network problem...: retry
                    lastError = e.getClass().getSimpleName() + ": " + e.getMessage();
                    log.warn("Attempt {} with model {} failed: {}", attempt, m, lastError);
                }
            }
        }

        if (lastStatus == 429) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                    "AI quota reached, try again later");
        }
        throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                "The AI could not generate a quiz: " + lastError);
    }

    private GeneratedQuiz callGemini(String modelName, String prompt) throws Exception {
        // Request body, built with simple Maps (converted to JSON text below).
        Map<String, Object> body = Map.of(
                "contents", List.of(Map.of("parts", List.of(Map.of("text", prompt)))),
                "generationConfig", Map.of(
                        "responseMimeType", "application/json",   // answer in JSON only
                        "responseSchema", objectMapper.readValue(SCHEMA, Map.class)));

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(BASE_URL + "/models/" + modelName + ":generateContent"))
                .timeout(Duration.ofSeconds(90))                  // AI can be slow
                .header("Content-Type", "application/json")
                .header("x-goog-api-key", apiKey)                 // authentication
                .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(body)))
                .build();

        // We get the reply as plain text: no content-type conversion involved.
        HttpResponse<String> response =
                httpClient.send(request, HttpResponse.BodyHandlers.ofString());

        if (response.statusCode() != 200) {
            // Print Google's own explanation in the terminal.
            log.warn("Gemini error body: {}", response.body());
            throw new GeminiHttpException(response.statusCode());
        }

        GeminiResponse parsed = objectMapper.readValue(response.body(), GeminiResponse.class);
        // The quiz JSON arrives as TEXT inside candidates[0].content.parts[0].text
        String quizJson = parsed.candidates().get(0).content().parts().get(0).text();
        return objectMapper.readValue(quizJson, GeneratedQuiz.class);
    }

    // Never trust AI output blindly.
    private void validate(GeneratedQuiz quiz) {
        if (quiz.questions() == null || quiz.questions().isEmpty()) {
            throw new IllegalStateException("No questions returned");
        }
        for (GeneratedQuestion q : quiz.questions()) {
            if (q.options() == null || q.options().size() != 4
                    || q.correctIndex() < 0 || q.correctIndex() > 3) {
                throw new IllegalStateException("Invalid question format");
            }
        }
    }

    // Waits, returns false if the thread was interrupted.
    private boolean pause(long millis) {
        try {
            Thread.sleep(millis);
            return true;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return false;
        }
    }
}