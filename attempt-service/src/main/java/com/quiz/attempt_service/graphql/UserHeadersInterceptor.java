package com.quiz.attempt_service.graphql;

import org.springframework.graphql.server.WebGraphQlInterceptor;
import org.springframework.graphql.server.WebGraphQlRequest;
import org.springframework.graphql.server.WebGraphQlResponse;
import org.springframework.stereotype.Component;
import reactor.core.publisher.Mono;

import java.util.HashMap;
import java.util.Map;

// An interceptor sees every GraphQL request BEFORE it is executed.
// A GraphQL method can't read HTTP headers directly, so we copy the two headers the
// gateway adds (from the signed JWT) into the "GraphQL context",
// where controller methods can read them with @ContextValue.
@Component
public class UserHeadersInterceptor implements WebGraphQlInterceptor {

    @Override
    public Mono<WebGraphQlResponse> intercept(WebGraphQlRequest request, Chain chain) {
        Map<String, Object> values = new HashMap<>();
        String userId = request.getHeaders().getFirst("X-User-Id");
        String role = request.getHeaders().getFirst("X-User-Role");
        if (userId != null) values.put("userId", userId);
        if (role != null) values.put("role", role);

        request.configureExecutionInput((input, builder) -> builder.graphQLContext(values).build());
        return chain.next(request);   // continue the normal processing
    }
}