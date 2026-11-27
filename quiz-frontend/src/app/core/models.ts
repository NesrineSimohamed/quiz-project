export type Role = 'STUDENT' | 'TEACHER';

// What the login endpoint returns, and what we keep in the browser.
export interface Session {
  token: string;
  email: string;
  role: Role;
}

export type Difficulty = 'EASY' | 'MEDIUM' | 'HARD';
export type QuizStatus = 'GENERATING' | 'DRAFT' | 'PUBLISHED' | 'FAILED';

// Labels and badge colors, reused by every screen that shows a difficulty.
export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  EASY: 'Facile',
  MEDIUM: 'Moyen',
  HARD: 'Difficile',
};
export const DIFFICULTY_BADGE: Record<Difficulty, string> = {
  EASY: 'badge-success',
  MEDIUM: 'badge-warning',
  HARD: 'badge-danger',
};

// A quiz in a list (matches QuizSummary in quiz-service).
export interface QuizSummary {
  id: number;
  title: string;
  documentId: number;
  status: QuizStatus;
  difficulty: Difficulty;
  errorMessage: string | null;
  createdAt: string;
  questionCount: number;
}

// A quiz to take: questions WITHOUT the correct answers (matches QuizResponse).
export interface QuizQuestion {
  id: number;
  text: string;
  options: string[];
}
export interface QuizDetail {
  id: number;
  title: string;
  documentId: number;
  createdAt: string;
  questions: QuizQuestion[];
}

// The graded result of an attempt (matches AttemptResultResponse in attempt-service).
export interface AnswerDetail {
  questionId: number;
  text: string;
  options: string[];
  yourAnswer: number | null; // null = left blank
  correctIndex: number;
  correct: boolean;
  explanation: string;
}
export interface AttemptResult {
  attemptId: number;
  quizId: number;
  quizTitle: string;
  score: number;
  total: number;
  details: AnswerDetail[];
}

// One line of the student's history (matches AttemptSummary).
export interface AttemptSummary {
  id: number;
  quizId: number;
  quizTitle: string;
  score: number;
  total: number;
  takenAt: string;
}
