import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { API_URL } from './config';
import { Difficulty, QuestionUpdate, QuizReview, QuizStatus, QuizSummary } from './models';
import { ToastService } from './toast.service';

export interface GenerateRequest {
  documentId: number;
  numberOfQuestions: number;   // 5 to 20
  difficulty: Difficulty;
}

// Everything the teacher does with quizzes. It also WATCHES the quizzes in the
// background: while one is being generated, it asks the server every 4 seconds,
// and shows a notification when the draft is ready (on any page of the app).
@Injectable({ providedIn: 'root' })
export class TeacherQuizService {
  private http = inject(HttpClient);
  private toast = inject(ToastService);

  readonly quizzes = signal<QuizSummary[]>([]);
  readonly loaded = signal(false);
  readonly loadError = signal(false);
  readonly generatingCount = computed(() => this.quizzes().filter(q => q.status === 'GENERATING').length);

  private timer: ReturnType<typeof setInterval> | null = null;
  // The last status we saw for each quiz: lets us detect "GENERATING became DRAFT".
  private known = new Map<number, QuizStatus>();

  // Called when a teacher is logged in (see app.component.ts).
  start(): void {
    if (this.timer) return;
    this.refresh();
    this.timer = setInterval(() => {
      if (this.generatingCount() > 0) this.refresh();   // no request when nothing is running
    }, 4000);
  }

  // Called on logout.
  stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.known.clear();
    this.quizzes.set([]);
    this.loaded.set(false);
  }

  refresh(): void {
    this.http.get<QuizSummary[]>(`${API_URL}/quizzes/mine`).subscribe({
      next: list => {
        this.notifyChanges(list);
        this.quizzes.set(list);
        this.loaded.set(true);
        this.loadError.set(false);
      },
      error: () => {
        this.loadError.set(true);
        this.loaded.set(true);
      },
    });
  }

  // 202 Accepted: the server answers immediately, the AI works in the background.
  generate(request: GenerateRequest): Observable<QuizSummary> {
    return this.http.post<QuizSummary>(`${API_URL}/quizzes/generate`, request).pipe(
      tap(quiz => {
        this.known.set(quiz.id, quiz.status);
        this.quizzes.update(list => [quiz, ...list]);
      })
    );
  }

  review(id: number): Observable<QuizReview> {
    return this.http.get<QuizReview>(`${API_URL}/quizzes/${id}/review`);
  }

  updateQuestion(quizId: number, questionId: number, body: QuestionUpdate): Observable<QuizReview> {
    return this.http.put<QuizReview>(`${API_URL}/quizzes/${quizId}/questions/${questionId}`, body);
  }

  deleteQuestion(quizId: number, questionId: number): Observable<void> {
    return this.http.delete<void>(`${API_URL}/quizzes/${quizId}/questions/${questionId}`);
  }

  publish(quizId: number): Observable<QuizSummary> {
    return this.http.post<QuizSummary>(`${API_URL}/quizzes/${quizId}/publish`, {}).pipe(
      tap(updated => this.quizzes.update(list => list.map(q => (q.id === updated.id ? updated : q))))
    );
  }

  // Compares the new list with what we knew, and notifies about finished generations.
  private notifyChanges(list: QuizSummary[]): void {
    for (const q of list) {
      const before = this.known.get(q.id);
      if (before === 'GENERATING' && q.status === 'DRAFT') {
        this.toast.success(`Brouillon prêt : « ${q.title} » peut être relu.`);
      } else if (before === 'GENERATING' && q.status === 'FAILED') {
        this.toast.error(`La génération de « ${q.title} » a échoué.`);
      }
      this.known.set(q.id, q.status);
    }
  }
}