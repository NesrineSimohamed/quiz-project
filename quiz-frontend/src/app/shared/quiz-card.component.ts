import { DatePipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DIFFICULTY_BADGE, DIFFICULTY_LABEL, QuizSummary } from '../core/models';

// Each card gets one of these banners, chosen from the quiz id (stable colors).
const BANNERS = [
  'linear-gradient(135deg,#5b4bff,#8b5cf6)',
  'linear-gradient(135deg,#0ea5e9,#6366f1)',
  'linear-gradient(135deg,#14c9a1,#0ea5e9)',
  'linear-gradient(135deg,#f472b6,#8b5cf6)',
  'linear-gradient(135deg,#f59e0b,#ef4444)',
];

// Reusable component #5: one quiz presented as a card.
// Usage: <app-quiz-card [quiz]="q" [best]="82" />
@Component({
  selector: 'app-quiz-card',
  imports: [RouterLink, DatePipe],
  template: `
    <article class="card card-hover">
      <div class="banner" [style.background]="banner()">
        <span class="chip-light">{{ quiz().questionCount }} questions</span>
        <span class="badge" [class]="'badge ' + badgeClass()">{{ difficulty() }}</span>
        <svg width="120" height="120" viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="70" cy="70" r="46" fill="#fff" />
          <circle cx="104" cy="30" r="20" fill="#fff" />
        </svg>
      </div>

      <div class="body">
        <h3>{{ quiz().title }}</h3>
        <span class="muted small">Publié le {{ quiz().createdAt | date: 'd MMM y' }}</span>

        <div class="footer">
          @if (best() !== null) {
            <span class="badge" [class]="bestClass()">Meilleur score : {{ best() }}%</span>
          } @else {
            <span class="badge badge-muted">Pas encore tenté</span>
          }
          <a class="btn btn-primary btn-sm" [routerLink]="['/student/quizzes', quiz().id]">
            {{ best() !== null ? 'Refaire' : 'Commencer' }}
          </a>
        </div>
      </div>
    </article>
  `,
  styles: [`
    :host { display: block; }
    .card { padding: 0; overflow: hidden; display: flex; flex-direction: column; height: 100%; }
    .banner { position: relative; height: 92px; padding: 1rem 1.2rem; display: flex; justify-content: space-between;
              align-items: flex-start; color: #fff; overflow: hidden; }
    .banner svg { position: absolute; right: -14px; bottom: -22px; opacity: .2; }
    .chip-light { background: rgba(255,255,255,.22); padding: .25rem .75rem; border-radius: 999px; font-size: .78rem;
                  font-weight: 700; position: relative; }
    .banner .badge { position: relative; background: #fff; color: var(--text); }
    .body { padding: 1.1rem 1.25rem 1.25rem; display: flex; flex-direction: column; gap: .5rem; flex: 1; }
    h3 { font-size: 1.08rem; margin: 0; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;
         overflow: hidden; min-height: 2.6em; }
    .small { font-size: .82rem; }
    .footer { margin-top: auto; padding-top: .9rem; display: flex; align-items: center; justify-content: space-between; gap: .5rem; }
  `]
})
export class QuizCardComponent {
  quiz = input.required<QuizSummary>();
  best = input<number | null>(null);   // best score of the student on this quiz, in %

  protected banner = computed(() => BANNERS[this.quiz().id % BANNERS.length]);
  protected difficulty = computed(() => DIFFICULTY_LABEL[this.quiz().difficulty]);
  protected badgeClass = computed(() => DIFFICULTY_BADGE[this.quiz().difficulty]);
  protected bestClass = computed(() => {
    const b = this.best() ?? 0;
    return b >= 70 ? 'badge-success' : b >= 50 ? 'badge-warning' : 'badge-danger';
  });
}