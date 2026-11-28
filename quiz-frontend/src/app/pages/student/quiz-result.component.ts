import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AttemptService } from '../../core/attempt.service';
import { AnswerDetail, AttemptResult } from '../../core/models';
import { IconComponent } from '../../shared/icon.component';
import { ScoreRingComponent } from '../../shared/score-ring.component';

// State of the AI explanation of ONE question.
interface Explanation {
  status: 'loading' | 'streaming' | 'done' | 'error';
  text: string;
  error?: string;
}

@Component({
  selector: 'app-quiz-result',
  imports: [RouterLink, ScoreRingComponent, IconComponent],
  template: `
    <div class="container page narrow">
      @if (result(); as r) {
        <div class="card hero">
          <app-score-ring
            [percent]="percent()"
            [size]="170"
            [caption]="r.score + ' / ' + r.total"
          />
          <div class="hero-text">
            <span class="badge badge-primary">{{ r.quizTitle }}</span>
            <h1>{{ message().title }}</h1>
            <p class="muted">{{ message().text }}</p>
            <div class="row">
              <span class="badge badge-success">{{ r.score }} correcte(s)</span>
              <span class="badge badge-danger">{{ wrong() }} fausse(s)</span>
              @if (blank() > 0) {
                <span class="badge badge-muted">{{ blank() }} sans réponse</span>
              }
            </div>
            <div class="row" style="margin-top:1.25rem">
              <a [routerLink]="['/student/quizzes', r.quizId]" class="btn btn-primary"
                >Refaire ce quiz</a
              >
              <a routerLink="/student/quizzes" class="btn btn-secondary">Tous les quiz</a>
            </div>
          </div>
        </div>

        <h2 class="section">Détail de vos réponses</h2>

        @for (d of r.details; track d.questionId; let i = $index) {
          <div class="card item">
            <div class="row spread">
              <span class="badge badge-muted">Question {{ i + 1 }}</span>
              @if (d.correct) {
                <span class="badge badge-success"
                  ><app-icon name="check" [size]="14" /> Correct</span
                >
              } @else if (d.yourAnswer === null) {
                <span class="badge badge-muted">Sans réponse</span>
              } @else {
                <span class="badge badge-danger"><app-icon name="x" [size]="14" /> Incorrect</span>
              }
            </div>
            <h3>{{ d.text }}</h3>

            <div class="opts">
              @for (opt of d.options; track $index) {
                <div
                  class="opt"
                  [class.correct]="$index === d.correctIndex"
                  [class.wrong]="$index === d.yourAnswer && !d.correct"
                >
                  <span class="letter">{{ letters[$index] }}</span>
                  <span>{{ opt }}</span>
                  @if ($index === d.correctIndex) {
                    <span class="mark ok"><app-icon name="check" [size]="14" /> Bonne réponse</span>
                  } @else if ($index === d.yourAnswer) {
                    <span class="mark ko"><app-icon name="x" [size]="14" /> Votre réponse</span>
                  }
                </div>
              }
            </div>

            @if (d.explanation) {
              <div class="note">
                <app-icon name="lightbulb" [size]="17" />
                <span><strong>À retenir : </strong>{{ d.explanation }}</span>
              </div>
            }

            <!-- The AI explanation exists only for missed questions -->
            @if (!d.correct) {
              @let e = expl()[d.questionId];
              @if (!e) {
                <button class="btn btn-secondary btn-sm ask" (click)="ask(d)">
                  <app-icon name="sparkles" [size]="16" /> Expliquer avec l'IA
                </button>
              } @else {
                <div class="ai">
                  <div class="ai-head">
                    <app-icon name="sparkles" [size]="16" /> Explication de l'IA
                  </div>
                  @if (e.status === 'loading') {
                    <div class="dots-loading"><span></span><span></span><span></span></div>
                  }
                  @if (e.text) {
                    <p class="ai-text">
                      {{ e.text }}
                      @if (e.status === 'streaming') {
                        <span class="cursor"></span>
                      }
                    </p>
                  }
                  @if (e.status === 'error') {
                    <div class="alert alert-error" style="margin:.75rem 0 0">
                      {{ e.error }}
                      <button
                        class="btn btn-secondary btn-sm"
                        style="margin-left:.6rem"
                        (click)="ask(d)"
                      >
                        Réessayer
                      </button>
                    </div>
                  }
                </div>
              }
            }
          </div>
        }
      } @else {
        <div class="card empty">
          <div class="big"><app-icon name="search" [size]="32" /></div>
          <h3>Résultat introuvable</h3>
          <p class="muted">
            Ce résultat n'est plus disponible dans cette session. Retrouvez vos scores dans
            l'historique.
          </p>
          <a routerLink="/student/history" class="btn btn-primary">Voir mes résultats</a>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .narrow {
        max-width: 860px;
      }
      .hero {
        display: flex;
        align-items: center;
        gap: 2rem;
        padding: 2rem;
        margin-bottom: 2rem;
        flex-wrap: wrap;
      }
      .hero-text {
        flex: 1;
        min-width: 260px;
      }
      .hero h1 {
        font-size: 1.9rem;
        font-weight: 800;
        margin: 0.7rem 0 0.3rem;
      }
      .section {
        font-size: 1.3rem;
        margin: 0 0 1rem;
      }
      .item {
        margin-bottom: 1.1rem;
        padding: 1.5rem;
      }
      .item h3 {
        font-size: 1.12rem;
        margin: 0.8rem 0 1rem;
        font-weight: 700;
      }
      .opts {
        display: grid;
        gap: 0.55rem;
      }
      .opt {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        padding: 0.7rem 0.9rem;
        border: 1.5px solid var(--border);
        border-radius: 12px;
        font-size: 0.95rem;
      }
      .opt.correct {
        border-color: var(--success);
        background: #e6f8f3;
      }
      .opt.wrong {
        border-color: var(--danger);
        background: #fdecee;
      }
      .letter {
        width: 28px;
        height: 28px;
        border-radius: 8px;
        background: var(--bg);
        display: grid;
        place-items: center;
        font-weight: 800;
        font-size: 0.8rem;
        color: var(--muted);
        flex: none;
      }
      .mark {
        margin-left: auto;
        display: inline-flex;
        align-items: center;
        gap: 0.3rem;
        font-size: 0.8rem;
        font-weight: 700;
        white-space: nowrap;
      }
      .mark.ok {
        color: #0b7a66;
      }
      .mark.ko {
        color: #b3262c;
      }
      .note {
        margin-top: 1rem;
        display: flex;
        gap: 0.6rem;
        align-items: flex-start;
        padding: 0.8rem 1rem;
        background: #fffaf0;
        border: 1px solid #f7e2b5;
        border-radius: 12px;
        font-size: 0.92rem;
        color: #7a5a14;
      }
      .note app-icon {
        margin-top: 0.1rem;
        flex: none;
      }
      .ask {
        margin-top: 1rem;
      }
      .ai {
        margin-top: 1rem;
        border-radius: 14px;
        padding: 1rem 1.15rem;
        background: linear-gradient(135deg, #f6f4ff, #fdf4ff);
        border: 1px solid #e6dcff;
      }
      .ai-head {
        font-weight: 700;
        color: var(--primary);
        margin-bottom: 0.5rem;
        display: flex;
        align-items: center;
        gap: 0.4rem;
      }
      .ai-text {
        white-space: pre-wrap;
        margin: 0;
        line-height: 1.65;
      }
      .cursor {
        display: inline-block;
        width: 8px;
        height: 1.05em;
        background: var(--primary);
        margin-left: 2px;
        vertical-align: text-bottom;
        animation: blink 1s steps(2) infinite;
      }
      .dots-loading {
        display: flex;
        gap: 6px;
        padding: 0.35rem 0;
      }
      .dots-loading span {
        width: 9px;
        height: 9px;
        border-radius: 50%;
        background: var(--primary);
        opacity: 0.35;
        animation: bounce 1.1s ease-in-out infinite;
      }
      .dots-loading span:nth-child(2) {
        animation-delay: 0.15s;
      }
      .dots-loading span:nth-child(3) {
        animation-delay: 0.3s;
      }
      @keyframes blink {
        50% {
          opacity: 0;
        }
      }
      @keyframes bounce {
        0%,
        80%,
        100% {
          transform: translateY(0);
          opacity: 0.35;
        }
        40% {
          transform: translateY(-6px);
          opacity: 1;
        }
      }
    `,
  ],
})
export class QuizResultComponent {
  private route = inject(ActivatedRoute);
  private attempts = inject(AttemptService);

  protected letters = ['A', 'B', 'C', 'D'];
  result = signal<AttemptResult | null>(
    this.attempts.storedResult(Number(this.route.snapshot.paramMap.get('attemptId'))),
  );
  // questionId -> state of its AI explanation
  expl = signal<Record<number, Explanation>>({});

  protected percent = computed(() => {
    const r = this.result();
    return r && r.total ? Math.round((r.score / r.total) * 100) : 0;
  });
  protected blank = computed(
    () => this.result()?.details.filter((d) => d.yourAnswer === null).length ?? 0,
  );
  protected wrong = computed(
    () => (this.result()?.total ?? 0) - (this.result()?.score ?? 0) - this.blank(),
  );

  protected message = computed(() => {
    const p = this.percent();
    if (p === 100)
      return { title: 'Parfait !', text: 'Aucune erreur : bravo, vous maîtrisez ce sujet.' };
    if (p >= 80)
      return {
        title: 'Excellent travail !',
        text: 'Presque sans faute. Relisez les quelques erreurs ci-dessous.',
      };
    if (p >= 50)
      return {
        title: 'Bien joué !',
        text: "Les bases sont là. Demandez une explication à l'IA sur les questions ratées.",
      };
    return {
      title: 'Continuez à vous entraîner',
      text: "Pas de panique : chaque erreur est une occasion d'apprendre. L'IA peut vous expliquer.",
    };
  });

  // Asks the AI to explain a missed question. The text arrives piece by piece.
  async ask(d: AnswerDetail): Promise<void> {
    const result = this.result();
    if (!result) return;

    this.setExpl(d.questionId, { status: 'loading', text: '' });
    try {
      await this.attempts.streamExplanation(result.attemptId, d.questionId, (piece) => {
        const current = this.expl()[d.questionId];
        this.setExpl(d.questionId, { status: 'streaming', text: (current?.text ?? '') + piece });
      });
      const final = this.expl()[d.questionId];
      this.setExpl(
        d.questionId,
        final?.text
          ? { status: 'done', text: final.text }
          : { status: 'error', text: '', error: "L'IA n'a renvoyé aucune explication." },
      );
    } catch (err) {
      const text = this.expl()[d.questionId]?.text ?? '';
      this.setExpl(d.questionId, {
        status: 'error',
        text,
        error:
          err instanceof Error && err.message !== 'Failed to fetch'
            ? err.message
            : 'Impossible de joindre le serveur. Réessayez.',
      });
    }
  }

  private setExpl(questionId: number, value: Explanation): void {
    this.expl.update((map) => ({ ...map, [questionId]: value }));
  }
}
