import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_URL } from './config';
import { QuizDetail, QuizSummary } from './models';

// Everything the frontend asks of quiz-service (through the gateway).
@Injectable({ providedIn: 'root' })
export class QuizService {
  private http = inject(HttpClient);

  // Only PUBLISHED quizzes: the backend never returns drafts to students.
  listPublished(): Observable<QuizSummary[]> {
    return this.http.get<QuizSummary[]>(`${API_URL}/quizzes`);
  }

  get(id: number): Observable<QuizDetail> {
    return this.http.get<QuizDetail>(`${API_URL}/quizzes/${id}`);
  }
}