import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AttemptService } from '../../core/attempt.service';
import { AttemptSummary } from '../../core/models';
import { IconComponent } from '../../shared/icon.component';
import { ScoreRingComponent } from '../../shared/score-ring.component';

@Component({
  selector: 'app-history',
  imports: [RouterLink, DatePipe, ScoreRingComponent, IconComponent],
  template: `
    <div class="container page narrow">
      <div class="page-head">
        <div>
          <h1 class="page-title">Mes résultats</h1>
          <p class="muted" style="margin:0">Retrouvez toutes vos tentatives et suivez votre progression.</p>
        </div>
      </div>

      @if (loading()) {
        @for (i of [1, 2, 3]; track i) { <div class="skeleton" style="height:84px; margin-bottom:.9rem"></div> }
      } @else if (error()) {
        <div class="alert alert-error">{{ error() }}</div>
      } @else if (attempts().length === 0) {
        <div class="card empty">
          <div class="big"><app-icon name="file" [size]="32" /></div>
          <h3>Aucune tentative pour le moment</h3>
          <p class="muted">Passez votre premier quiz pour voir vos résultats ici.</p>
          <a routerLink="/student/quizzes" class="btn btn-primary">Voir les quiz</a>
        </div>
      } @else {
        <div class="stats">
          <div class="card stat">
            <div class="ico green"><app-icon name="check" [size]="22" /></div>
            <div><div class="num">{{ attempts().length }}</div><div class="lbl">Tentatives</div></div>
          </div>
          <div class="card stat">
            <div class="ico amber"><app-icon name="trending" [size]="22" /></div>
            <div><div class="num">{{ average() }}%</div><div class="lbl">Score moyen</div></div>
          </div>
          <div class="card stat">
            <div class="ico pink"><app-icon name="award" [size]="22" /></div>
            <div><div class="num">{{ bestScore() }}%</div><div class="lbl">Meilleur score</div></div>
          </div>
        </div>

        @for (a of attempts(); track a.id) {
          <div class="card row-item">
            <app-score-ring [percent]="pct(a)" [size]="64" />
            <div class="info">
              <strong>{{ a.quizTitle }}</strong>
              <span class="muted small">{{ a.takenAt | date: "d MMM y 'à' HH:mm" }}</span>
            </div>
            <span class="badge" [class]="'badge ' + badge(a)">{{ a.score }} / {{ a.total }}</span>
            <a [routerLink]="['/student/quizzes', a.quizId]" class="btn btn-secondary btn-sm">Refaire</a>
          </div>
        }
      }
    </div>
  `,
  styles: [`
    .narrow { max-width: 860px; }
    .row-item { display: flex; align-items: center; gap: 1.1rem; padding: 1rem 1.25rem; margin-bottom: .85rem;
                transition: transform .15s, box-shadow .15s; }
    .row-item:hover { transform: translateY(-2px); box-shadow: var(--shadow); }
    .info { flex: 1; display: flex; flex-direction: column; min-width: 0; }
    .info strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .small { font-size: .82rem; }
    @media (max-width: 560px) { .row-item { flex-wrap: wrap; } }
  `]
})
export class HistoryComponent {
  private attemptService = inject(AttemptService);

  loading = signal(true);
  error = signal('');
  attempts = signal<AttemptSummary[]>([]);

  protected average = computed(() => {
    const list = this.attempts();
    return list.length ? Math.round(list.reduce((s, a) => s + this.pct(a), 0) / list.length) : 0;
  });
  protected bestScore = computed(() => Math.max(0, ...this.attempts().map(a => this.pct(a))));

  constructor() {
    this.attemptService.mine().subscribe({
      next: list => { this.attempts.set(list); this.loading.set(false); },
      error: () => { this.error.set("Impossible de charger l'historique."); this.loading.set(false); },
    });
  }

  protected pct(a: AttemptSummary): number {
    return a.total ? Math.round((a.score / a.total) * 100) : 0;
  }

  protected badge(a: AttemptSummary): string {
    const p = this.pct(a);
    return p >= 70 ? 'badge-success' : p >= 50 ? 'badge-warning' : 'badge-danger';
  }
}