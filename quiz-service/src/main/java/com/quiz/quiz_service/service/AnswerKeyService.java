package com.quiz.quiz_service.service;

import com.quiz.grpc.AnswerKeyReply;
import com.quiz.grpc.QuestionKey;
import com.quiz.quiz_service.model.Question;
import com.quiz.quiz_service.model.Quiz;
import com.quiz.quiz_service.model.QuizStatus;
import com.quiz.quiz_service.repository.QuizRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

// Builds the answer key. It is separate from the gRPC class so that the database
// access happens inside a transaction (the questions list is loaded lazily).
@Service
public class AnswerKeyService {

    private final QuizRepository quizRepository;

    public AnswerKeyService(QuizRepository quizRepository) {
        this.quizRepository = quizRepository;
    }

    @Transactional(readOnly = true)
    public AnswerKeyReply build(long quizId) {
        // Only PUBLISHED quizzes can be graded: drafts are invisible to everyone but the teacher.
        var found = quizRepository.findById(quizId)
                .filter(q -> q.getStatus() == QuizStatus.PUBLISHED);
        if (found.isEmpty()) {
            return AnswerKeyReply.newBuilder().setFound(false).build();
        }

        Quiz quiz = found.get();
        // Generated classes use "builders": set the fields, then call build().
        AnswerKeyReply.Builder reply = AnswerKeyReply.newBuilder()
                .setFound(true)
                .setQuizId(quiz.getId())
                .setTitle(quiz.getTitle())
                .setOwnerId(quiz.getUserId());

        for (Question q : quiz.getQuestions()) {
            reply.addQuestions(QuestionKey.newBuilder()
                    .setQuestionId(q.getId())
                    .setText(q.getText())
                    .addAllOptions(q.getOptions())
                    .setCorrectIndex(q.getCorrectIndex())
                    // protobuf refuses null values, so we send "" if there is no explanation
                    .setExplanation(q.getExplanation() == null ? "" : q.getExplanation()));
        }
        return reply.build();
    }
}