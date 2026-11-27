import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { API_URL } from './config';

// ---- Types: they mirror dashboard.graphqls in attempt-service ----
// (GraphQL "ID" values arrive as strings)
export interface QuizStats {
  quizId: string;
  title: string;
  attempts: number;
  averageScore: number;
  averagePercent: number;
}

export interface ScoreCount {
  score: number;
  count: number;
}

export interface MissedQuestion {
  questionId: string;
  text: string;
  timesAnswered: number;
  timesMissed: number;
  missRate: number;   // percentage of wrong or blank answers
}

export interface QuizDashboard {
  quizId: string;
  title: string;
  totalQuestions: number;
  attempts: number;
  averageScore: number;
  averagePercent: number;
  scoreDistribution: ScoreCount[];
  mostMissedQuestions: MissedQuestion[];
}

// A GraphQL server answers HTTP 200 even for errors: they are in an "errors" list.
export class GraphQlError extends Error {
  constructor(message: string, public classification?: string) {
    super(message);
  }
}

interface GraphQlResponse<T> {
  data?: T | null;
  errors?: { message: string; extensions?: { classification?: string } }[];
}

// GraphQL: ONE endpoint (POST /graphql), and the client lists exactly the fields it wants.
@Injectable({ providedIn: 'root' })
export class DashboardService {
  private http = inject(HttpClient);

  quizStats(): Observable<QuizStats[]> {
    return this.run<{ myQuizStats: QuizStats[] }>(
      `query { myQuizStats { quizId title attempts averageScore averagePercent } }`
    ).pipe(map(d => d.myQuizStats));
  }

  quizDashboard(quizId: string, missedLimit: number): Observable<QuizDashboard> {
    return this.run<{ quizDashboard: QuizDashboard | null }>(
      `query Dashboard($id: ID!, $limit: Int) {
         quizDashboard(quizId: $id, missedLimit: $limit) {
           quizId title totalQuestions attempts averageScore averagePercent
           scoreDistribution { score count }
           mostMissedQuestions { questionId text timesAnswered timesMissed missRate }
         }
       }`,
      { id: quizId, limit: missedLimit }
    ).pipe(
      map(d => {
        if (!d.quizDashboard) throw new GraphQlError('Aucune donnée pour ce quiz.', 'NOT_FOUND');
        return d.quizDashboard;
      })
    );
  }

  private run<T>(query: string, variables: Record<string, unknown> = {}): Observable<T> {
    return this.http.post<GraphQlResponse<T>>(`${API_URL}/graphql`, { query, variables }).pipe(
      map(res => {
        if (res.errors?.length) {
          throw new GraphQlError(res.errors[0].message, res.errors[0].extensions?.classification);
        }
        if (!res.data) throw new GraphQlError('Réponse vide du serveur.');
        return res.data;
      })
    );
  }
}