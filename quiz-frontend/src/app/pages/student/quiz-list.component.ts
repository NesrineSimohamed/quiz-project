import { Component, computed, inject, signal } from '@angular/core';
import { catchError, forkJoin, of } from 'rxjs';
import { AuthService } from '../../core/auth.service';
import { AttemptService } from '../../core/attempt.service';
import { AttemptSummary, Difficulty, DIFFICULTY_LABEL, QuizSummary } from '../../core/models';
import { QuizService } from '../../core/quiz.service';
import { IconComponent } from '../../shared/icon.component';
import { QuizCardComponent } from '../../shared/quiz-card.component';

@Component({
  selector: 'app-quiz-list',
  imports: [QuizCardComponent, IconComponent],
  template: `
    <div class="container page">
      <div class="page-head">
        <div>
          <h1 class="page-title">Bonjour, {{ name() }}</h1>
          <p class="muted" style="margin:0">Choisissez un quiz publié par vos enseignants et entraînez-vous.</p>
        </div>
      </div>

      <div class="stats">
        <div class="card stat">
          <div class="ico"><app-icon name="book" [size]="22" /></div>
          <div><div class="num">{{ quizzes().length }}</div><div class="lbl">Quiz disponibles</div></div>
        </div>
        <div class="card stat">
          <div class="ico green"><app-icon name="check" [size]="22" /></div>
          <div><div class="num">{{ attempts().length }}</div><div class="lbl">Tentatives</div></div>
        </div>
        <div class="card stat">
          <div class="ico amber"><app-icon name="trending" [size]="22" /></div>
          <div><div class="num">{{ attempts().length ? average() + '%' : '–' }}</div><div class="lbl">Score moyen</div></div>
        </div>
      </div>

      <div class="toolbar">
        <div class="search">
          <input #q class="input" type="search" placeholder="Rechercher un quiz..."
                 (input)="query.set(q.value)" />
        </div>
        <div class="chips">
          @for (f of filters; track f.value) {
            <button type="button" class="chip" [class.active]="difficulty() === f.value"
                    (click)="difficulty.set(f.value)">{{ f.label }}</button>
          }
        </div>
      </div>

      @if (loading()) {
        <div class="grid grid-3">
          @for (i of [1, 2, 3]; track i) { <div class="skeleton" style="height:250px"></div> }
        </div>
      } @else if (error()) {
        <div class="alert alert-error">
          {{ error() }}
          <button class="btn btn-secondary btn-sm" style="margin-left:.75rem" (click)="load()">Réessayer</button>
        </div>
      } @else if (filtered().length === 0) {
        <div class="card empty">
          <div class="big"><app-icon name="folder" [size]="32" /></div>
          <h3>{{ quizzes().length === 0 ? 'Aucun quiz publié pour le moment' : 'Aucun quiz ne correspond' }}</h3>
          <p class="muted">
            {{ quizzes().length === 0 ? 'Revenez bientôt : vos enseignants publient régulièrement de nouveaux quiz.'
                                       : 'Essayez un autre mot-clé ou un autre niveau.' }}
          </p>
        </div>
      } @else {
        <div class="grid grid-3">
          @for (qz of filtered(); track qz.id) {
            <app-quiz-card [quiz]="qz" [best]="best().get(qz.id) ?? null" />
          }
        </div>
      }
    </div>
  `
})
export class QuizListComponent {
  private quizService = inject(QuizService);
  private attemptService = inject(AttemptService);
  private auth = inject(AuthService);

  loading = signal(true);
  error = signal('');
  quizzes = signal<QuizSummary[]>([]);
  attempts = signal<AttemptSummary[]>([]);
  query = signal('');
  difficulty = signal<Difficulty | 'ALL'>('ALL');

  protected filters: { value: Difficulty | 'ALL'; label: string }[] = [
    { value: 'ALL', label: 'Tous' },
    { value: 'EASY', label: DIFFICULTY_LABEL.EASY },
    { value: 'MEDIUM', label: DIFFICULTY_LABEL.MEDIUM },
    { value: 'HARD', label: DIFFICULTY_LABEL.HARD },
  ];

  protected name = computed(() => this.auth.email().split('@')[0]);

  protected filtered = computed(() => {
    const text = this.query().trim().toLowerCase();
    const level = this.difficulty();
    return this.quizzes().filter(q =>
      (level === 'ALL' || q.difficulty === level) && q.title.toLowerCase().includes(text));
  });

  // quizId -> best score in %, to display on each card.
  protected best = computed(() => {
    const map = new Map<number, number>();
    for (const a of this.attempts()) {
      const pct = a.total ? Math.round((a.score / a.total) * 100) : 0;
      map.set(a.quizId, Math.max(map.get(a.quizId) ?? 0, pct));
    }
    return map;
  });

  protected average = computed(() => {
    const list = this.attempts();
    if (!list.length) return 0;
    const sum = list.reduce((s, a) => s + (a.total ? (a.score / a.total) * 100 : 0), 0);
    return Math.round(sum / list.length);
  });

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    forkJoin({
      quizzes: this.quizService.listPublished(),
      attempts: this.attemptService.mine().pipe(catchError(() => of([] as AttemptSummary[]))),
    }).subscribe({
      next: ({ quizzes, attempts }) => {
        this.quizzes.set(quizzes);
        this.attempts.set(attempts);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Impossible de charger les quiz. Vérifiez que les services sont démarrés.');
        this.loading.set(false);
      },
    });
  }
}