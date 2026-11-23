package com.quiz.attempt_service.graphql;

import graphql.GraphQLError;
import graphql.GraphqlErrorBuilder;
import graphql.schema.DataFetchingEnvironment;
import org.springframework.graphql.execution.DataFetcherExceptionResolverAdapter;
import org.springframework.graphql.execution.ErrorType;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

@Component
public class GraphQlErrorHandler extends DataFetcherExceptionResolverAdapter {

    @Override
    protected GraphQLError resolveToSingleError(Throwable ex, DataFetchingEnvironment env) {
        if (ex instanceof ResponseStatusException e) {
            ErrorType type = switch (e.getStatusCode().value()) {
                case 403 -> ErrorType.FORBIDDEN;
                case 404 -> ErrorType.NOT_FOUND;
                default -> ErrorType.BAD_REQUEST;
            };
            return GraphqlErrorBuilder.newError(env)
                    .errorType(type)
                    .message(e.getReason())
                    .build();
        }
        return null;   // other exceptions: Spring's default handling
    }
}