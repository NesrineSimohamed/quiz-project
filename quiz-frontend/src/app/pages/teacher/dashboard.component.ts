import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DashboardService, GraphQlError, QuizDashboard, QuizStats } from '../../core/dashboard.service';
import { IconComponent } from '../../shared/icon.component';
import { ScoreRingComponent } from '../../shared/score-ring.component';

@Component({
  selector: 'app-teacher-dashboard',
  imports: [RouterLink, IconComponent, ScoreRingComponent],
  template: `
    <div class="container page">
      <div class="page-head">
        <div>
          <h1 class="page-title">Tableau de bord</h1>
          <p class="muted" style="margin:0">Suivez les résultats de vos étudiants, quiz par quiz.</p>
        </div>
        <button type="button" class="btn btn-secondary" (click)="load()">
          <app-icon name="refresh" [size]="18" /> Actualiser
        </button>
      </div>

      @if (loading()) {
        <div class="skeleton" style="height:96px; margin-bottom:1rem"></div>
        <div class="skeleton" style="height:340px"></div>
      } @else if (error()) {
        <div class="alert alert-error">
          {{ error() }}
          <button class="btn btn-secondary btn-sm" style="margin-left:.75rem" (click)="load()">Réessayer</button>
        </div>
      } @else if (stats().length === 0) {
        <div class="card empty">
          <div class="big"><app-icon name="bar-chart" [size]="32" /></div>
          <h3>Aucune tentative pour le moment</h3>
          <p class="muted">Les statistiques apparaissent dès qu'un étudiant passe l'un de vos quiz publiés.</p>
          <a routerLink="/teacher/quizzes" class="btn btn-primary">Voir mes quiz</a>
        </div>
      } @else {

        <!-- Global numbers -->
        <div class="stats">
          <div class="card stat">
            <div class="ico"><app-icon name="book" [size]="22" /></div>
            <div><div class="num">{{ stats().length }}</div><div class="lbl">Quiz avec résultats</div></div>
          </div>
          <div class="card stat">
            <div class="ico green"><app-icon name="check" [size]="22" /></div>
            <div><div class="num">{{ totalAttempts() }}</div><div class="lbl">Tentatives</div></div>
          </div>
          <div class="card stat">
            <div class="ico amber"><app-icon name="trending" [size]="22" /></div>
            <div><div class="num">{{ overallPercent() }}%</div><div class="lbl">Score moyen global</div></div>
          </div>
          <div class="card stat">
            <div class="ico pink"><app-icon name="alert" [size]="22" /></div>
            <div class="min0">
              <div class="num small-num">{{ hardest()?.title }}</div>
              <div class="lbl">Quiz le plus difficile ({{ hardest()?.averagePercent }}%)</div>
            </div>
          </div>
        </div>

        <!-- Quiz picker -->
        <h2 class="section">Choisissez un quiz</h2>
        <div class="picker">
          @for (s of stats(); track s.quizId) {
            <button type="button" class="pick" [class.selected]="selectedId() === s.quizId" (click)="select(s.quizId)">
              <strong>{{ s.title }}</strong>
              <span class="muted small">{{ s.attempts }} tentative{{ s.attempts > 1 ? 's' : '' }} · moyenne {{ s.averagePercent }}%</span>
              <div class="progress"><span [style.width.%]="s.averagePercent"></span></div>
            </button>
          }
        </div>

        <!-- Detail of the selected quiz -->
        @if (detailLoading()) {
          <div class="skeleton" style="height:360px"></div>
        } @else if (detailError()) {
          <div class="alert alert-info">{{ detailError() }}</div>
        } @else {
          <!-- A one-item @for re-creates the block (and the animated ring) for each quiz -->
          @for (d of detailList(); track d.quizId) {
            <div class="detail">
              <div class="card summary">
                <app-score-ring [percent]="d.averagePercent" [size]="150"
                                [caption]="d.averageScore + ' / ' + d.totalQuestions" />
                <div class="summary-text">
                  <span class="badge badge-primary">Quiz sélectionné</span>
                  <h2>{{ d.title }}</h2>
                  <div class="row">
                    <span class="badge badge-success">{{ d.attempts }} tentative{{ d.attempts > 1 ? 's' : '' }}</span>
                    <span class="badge badge-muted">{{ d.totalQuestions }} questions</span>
                    <span class="badge badge-warning">Moyenne {{ d.averageScore }} / {{ d.totalQuestions }}</span>
                  </div>
                </div>
              </div>

              <div class="card block">
                <h3>Répartition des notes</h3>
                <p class="muted small">Nombre d'étudiants pour chaque note obtenue (sur {{ d.totalQuestions }}).</p>
                <div class="chart" role="img" aria-label="Histogramme de la répartition des notes">
                  @for (s of d.scoreDistribution; track s.score) {
                    <div class="col">
                      <span class="val">{{ s.count }}</span>
                      <div class="bar-wrap">
                        <div class="bar" [style.height.%]="height(s.count)"
                             [class.ok]="s.count > 0 && s.score / d.totalQuestions >= 0.7"
                             [class.mid]="s.count > 0 && s.score / d.totalQuestions >= 0.5 && s.score / d.totalQuestions < 0.7"
                             [class.low]="s.count > 0 && s.score / d.totalQuestions < 0.5"
                             [class.zero]="s.count === 0"></div>
                      </div>
                      <span class="x">{{ s.score }}</span>
                    </div>
                  }
                </div>
                <div class="legend">
                  <span><i class="dot ok"></i> 70% et plus</span>
                  <span><i class="dot mid"></i> 50 à 69%</span>
                  <span><i class="dot low"></i> moins de 50%</span>
                </div>
              </div>

              <div class="card block">
                <div class="row spread">
                  <div>
                    <h3>Questions les plus ratées</h3>
                    <p class="muted small" style="margin:0">Une réponse fausse ou laissée vide compte comme une erreur.</p>
                  </div>
                  <div class="chips">
                    @for (n of limits; track n) {
                      <button type="button" class="chip" [class.active]="limit() === n" (click)="setLimit(n)">Top {{ n }}</button>
                    }
                  </div>
                </div>

                <div class="missed-list">
                  @for (m of d.mostMissedQuestions; track m.questionId; let i = $index) {
                    <div class="missed">
                      <span class="rank">{{ i + 1 }}</span>
                      <div class="m-body">
                        <p class="m-text">{{ m.text }}</p>
                        <div class="m-bar"><span [style.width.%]="m.missRate" [class.high]="m.missRate >= 60"></span></div>
                      </div>
                      <div class="m-stat">
                        <strong>{{ m.missRate }}%</strong>
                        <span class="muted small">{{ m.timesMissed }} / {{ m.timesAnswered }} erreurs</span>
                      </div>
                    </div>
                  }
                </div>
              </div>
            </div>
          }
        }
      }
    </div>
  `,
  styles: [`
    .section { font-size: 1.2rem; margin: 0 0 .9rem; }
    .small { font-size: .82rem; }
    .min0 { min-width: 0; }
    .small-num { font-size: 1rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

    .picker { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: .85rem; margin-bottom: 1.6rem; }
    .pick { display: flex; flex-direction: column; gap: .35rem; text-align: left; padding: 1rem 1.1rem; font: inherit;
            color: var(--text); background: #fff; border: 1.5px solid var(--border); border-radius: 14px; cursor: pointer;
            transition: all .15s; }
    .pick:hover { border-color: var(--primary); transform: translateY(-2px); }
    .pick.selected { border-color: var(--primary); background: var(--primary-50); box-shadow: 0 0 0 3px rgba(91,75,255,.12); }
    .pick strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .pick .progress { margin-top: .3rem; height: 7px; }

    .detail { display: grid; gap: 1.1rem; animation: fade-up .3s ease both; }
    .summary { display: flex; align-items: center; gap: 2rem; padding: 1.6rem 2rem; flex-wrap: wrap; }
    .summary-text { flex: 1; min-width: 240px; display: flex; flex-direction: column; gap: .7rem; align-items: flex-start; }
    .summary-text h2 { font-size: 1.6rem; font-weight: 800; margin: 0; }
    .block { padding: 1.6rem; }
    .block h3 { font-size: 1.15rem; margin-bottom: .2rem; }

    /* Histogram */
    .chart { display: flex; align-items: stretch; gap: 6px; height: 230px; margin-top: 1.2rem; }
    .col { flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: center; gap: .3rem; }
    .val { font-size: .78rem; font-weight: 700; color: var(--muted); height: 1rem; }
    .bar-wrap { flex: 1; width: 100%; display: flex; align-items: flex-end; justify-content: center; border-bottom: 2px solid var(--border); }
    .bar { width: 78%; max-width: 46px; min-height: 3px; border-radius: 8px 8px 0 0; background: var(--border);
           transition: height .6s cubic-bezier(.2,.8,.2,1); }
    .bar.ok { background: linear-gradient(180deg, #34d3b6, var(--success)); }
    .bar.mid { background: linear-gradient(180deg, #fbbf4d, var(--warning)); }
    .bar.low { background: linear-gradient(180deg, #f0777b, var(--danger)); }
    .bar.zero { background: #eceef7; }
    .x { font-size: .8rem; font-weight: 700; }
    .legend { display: flex; gap: 1.2rem; flex-wrap: wrap; margin-top: 1rem; font-size: .82rem; color: var(--muted); font-weight: 600; }
    .dot { display: inline-block; width: 10px; height: 10px; border-radius: 3px; margin-right: .35rem; }
    .dot.ok { background: var(--success); } .dot.mid { background: var(--warning); } .dot.low { background: var(--danger); }

    /* Most missed questions */
    .missed-list { display: grid; gap: .8rem; margin-top: 1.2rem; }
    .missed { display: flex; align-items: center; gap: 1rem; padding: .9rem 1rem; border: 1.5px solid var(--border); border-radius: 14px; }
    .rank { width: 32px; height: 32px; border-radius: 10px; background: var(--primary-50); color: var(--primary);
            display: grid; place-items: center; font-weight: 800; flex: none; }
    .m-body { flex: 1; min-width: 0; }
    .m-text { margin: 0 0 .5rem; font-weight: 600; line-height: 1.4; }
    .m-bar { height: 8px; background: #e9ebf6; border-radius: 999px; overflow: hidden; }
    .m-bar span { display: block; height: 100%; border-radius: 999px; background: var(--warning); transition: width .6s ease; }
    .m-bar span.high { background: var(--danger); }
    .m-stat { display: flex; flex-direction: column; align-items: flex-end; flex: none; }
    .m-stat strong { font-size: 1.2rem; }
    @media (max-width: 600px) { .missed { flex-wrap: wrap; } .m-stat { align-items: flex-start; } }
  `]
})
export class TeacherDashboardComponent {
  private dashboard = inject(DashboardService);

  protected limits = [3, 5, 10];

  loading = signal(true);
  error = signal('');
  stats = signal<QuizStats[]>([]);

  selectedId = signal<string | null>(null);
  limit = signal(5);
  detail = signal<QuizDashboard | null>(null);
  detailLoading = signal(false);
  detailError = signal('');

  // Used to ignore the answer of an older request if the teacher clicks fast.
  private requestCounter = 0;

  protected detailList = computed(() => {
    const d = this.detail();
    return d ? [d] : [];
  });

  protected totalAttempts = computed(() => this.stats().reduce((sum, s) => sum + s.attempts, 0));

  // Average of all quizzes, weighted by the number of attempts of each one.
  protected overallPercent = computed(() => {
    const total = this.totalAttempts();
    if (!total) return 0;
    const weighted = this.stats().reduce((sum, s) => sum + s.averagePercent * s.attempts, 0);
    return Math.round((weighted / total) * 10) / 10;
  });

  protected hardest = computed(() => {
    const list = this.stats();
    return list.length ? list.reduce((a, b) => (b.averagePercent < a.averagePercent ? b : a)) : null;
  });

  private maxCount = computed(() => Math.max(0, ...(this.detail()?.scoreDistribution.map(s => s.count) ?? [0])));

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.dashboard.quizStats().subscribe({
      next: list => {
        this.stats.set(list);
        this.loading.set(false);
        if (list.length > 0) {
          // Keep the current choice if it still exists, otherwise take the first quiz.
          const keep = list.some(s => s.quizId === this.selectedId());
          this.select(keep ? this.selectedId()! : list[0].quizId);
        }
      },
      error: err => {
        this.error.set(this.message(err));
        this.loading.set(false);
      },
    });
  }

  select(quizId: string): void {
    this.selectedId.set(quizId);
    this.loadDetail();
  }

  setLimit(n: number): void {
    this.limit.set(n);
    if (this.selectedId()) this.loadDetail();
  }

  private loadDetail(): void {
    const id = this.selectedId();
    if (!id) return;
    const ticket = ++this.requestCounter;
    this.detailLoading.set(true);
    this.detailError.set('');

    this.dashboard.quizDashboard(id, this.limit()).subscribe({
      next: d => {
        if (ticket !== this.requestCounter) return;   // an older answer: ignore it
        this.detail.set(d);
        this.detailLoading.set(false);
      },
      error: err => {
        if (ticket !== this.requestCounter) return;
        this.detail.set(null);
        this.detailError.set(
          err instanceof GraphQlError && err.classification === 'NOT_FOUND'
            ? "Ce quiz n'a pas encore de tentative."
            : this.message(err));
        this.detailLoading.set(false);
      },
    });
  }

  // Height of a bar in %, relative to the tallest bar.
  protected height(count: number): number {
    const max = this.maxCount();
    if (!max || count === 0) return 0;
    return Math.max(6, (count / max) * 100);
  }

  private message(err: unknown): string {
    if (err instanceof GraphQlError) {
      return err.classification === 'FORBIDDEN'
        ? 'Seuls les enseignants peuvent consulter ce tableau de bord.'
        : err.message;
    }
    return 'Impossible de charger les statistiques. Vérifiez que attempt-service et la passerelle sont démarrés.';
  }
}