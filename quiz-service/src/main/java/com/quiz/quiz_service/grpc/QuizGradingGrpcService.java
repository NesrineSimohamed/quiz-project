package com.quiz.quiz_service.grpc;

import com.quiz.grpc.AnswerKeyReply;
import com.quiz.grpc.AnswerKeyRequest;
import com.quiz.grpc.QuizGradingGrpc;
import com.quiz.quiz_service.service.AnswerKeyService;
import io.grpc.stub.StreamObserver;
import org.springframework.grpc.server.service.GrpcService;

// @GrpcService = "expose this class as a gRPC service" (like @RestController for REST).
// QuizGradingImplBase was GENERATED from the "service QuizGrading" in the .proto file.
@GrpcService
public class QuizGradingGrpcService extends QuizGradingGrpc.QuizGradingImplBase {

    private final AnswerKeyService answerKeyService;

    public QuizGradingGrpcService(AnswerKeyService answerKeyService) {
        this.answerKeyService = answerKeyService;
    }

    // Called remotely by attempt-service.
    // gRPC answers through a "StreamObserver": send the reply, then say "done".
    @Override
    public void getAnswerKey(AnswerKeyRequest request, StreamObserver<AnswerKeyReply> responseObserver) {
        responseObserver.onNext(answerKeyService.build(request.getQuizId()));
        responseObserver.onCompleted();
    }
}