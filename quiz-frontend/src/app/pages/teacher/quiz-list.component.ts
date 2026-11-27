import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  DIFFICULTY_BADGE,
  DIFFICULTY_LABEL,
  QuizStatus,
  STATUS_BADGE,
  STATUS_LABEL,
} from '../../core/models';
import { TeacherQuizService } from '../../core/teacher-quiz.service';
import { IconComponent, IconName } from '../../shared/icon.component';

@Component({
  selector: 'app-teacher-quizzes',
  imports: [RouterLink, DatePipe, IconComponent],
  template: `
    <div class="container page">
      <div class="page-head">
        <div>
          <h1 class="page-title">Mes quiz</h1>
          <p class="muted" style="margin:0">
            L'IA propose, vous décidez : relisez chaque brouillon avant de le publier.
          </p>
        </div>
        <a routerLink="/teacher/new" class="btn btn-primary"
          ><app-icon name="plus" [size]="18" /> Nouveau quiz</a
        >
      </div>

      <div class="stats">
        <div class="card stat">
          <div class="ico"><app-icon name="book" [size]="22" /></div>
          <div>
            <div class="num">{{ svc.quizzes().length }}</div>
            <div class="lbl">Quiz au total</div>
          </div>
        </div>
        <div class="card stat">
          <div class="ico amber"><app-icon name="edit" [size]="22" /></div>
          <div>
            <div class="num">{{ count('DRAFT') }}</div>
            <div class="lbl">À relire</div>
          </div>
        </div>
        <div class="card stat">
          <div class="ico green"><app-icon name="check" [size]="22" /></div>
          <div>
            <div class="num">{{ count('PUBLISHED') }}</div>
            <div class="lbl">Publiés</div>
          </div>
        </div>
        <div class="card stat">
          <div class="ico pink"><app-icon name="sparkles" [size]="22" /></div>
          <div>
            <div class="num">{{ count('GENERATING') }}</div>
            <div class="lbl">En génération</div>
          </div>
        </div>
      </div>

      <div class="toolbar">
        <div class="chips">
          @for (f of filters; track f.value) {
            <button
              type="button"
              class="chip"
              [class.active]="filter() === f.value"
              (click)="filter.set(f.value)"
            >
              {{ f.label
              }}<span class="count">{{
                f.value === 'ALL' ? svc.quizzes().length : count(f.value)
              }}</span>
            </button>
          }
        </div>
      </div>

      @if (!svc.loaded()) {
        @for (i of [1, 2, 3]; track i) {
          <div class="skeleton" style="height:96px; margin-bottom:.9rem"></div>
        }
      } @else if (svc.loadError() && svc.quizzes().length === 0) {
        <div class="alert alert-error">
          Impossible de charger vos quiz. Vérifiez que les services sont démarrés.
          <button
            class="btn btn-secondary btn-sm"
            style="margin-left:.75rem"
            (click)="svc.refresh()"
          >
            Réessayer
          </button>
        </div>
      } @else if (filtered().length === 0) {
        <div class="card empty">
          <div class="big"><app-icon name="sparkles" [size]="32" /></div>
          <h3>
            {{
              svc.quizzes().length === 0
                ? 'Créez votre premier quiz'
                : 'Aucun quiz dans cette catégorie'
            }}
          </h3>
          <p class="muted">
            {{
              svc.quizzes().length === 0
                ? "Déposez un cours : l'IA prépare un brouillon, vous le relisez puis vous le publiez."
                : 'Changez de filtre pour voir les autres quiz.'
            }}
          </p>
          @if (svc.quizzes().length === 0) {
            <a routerLink="/teacher/new" class="btn btn-primary">Nouveau quiz</a>
          }
        </div>
      } @else {
        @for (q of filtered(); track q.id) {
          <div class="card row-item">
            <div [class]="'status-ico ' + iconClass(q.status)">
              <app-icon [name]="iconFor(q.status)" [size]="22" />
            </div>

            <div class="info">
              <div class="title-row">
                <strong>{{ q.title }}</strong>
                <span [class]="'badge ' + STATUS_BADGE[q.status]">{{
                  STATUS_LABEL[q.status]
                }}</span>
              </div>
              <div class="meta">
                <span [class]="'badge ' + DIFFICULTY_BADGE[q.difficulty]">{{
                  DIFFICULTY_LABEL[q.difficulty]
                }}</span>
                @if (q.questionCount > 0) {
                  <span class="muted small">{{ q.questionCount }} questions</span>
                }
                <span class="muted small">Créé le {{ q.createdAt | date: 'd MMM y' }}</span>
              </div>

              @if (q.status === 'GENERATING') {
                <div class="indeterminate" style="margin-top:.7rem"><span></span></div>
                <span class="muted small"
                  >L'IA prépare votre brouillon. Vous serez averti dès qu'il est prêt.</span
                >
              }
              @if (q.status === 'FAILED' && q.errorMessage) {
                <span class="fail small">{{ q.errorMessage }}</span>
              }
            </div>

            <div class="actions">
              @switch (q.status) {
                @case ('DRAFT') {
                  <a [routerLink]="['/teacher/quizzes', q.id]" class="btn btn-primary btn-sm">
                    <app-icon name="edit" [size]="16" /> Relire et publier
                  </a>
                }
                @case ('PUBLISHED') {
                  <a [routerLink]="['/teacher/quizzes', q.id]" class="btn btn-secondary btn-sm">
                    <app-icon name="eye" [size]="16" /> Consulter
                  </a>
                }
                @case ('FAILED') {
                  <a
                    routerLink="/teacher/new"
                    [queryParams]="{ documentId: q.documentId }"
                    class="btn btn-secondary btn-sm"
                  >
                    <app-icon name="refresh" [size]="16" /> Générer à nouveau
                  </a>
                }
              }
            </div>
          </div>
        }
      }
    </div>
  `,
  styles: [
    `
      .row-item {
        display: flex;
        align-items: center;
        gap: 1.1rem;
        padding: 1.1rem 1.25rem;
        margin-bottom: 0.85rem;
        transition:
          transform 0.15s,
          box-shadow 0.15s;
      }
      .row-item:hover {
        transform: translateY(-2px);
        box-shadow: var(--shadow);
      }
      .status-ico {
        width: 46px;
        height: 46px;
        border-radius: 13px;
        display: grid;
        place-items: center;
        flex: none;
      }
      .status-ico.gen {
        background: var(--primary-50);
        color: var(--primary);
      }
      .status-ico.draft {
        background: #fff4de;
        color: #c27803;
      }
      .status-ico.pub {
        background: #e6f8f3;
        color: var(--success);
      }
      .status-ico.fail {
        background: #fdecee;
        color: var(--danger);
      }
      .info {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 0.35rem;
      }
      .title-row {
        display: flex;
        align-items: center;
        gap: 0.6rem;
        flex-wrap: wrap;
      }
      .title-row strong {
        font-size: 1.02rem;
      }
      .meta {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        flex-wrap: wrap;
      }
      .small {
        font-size: 0.82rem;
      }
      .fail {
        color: var(--danger);
      }
      .actions {
        flex: none;
      }
      @media (max-width: 700px) {
        .row-item {
          flex-wrap: wrap;
        }
        .actions {
          width: 100%;
        }
      }
    `,
  ],
})
export class TeacherQuizListComponent {
  protected svc = inject(TeacherQuizService);
  protected STATUS_LABEL = STATUS_LABEL;
  protected STATUS_BADGE = STATUS_BADGE;
  protected DIFFICULTY_LABEL = DIFFICULTY_LABEL;
  protected DIFFICULTY_BADGE = DIFFICULTY_BADGE;

  filter = signal<QuizStatus | 'ALL'>('ALL');

  protected filters: { value: QuizStatus | 'ALL'; label: string }[] = [
    { value: 'ALL', label: 'Tous' },
    { value: 'DRAFT', label: 'À relire' },
    { value: 'PUBLISHED', label: 'Publiés' },
    { value: 'GENERATING', label: 'En cours' },
    { value: 'FAILED', label: 'Échecs' },
  ];

  protected filtered = computed(() => {
    const f = this.filter();
    return this.svc.quizzes().filter((q) => f === 'ALL' || q.status === f);
  });

  constructor() {
    this.svc.refresh(); // always show fresh data when the page opens
  }

  protected count(status: QuizStatus | 'ALL'): number {
    return this.svc.quizzes().filter((q) => status === 'ALL' || q.status === status).length;
  }

  protected iconFor(s: QuizStatus): IconName {
    return s === 'GENERATING'
      ? 'sparkles'
      : s === 'DRAFT'
        ? 'edit'
        : s === 'PUBLISHED'
          ? 'check'
          : 'alert';
  }

  protected iconClass(s: QuizStatus): string {
    return s === 'GENERATING'
      ? 'gen'
      : s === 'DRAFT'
        ? 'draft'
        : s === 'PUBLISHED'
          ? 'pub'
          : 'fail';
  }
}
