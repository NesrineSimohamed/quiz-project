import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  DIFFICULTY_BADGE, DIFFICULTY_LABEL, QuestionUpdate, QuizReview, ReviewQuestion, STATUS_BADGE, STATUS_LABEL,
} from '../../core/models';
import { TeacherQuizService } from '../../core/teacher-quiz.service';
import { ToastService } from '../../core/toast.service';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog.component';
import { IconComponent } from '../../shared/icon.component';

@Component({
  selector: 'app-quiz-review',
  imports: [RouterLink, DatePipe, IconComponent, ConfirmDialogComponent],
  template: `
    <div class="container page narrow">
      <a routerLink="/teacher/quizzes" class="back-link"><app-icon name="arrow-left" [size]="18" /> Mes quiz</a>

      @if (loading()) {
        <div class="skeleton" style="height:120px; margin-bottom:1rem"></div>
        <div class="skeleton" style="height:260px"></div>
      } @else if (loadError()) {
        <div class="card empty">
          <div class="big"><app-icon name="lock" [size]="32" /></div>
          <h3>{{ loadError() }}</h3>
          <a routerLink="/teacher/quizzes" class="btn btn-primary" style="margin-top:1rem">Retour à mes quiz</a>
        </div>
      } @else if (quiz(); as qz) {

        <div class="card head">
          <div class="head-main">
            <div class="row">
              <span [class]="'badge ' + STATUS_BADGE[qz.status]">{{ STATUS_LABEL[qz.status] }}</span>
              <span [class]="'badge ' + DIFFICULTY_BADGE[qz.difficulty]">{{ DIFFICULTY_LABEL[qz.difficulty] }}</span>
            </div>
            <h1>{{ qz.title }}</h1>
            <span class="muted small">{{ qz.questions.length }} questions · créé le {{ qz.createdAt | date: 'd MMM y' }}</span>
          </div>
          @if (qz.status === 'DRAFT') {
            <button type="button" class="btn btn-primary" [disabled]="qz.questions.length === 0"
                    (click)="confirmPublish.set(true)">
              <app-icon name="send" [size]="18" /> Publier le quiz
            </button>
          }
        </div>

        @switch (qz.status) {
          @case ('DRAFT') {
            <div class="alert alert-info">
              <strong>Brouillon généré par l'IA.</strong> Relisez chaque question, corrigez ou supprimez ce qui doit l'être.
              Rien n'est visible par les étudiants avant votre publication.
            </div>
            @if (qz.questions.length === 0) {
              <div class="alert alert-error">
                Ce quiz n'a plus de question, il ne peut pas être publié.
                <a routerLink="/teacher/new" [queryParams]="{ documentId: qz.documentId }">Générer un nouveau quiz</a>
              </div>
            }
          }
          @case ('PUBLISHED') {
            <div class="alert alert-success">
              <strong>Quiz publié.</strong> Il est visible par les étudiants et ne peut plus être modifié.
            </div>
          }
          @case ('GENERATING') {
            <div class="alert alert-info">
              <strong>L'IA prépare ce brouillon.</strong> Cette page se mettra à jour toute seule.
              <div class="indeterminate" style="margin-top:.8rem"><span></span></div>
            </div>
          }
          @case ('FAILED') {
            <div class="alert alert-error">
              La génération a échoué.
              <a routerLink="/teacher/new" [queryParams]="{ documentId: qz.documentId }">Générer à nouveau</a>
            </div>
          }
        }

        @for (q of qz.questions; track q.id; let i = $index) {
          @if (editingId() !== q.id) {
            <div class="card q">
              <div class="row spread">
                <span class="badge badge-muted">Question {{ i + 1 }}</span>
                @if (editable()) {
                  <div class="row">
                    <button type="button" class="btn btn-secondary btn-sm" (click)="startEdit(q)">
                      <app-icon name="edit" [size]="15" /> Modifier
                    </button>
                    <button type="button" class="btn btn-ghost btn-sm danger" (click)="toDelete.set(q)">
                      <app-icon name="trash" [size]="15" /> Supprimer
                    </button>
                  </div>
                }
              </div>
              <h3>{{ q.text }}</h3>
              <div class="opts">
                @for (opt of q.options; track $index) {
                  <div class="opt" [class.correct]="$index === q.correctIndex">
                    <span class="letter">{{ letters[$index] }}</span>
                    <span>{{ opt }}</span>
                    @if ($index === q.correctIndex) {
                      <span class="mark"><app-icon name="check" [size]="15" /> Bonne réponse</span>
                    }
                  </div>
                }
              </div>
              @if (q.explanation) {
                <div class="note">
                  <app-icon name="lightbulb" [size]="17" />
                  <span><strong>Explication : </strong>{{ q.explanation }}</span>
                </div>
              }
            </div>
          } @else {
            @if (draft(); as d) {
              <div class="card q editing">
                <span class="badge badge-primary">Modification de la question {{ i + 1 }}</span>

                <div class="field" style="margin-top:1rem">
                  <label>Question</label>
                  <textarea class="input" rows="2" [value]="d.text" (input)="setText($event)"></textarea>
                </div>

                <div class="field">
                  <label>Réponses (sélectionnez la bonne)</label>
                  @for (opt of d.options; track $index) {
                    <div class="opt-edit">
                      <label class="radio" [class.on]="d.correctIndex === $index">
                        <input type="radio" name="correct" [checked]="d.correctIndex === $index" (change)="setCorrect($index)" />
                        <span class="letter">{{ letters[$index] }}</span>
                      </label>
                      <input class="input" [value]="opt" (input)="setOption($index, $event)" />
                    </div>
                  }
                </div>

                <div class="field">
                  <label>Explication (affichée à l'étudiant après sa tentative)</label>
                  <textarea class="input" rows="2" [value]="d.explanation" (input)="setExplanation($event)"></textarea>
                </div>

                @if (draftError()) { <div class="alert alert-error">{{ draftError() }}</div> }

                <div class="row">
                  <button type="button" class="btn btn-primary btn-sm" [disabled]="saving()" (click)="save(q.id)">
                    @if (saving()) { <span class="spinner"></span> } Enregistrer
                  </button>
                  <button type="button" class="btn btn-secondary btn-sm" [disabled]="saving()" (click)="cancelEdit()">Annuler</button>
                </div>
              </div>
            }
          }
        }
      }

      @if (confirmPublish()) {
        <app-confirm-dialog heading="Publier ce quiz ?"
          message="Il sera visible par tous les étudiants et ne pourra plus être modifié."
          confirmLabel="Publier" [busy]="publishing()"
          (confirmed)="publish()" (cancelled)="confirmPublish.set(false)" />
      }
      @if (toDelete(); as q) {
        <app-confirm-dialog heading="Supprimer cette question ?"
          message="Elle sera retirée définitivement du quiz."
          confirmLabel="Supprimer" [danger]="true" [busy]="deleting()"
          (confirmed)="remove(q)" (cancelled)="toDelete.set(null)" />
      }
    </div>
  `,
  styles: [`
    .narrow { max-width: 860px; }
    .head { display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap; margin-bottom: 1.1rem; }
    .head-main { display: flex; flex-direction: column; gap: .5rem; min-width: 0; }
    .head h1 { font-size: 1.55rem; font-weight: 800; margin: 0; }
    .small { font-size: .84rem; }
    .alert a { font-weight: 700; margin-left: .35rem; }
    .q { margin-bottom: 1.1rem; padding: 1.5rem; }
    .q h3 { font-size: 1.1rem; margin: .8rem 0 1rem; font-weight: 700; }
    .editing { border-color: #cfc9ff; box-shadow: 0 0 0 3px rgba(91,75,255,.1); }
    .danger { color: var(--danger); }
    .danger:hover:not(:disabled) { background: #fdecee; }
    .opts { display: grid; gap: .55rem; }
    .opt { display: flex; align-items: center; gap: .75rem; padding: .7rem .9rem; border: 1.5px solid var(--border); border-radius: 12px; font-size: .95rem; }
    .opt.correct { border-color: var(--success); background: #e6f8f3; }
    .letter { width: 28px; height: 28px; border-radius: 8px; background: var(--bg); display: grid; place-items: center;
              font-weight: 800; font-size: .8rem; color: var(--muted); flex: none; }
    .mark { margin-left: auto; display: inline-flex; align-items: center; gap: .3rem; font-size: .8rem; font-weight: 700; color: #0b7a66; white-space: nowrap; }
    .note { margin-top: 1rem; display: flex; gap: .6rem; align-items: flex-start; padding: .8rem 1rem; background: #fffaf0;
            border: 1px solid #f7e2b5; border-radius: 12px; font-size: .92rem; color: #7a5a14; }
    .note app-icon { margin-top: .1rem; flex: none; }
    .opt-edit { display: flex; align-items: center; gap: .6rem; margin-bottom: .6rem; }
    .radio { cursor: pointer; display: inline-flex; }
    .radio input { position: absolute; opacity: 0; pointer-events: none; }
    .radio.on .letter { background: var(--success); color: #fff; }
    .radio:hover .letter { background: #d9f3ec; }
    .radio.on:hover .letter { background: var(--success); }
  `]
})
export class QuizReviewComponent {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private svc = inject(TeacherQuizService);
  private toast = inject(ToastService);

  protected STATUS_LABEL = STATUS_LABEL;
  protected STATUS_BADGE = STATUS_BADGE;
  protected DIFFICULTY_LABEL = DIFFICULTY_LABEL;
  protected DIFFICULTY_BADGE = DIFFICULTY_BADGE;
  protected letters = ['A', 'B', 'C', 'D'];

  private quizId = Number(this.route.snapshot.paramMap.get('id'));

  quiz = signal<QuizReview | null>(null);
  loading = signal(true);
  loadError = signal('');

  editingId = signal<number | null>(null);
  draft = signal<QuestionUpdate | null>(null);
  draftError = signal('');
  saving = signal(false);

  confirmPublish = signal(false);
  publishing = signal(false);
  toDelete = signal<ReviewQuestion | null>(null);
  deleting = signal(false);

  protected editable = computed(() => this.quiz()?.status === 'DRAFT');

  constructor() {
    this.load();

    // If this quiz was being generated and its status changes (the background
    // watcher notices it), reload the page content by itself.
    effect(() => {
      const status = this.svc.quizzes().find(q => q.id === this.quizId)?.status;
      untracked(() => {
        const current = this.quiz();
        if (status && current && status !== current.status) this.load();
      });
    });
  }

  private load(): void {
    this.svc.review(this.quizId).subscribe({
      next: quiz => {
        this.quiz.set(quiz);
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.loadError.set(err.status === 404 ? "Ce quiz n'existe pas ou ne vous appartient pas." : 'Impossible de charger ce quiz.');
        this.loading.set(false);
      },
    });
  }

  // ---------- editing a question ----------
  startEdit(q: ReviewQuestion): void {
    this.editingId.set(q.id);
    this.draftError.set('');
    this.draft.set({ text: q.text, options: [...q.options], correctIndex: q.correctIndex, explanation: q.explanation ?? '' });
  }

  cancelEdit(): void {
    this.editingId.set(null);
    this.draft.set(null);
  }

  // The draft is replaced (never mutated) each time the teacher types.
  setText(e: Event): void {
    const v = (e.target as HTMLTextAreaElement).value;
    this.draft.update(d => d && { ...d, text: v });
  }
  setOption(i: number, e: Event): void {
    const v = (e.target as HTMLInputElement).value;
    this.draft.update(d => d && { ...d, options: d.options.map((o, k) => (k === i ? v : o)) });
  }
  setCorrect(i: number): void {
    this.draft.update(d => d && { ...d, correctIndex: i });
  }
  setExplanation(e: Event): void {
    const v = (e.target as HTMLTextAreaElement).value;
    this.draft.update(d => d && { ...d, explanation: v });
  }

  save(questionId: number): void {
    const d = this.draft();
    if (!d) return;
    if (!d.text.trim()) {
      this.draftError.set("Le texte de la question ne peut pas être vide.");
      return;
    }
    if (d.options.some(o => !o.trim())) {
      this.draftError.set('Les quatre réponses doivent être remplies.');
      return;
    }
    this.draftError.set('');
    this.saving.set(true);

    const body: QuestionUpdate = {
      text: d.text.trim(),
      options: d.options.map(o => o.trim()),
      correctIndex: d.correctIndex,
      explanation: d.explanation.trim(),
    };
    this.svc.updateQuestion(this.quizId, questionId, body).subscribe({
      next: updated => {
        this.quiz.set(updated);   // the server returns the whole quiz
        this.saving.set(false);
        this.cancelEdit();
        this.toast.success('Question enregistrée.');
      },
      error: (err: HttpErrorResponse) => {
        this.saving.set(false);
        this.onChangeError(err);
      },
    });
  }

  // ---------- deleting a question ----------
  remove(q: ReviewQuestion): void {
    this.deleting.set(true);
    this.svc.deleteQuestion(this.quizId, q.id).subscribe({
      next: () => {
        this.quiz.update(qz => qz && { ...qz, questions: qz.questions.filter(x => x.id !== q.id) });
        this.deleting.set(false);
        this.toDelete.set(null);
        this.svc.refresh();   // the question count in the list changed
        this.toast.success('Question supprimée.');
      },
      error: (err: HttpErrorResponse) => {
        this.deleting.set(false);
        this.toDelete.set(null);
        this.onChangeError(err);
      },
    });
  }

  // ---------- publishing ----------
  publish(): void {
    this.publishing.set(true);
    this.svc.publish(this.quizId).subscribe({
      next: () => {
        this.publishing.set(false);
        this.confirmPublish.set(false);
        this.toast.success('Quiz publié : les étudiants peuvent maintenant le passer.');
        this.router.navigate(['/teacher/quizzes']);
      },
      error: (err: HttpErrorResponse) => {
        this.publishing.set(false);
        this.confirmPublish.set(false);
        this.onChangeError(err);
      },
    });
  }

  private onChangeError(err: HttpErrorResponse): void {
    if (err.status === 409) {
      this.toast.error("Ce quiz n'est plus modifiable (déjà publié).");
      this.load();
    } else if (err.status === 400) {
      this.toast.error("Ce quiz ne peut pas être publié sans question.");
    } else {
      this.toast.error("L'opération a échoué. Réessayez.");
    }
  }
}