package com.quiz.attempt_service.graphql;

import com.quiz.attempt_service.dto.QuizDashboard;
import com.quiz.attempt_service.dto.QuizStats;
import com.quiz.attempt_service.service.DashboardService;
import org.springframework.graphql.data.method.annotation.Argument;
import org.springframework.graphql.data.method.annotation.ContextValue;
import org.springframework.graphql.data.method.annotation.QueryMapping;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Controller;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

// @Controller (not @RestController): in Spring GraphQL, the methods are "data fetchers".
// @QueryMapping links a method to a field of "type Query" in the schema, by NAME:
// the method myQuizStats answers the query field myQuizStats.
@Controller
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    // @ContextValue reads what the interceptor put in the context (from the headers).
    @QueryMapping
    public List<QuizStats> myQuizStats(@ContextValue String userId, @ContextValue String role) {
        requireTeacher(role);
        return dashboardService.myQuizStats(Long.valueOf(userId));
    }

    // @Argument = a parameter of the query (quizId, missedLimit in the schema).
    @QueryMapping
    public QuizDashboard quizDashboard(@Argument Long quizId, @Argument int missedLimit,
                                       @ContextValue String userId, @ContextValue String role) {
        requireTeacher(role);
        return dashboardService.quizDashboard(quizId, Long.valueOf(userId), missedLimit);
    }

    private void requireTeacher(String role) {
        if (!"TEACHER".equals(role)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Teacher role required");
        }
    }
}