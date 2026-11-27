package com.quiz.attempt_service.client;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import tools.jackson.databind.ObjectMapper;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import java.util.function.Consumer;
import java.util.stream.Collectors;
import java.util.stream.Stream;

// Calls Gemini in STREAMING mode and hands each piece of text to a callback
// as soon as it arrives. Retries on overload, then falls back to a second model.
@Slf4j
@Component
public class GeminiStreamClient {

    // Shape of ONE streamed piece (we only map what we need; extra fields are ignored).
    public record Chunk(List<Candidate> candidates) {}
    public record Candidate(Content content) {}
    public record Content(List<Part> parts) {}
    public record Part(String text) {}

    // Remembers the HTTP status that Google returned.
    private static class GeminiHttpException extends RuntimeException {
        final int status;
        GeminiHttpException(int status) {
            super("Gemini returned HTTP " + status);
            this.status = status;
        }
    }

    private static final String BASE_URL = "https://generativelanguage.googleapis.com/v1beta";
    private static final int ATTEMPTS_PER_MODEL = 2;

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();
    private final ObjectMapper objectMapper;
    private final String apiKey;
    private final String model;
    private final String fallbackModel;
    private final String thinkingLevel;

    public GeminiStreamClient(ObjectMapper objectMapper,
                              @Value("${gemini.api-key}") String apiKey,
                              @Value("${gemini.model}") String model,
                              @Value("${gemini.fallback-model:}") String fallbackModel,
                              @Value("${gemini.thinking-level:low}") String thinkingLevel) {
        this.objectMapper = objectMapper;
        this.apiKey = apiKey;
        this.model = model;
        this.fallbackModel = fallbackModel;
        this.thinkingLevel = thinkingLevel;
    }

    // Blocks until the answer is complete; calls onText for every piece received.
    public void stream(String prompt, Consumer<String> onText) throws Exception {
        if (apiKey == null || apiKey.isBlank()) {
            throw new IllegalStateException("GEMINI_API_KEY is not set");
        }

        // Models to try, in order: the main one, then the fallback (if configured).
        List<String> models = new ArrayList<>();
        models.add(model);
        if (fallbackModel != null && !fallbackModel.isBlank() && !fallbackModel.equals(model)) {
            models.add(fallbackModel);
        }

        Exception last = null;
        for (String m : models) {
            for (int attempt = 1; attempt <= ATTEMPTS_PER_MODEL; attempt++) {
                // Did we already send text to the student? (an array so the lambda can change it)
                boolean[] started = {false};
                try {
                    streamOnce(m, prompt, piece -> {
                        started[0] = true;
                        onText.accept(piece);
                    });
                    return;   // finished successfully
                } catch (GeminiHttpException e) {
                    last = e;
                    log.warn("Explanation attempt {} with model {} failed: HTTP {}", attempt, m, e.status);
                    if (started[0]) throw e;               // text already sent: can't restart
                    // 503/500 = Google is busy: wait and retry the same model.
                    // Anything else (429, 400, 404...): switch to the next model.
                    if (e.status != 503 && e.status != 500) break;
                    pause(attempt * 2000L);
                } catch (Exception e) {
                    last = e;
                    log.warn("Explanation attempt {} with model {} failed: {}", attempt, m, e.toString());
                    if (started[0]) throw e;
                }
            }
        }
        throw last;
    }

    // One streaming call to ONE model.
    private void streamOnce(String modelName, String prompt, Consumer<String> onText) throws Exception {
        Map<String, Object> generationConfig = new HashMap<>();
        // Less "thinking" = the first words appear sooner. Only for the MAIN model:
        // another model may reject this setting.
        if (modelName.equals(model) && !thinkingLevel.isBlank() && !thinkingLevel.equalsIgnoreCase("off")) {
            generationConfig.put("thinkingConfig", Map.of("thinkingLevel", thinkingLevel));
        }
        Map<String, Object> body = Map.of(
                "contents", List.of(Map.of("parts", List.of(Map.of("text", prompt)))),
                "generationConfig", generationConfig);

        HttpRequest request = HttpRequest.newBuilder()
                // alt=sse asks Gemini for a stream of "data: {...}" lines
                .uri(URI.create(BASE_URL + "/models/" + modelName + ":streamGenerateContent?alt=sse"))
                .timeout(Duration.ofSeconds(60))
                .header("Content-Type", "application/json")
                .header("x-goog-api-key", apiKey)
                .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(body)))
                .build();

        // ofLines() gives us the reply line by line AS IT ARRIVES (not at the end).
        HttpResponse<Stream<String>> response =
                httpClient.send(request, HttpResponse.BodyHandlers.ofLines());

        try (Stream<String> lines = response.body()) {
            if (response.statusCode() != 200) {
                log.warn("Gemini error body: {}", lines.collect(Collectors.joining("\n")));
                throw new GeminiHttpException(response.statusCode());
            }
            Iterator<String> it = lines.iterator();
            while (it.hasNext()) {
                String line = it.next();
                if (!line.startsWith("data:")) {
                    continue;                       // blank separator lines
                }
                String json = line.substring(5).trim();
                if (json.isEmpty()) {
                    continue;
                }
                String text = extractText(objectMapper.readValue(json, Chunk.class));
                if (!text.isEmpty()) {
                    onText.accept(text);            // forward this piece immediately
                }
            }
        }
    }

    // Collects the text of one chunk, safely (some chunks have no text).
    private String extractText(Chunk chunk) {
        StringBuilder sb = new StringBuilder();
        if (chunk.candidates() != null) {
            for (Candidate c : chunk.candidates()) {
                if (c.content() != null && c.content().parts() != null) {
                    for (Part p : c.content().parts()) {
                        if (p.text() != null) {
                            sb.append(p.text());
                        }
                    }
                }
            }
        }
        return sb.toString();
    }

    private void pause(long millis) {
        try {
            Thread.sleep(millis);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }
}