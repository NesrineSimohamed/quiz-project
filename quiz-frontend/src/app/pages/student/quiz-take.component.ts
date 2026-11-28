import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AttemptService } from '../../core/attempt.service';
import { QuizDetail } from '../../core/models';
import { QuizService } from '../../core/quiz.service';
import { ToastService } from '../../core/toast.service';
import { IconComponent } from '../../shared/icon.component';

@Component({
  selector: 'app-quiz-take',
  imports: [RouterLink, IconComponent],
  template: `
    <div class="container page narrow">
      @if (loading()) {
        <div class="skeleton" style="height:90px; margin-bottom:1rem"></div>
        <div class="skeleton" style="height:380px"></div>
      } @else if (loadError()) {
        <div class="card empty">
          <div class="big"><app-icon name="lock" [size]="32" /></div>
          <h3>{{ loadError() }}</h3>
          <a routerLink="/student/quizzes" class="btn btn-primary" style="margin-top:1rem"
            >Retour aux quiz</a
          >
        </div>
      } @else if (quiz(); as qz) {
        <a routerLink="/student/quizzes" class="back-link"
          ><app-icon name="arrow-left" [size]="18" /> Tous les quiz</a
        >

        <div class="card head">
          <div class="row spread">
            <h1 class="title">{{ qz.title }}</h1>
            <span class="badge badge-primary">{{ answered() }} / {{ total() }} répondues</span>
          </div>
          <div class="progress" style="margin-top:.9rem">
            <span [style.width.%]="progress()"></span>
          </div>
        </div>

        <!-- A one-item @for: the card is re-created (and re-animated) at each question. -->
        @for (q of currentList(); track q.id) {
          <div class="card question">
            <span class="badge badge-muted">Question {{ current() + 1 }} sur {{ total() }}</span>
            <h2>{{ q.text }}</h2>

            <div class="options">
              @for (opt of q.options; track $index) {
                <button
                  type="button"
                  class="option"
                  [class.selected]="answers()[current()] === $index"
                  (click)="choose($index)"
                >
                  <span class="letter">{{ letters[$index] }}</span>
                  <span>{{ opt }}</span>
                </button>
              }
            </div>

            @if (answers()[current()] !== null) {
              <button type="button" class="btn btn-ghost btn-sm clear" (click)="clear()">
                Effacer ma réponse
              </button>
            }
          </div>
        }

        <div class="dots">
          @for (a of answers(); track $index) {
            <button
              type="button"
              class="dot"
              [class.done]="a !== null"
              [class.current]="$index === current()"
              [attr.aria-label]="'Question ' + ($index + 1)"
              (click)="go($index)"
            >
              {{ $index + 1 }}
            </button>
          }
        </div>

        @if (confirming()) {
          <div class="alert alert-info confirm">
            <strong>Il reste {{ total() - answered() }} question(s) sans réponse.</strong>
            Elles compteront comme fausses.
            <div class="row" style="margin-top:.75rem">
              <button class="btn btn-secondary btn-sm" (click)="confirming.set(false)">
                Revenir au quiz
              </button>
              <button class="btn btn-primary btn-sm" [disabled]="submitting()" (click)="submit()">
                Envoyer quand même
              </button>
            </div>
          </div>
        }

        <div class="nav row spread">
          <button
            class="btn btn-secondary"
            [disabled]="current() === 0"
            (click)="go(current() - 1)"
          >
            <app-icon name="arrow-left" [size]="18" /> Précédent
          </button>
          @if (isLast()) {
            <button class="btn btn-primary" [disabled]="submitting()" (click)="finish()">
              @if (submitting()) {
                <span class="spinner"></span> Envoi...
              } @else {
                <app-icon name="check" [size]="18" /> Terminer le quiz
              }
            </button>
          } @else {
            <button class="btn btn-primary" (click)="go(current() + 1)">Suivant</button>
          }
        </div>
      }
    </div>
  `,
  styles: [
    `
      .narrow {
        max-width: 780px;
      }
      .head {
        margin-bottom: 1.25rem;
      }
      .title {
        font-size: 1.35rem;
        font-weight: 800;
        margin: 0;
      }
      .question {
        padding: 1.75rem;
        animation: fade-up 0.3s ease both;
      }
      .question h2 {
        font-size: 1.3rem;
        margin: 0.9rem 0 1.4rem;
        font-weight: 700;
        line-height: 1.35;
      }
      .options {
        display: grid;
        gap: 0.75rem;
      }
      .option {
        display: flex;
        align-items: center;
        gap: 0.9rem;
        width: 100%;
        text-align: left;
        padding: 0.95rem 1.1rem;
        border: 1.5px solid var(--border);
        border-radius: 14px;
        background: #fff;
        font: inherit;
        color: var(--text);
        cursor: pointer;
        transition: all 0.15s;
      }
      .option:hover {
        border-color: var(--primary);
        background: #fafaff;
        transform: translateX(3px);
      }
      .option.selected {
        border-color: var(--primary);
        background: var(--primary-50);
        box-shadow: 0 0 0 3px rgba(91, 75, 255, 0.12);
      }
      .letter {
        width: 34px;
        height: 34px;
        border-radius: 10px;
        display: grid;
        place-items: center;
        font-weight: 800;
        background: var(--bg);
        color: var(--muted);
        flex: none;
      }
      .option.selected .letter {
        background: var(--primary);
        color: #fff;
      }
      .clear {
        margin-top: 1rem;
      }
      .dots {
        display: flex;
        gap: 0.45rem;
        flex-wrap: wrap;
        justify-content: center;
        margin: 1.5rem 0 1rem;
      }
      .dot {
        width: 38px;
        height: 38px;
        border-radius: 10px;
        border: 1.5px solid var(--border);
        background: #fff;
        font: inherit;
        font-weight: 700;
        cursor: pointer;
        color: var(--muted);
        transition: all 0.15s;
      }
      .dot:hover {
        border-color: var(--primary);
      }
      .dot.done {
        background: var(--primary-50);
        border-color: #cfc9ff;
        color: var(--primary);
      }
      .dot.current {
        background: var(--primary);
        border-color: var(--primary);
        color: #fff;
      }
      .confirm {
        margin-top: 1rem;
      }
      .nav {
        margin-top: 1rem;
      }
    `,
  ],
})
export class QuizTakeComponent {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private quizService = inject(QuizService);
  private attemptService = inject(AttemptService);
  private toast = inject(ToastService);

  protected letters = ['A', 'B', 'C', 'D'];
  private quizId = Number(this.route.snapshot.paramMap.get('id'));

  quiz = signal<QuizDetail | null>(null);
  loading = signal(true);
  loadError = signal('');
  answers = signal<(number | null)[]>([]); // one slot per question, null = unanswered
  current = signal(0);
  submitting = signal(false);
  confirming = signal(false);

  protected total = computed(() => this.quiz()?.questions.length ?? 0);
  protected answered = computed(() => this.answers().filter((a) => a !== null).length);
  protected progress = computed(() =>
    this.total() ? Math.round((this.answered() / this.total()) * 100) : 0,
  );
  protected isLast = computed(() => this.current() === this.total() - 1);
  protected currentList = computed(() => {
    const q = this.quiz()?.questions[this.current()];
    return q ? [q] : [];
  });

  constructor() {
    this.quizService.get(this.quizId).subscribe({
      next: (quiz) => {
        this.quiz.set(quiz);
        this.answers.set(new Array(quiz.questions.length).fill(null));
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.loadError.set(
          err.status === 404
            ? "Ce quiz n'existe pas ou n'est plus disponible."
            : 'Impossible de charger ce quiz.',
        );
        this.loading.set(false);
      },
    });
  }

  choose(optionIndex: number): void {
    this.answers.update((list) => list.map((v, i) => (i === this.current() ? optionIndex : v)));
  }

  clear(): void {
    this.answers.update((list) => list.map((v, i) => (i === this.current() ? null : v)));
  }

  go(index: number): void {
    if (index < 0 || index >= this.total()) return;
    this.current.set(index);
    this.confirming.set(false);
  }

  // Warn first if some questions are still unanswered.
  finish(): void {
    if (this.answered() < this.total()) {
      this.confirming.set(true);
    } else {
      this.submit();
    }
  }

  submit(): void {
    this.submitting.set(true);
    this.attemptService.submit(this.quizId, this.answers()).subscribe({
      next: (result) => {
        this.toast.success(`Quiz terminé : ${result.score} / ${result.total}`);
        this.router.navigate(['/student/result', result.attemptId]);
      },
      error: (err: HttpErrorResponse) => {
        this.submitting.set(false);
        this.confirming.set(false);
        this.toast.error(
          err.status === 404
            ? "Ce quiz n'est plus disponible."
            : err.status === 503
              ? 'Le service de correction est indisponible. Réessayez dans un instant.'
              : "Impossible d'envoyer vos réponses.",
        );
      },
    });
  }
}
