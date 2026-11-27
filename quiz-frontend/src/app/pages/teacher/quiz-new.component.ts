import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { map, of, switchMap, tap } from 'rxjs';
import { DocumentService } from '../../core/document.service';
import { Difficulty, DocumentSummary } from '../../core/models';
import { TeacherQuizService } from '../../core/teacher-quiz.service';
import { ToastService } from '../../core/toast.service';
import { IconComponent } from '../../shared/icon.component';

const MAX_SIZE = 5 * 1024 * 1024;   // same limit as document-service (5 MB)

@Component({
  selector: 'app-quiz-new',
  imports: [RouterLink, DatePipe, DecimalPipe, IconComponent],
  template: `
    <div class="container page narrow">
      <a routerLink="/teacher/quizzes" class="back-link"><app-icon name="arrow-left" [size]="18" /> Mes quiz</a>
      <h1 class="page-title">Nouveau quiz</h1>
      <p class="muted">Déposez un cours : l'IA prépare un brouillon en arrière-plan, vous pouvez continuer à travailler.</p>

      <!-- 1. The course -->
      <section class="card block">
        <div class="block-head">
          <span class="step-num">1</span>
          <div><h2>Votre cours</h2><p class="muted small">PDF recommandé (DOCX et TXT acceptés), 5 Mo maximum.</p></div>
        </div>

        <div class="tabs">
          <button type="button" class="tab" [class.active]="mode() === 'upload'" (click)="mode.set('upload')">
            Importer un fichier
          </button>
          <button type="button" class="tab" [class.active]="mode() === 'existing'" (click)="mode.set('existing')">
            Mes cours ({{ docs().length }})
          </button>
        </div>

        @if (mode() === 'upload') {
          @if (file(); as f) {
            <div class="picked">
              <div class="file-ico"><app-icon name="file" [size]="22" /></div>
              <div class="info"><strong>{{ f.name }}</strong><span class="muted small">{{ size(f.size) }}</span></div>
              <button type="button" class="btn btn-ghost btn-sm" [disabled]="submitting()" (click)="file.set(null)">
                <app-icon name="x" [size]="16" /> Retirer
              </button>
            </div>
          } @else {
            <div class="drop" [class.over]="dragging()" tabindex="0"
                 (dragover)="onDragOver($event)" (dragleave)="dragging.set(false)" (drop)="onDrop($event)"
                 (click)="fileInput.click()" (keydown.enter)="fileInput.click()">
              <div class="drop-ico"><app-icon name="upload" [size]="28" /></div>
              <strong>Glissez votre cours ici</strong>
              <span class="muted">ou cliquez pour parcourir vos fichiers</span>
            </div>
          }
          <input #fileInput type="file" hidden accept=".pdf,.docx,.txt" (change)="onPick($event)" />
          @if (fileError()) { <div class="alert alert-error" style="margin-top:1rem">{{ fileError() }}</div> }
        } @else {
          @if (docs().length === 0) {
            <div class="alert alert-info" style="margin-top:1rem">
              Vous n'avez pas encore de cours. Importez un fichier pour commencer.
            </div>
          } @else {
            <div class="doc-list">
              @for (d of docs(); track d.id) {
                <button type="button" class="doc" [class.selected]="selectedDoc() === d.id" (click)="selectedDoc.set(d.id)">
                  <div class="file-ico"><app-icon name="file" [size]="20" /></div>
                  <div class="info">
                    <strong>{{ d.fileName }}</strong>
                    <span class="muted small">
                      Déposé le {{ d.uploadedAt | date: 'd MMM y' }} · {{ d.textLength | number }} caractères
                    </span>
                  </div>
                  @if (selectedDoc() === d.id) { <app-icon name="check" [size]="20" /> }
                </button>
              }
            </div>
          }
        }
      </section>

      <!-- 2. Difficulty -->
      <section class="card block">
        <div class="block-head">
          <span class="step-num">2</span>
          <div><h2>Niveau de difficulté</h2><p class="muted small">Il guide le style des questions.</p></div>
        </div>
        <div class="levels">
          @for (l of levels; track l.value) {
            <button type="button" class="level" [class.selected]="difficulty() === l.value" (click)="difficulty.set(l.value)">
              <strong>{{ l.label }}</strong>
              <span>{{ l.desc }}</span>
            </button>
          }
        </div>
      </section>

      <!-- 3. Number of questions -->
      <section class="card block">
        <div class="block-head">
          <span class="step-num">3</span>
          <div><h2>Nombre de questions</h2><p class="muted small">Entre 5 et 20.</p></div>
        </div>
        <div class="count-row"><span class="count-num">{{ count() }}</span><span class="muted">questions</span></div>
        <input type="range" class="range" min="5" max="20" step="1" [value]="count()" (input)="onCount($event)" />
        <div class="scale"><span>5</span><span>20</span></div>
      </section>

      <!-- Summary and launch -->
      <section class="card launch">
        <div class="summary">
          <span class="muted small">Récapitulatif</span>
          <strong>{{ chosenName() || 'Aucun cours choisi' }}</strong>
          <span class="muted small">{{ levelLabel() }} · {{ count() }} questions</span>
        </div>
        <button type="button" class="btn btn-primary btn-lg" [disabled]="!canSubmit() || submitting()" (click)="submit()">
          @if (submitting()) {
            <span class="spinner"></span> {{ stage() === 'uploading' ? 'Envoi du cours...' : 'Lancement...' }}
          } @else {
            <app-icon name="sparkles" [size]="20" /> Lancer la génération
          }
        </button>
      </section>
    </div>
  `,
  styles: [`
    .narrow { max-width: 820px; }
    .block { margin-bottom: 1.25rem; padding: 1.6rem; }
    .block-head { display: flex; align-items: center; gap: .9rem; margin-bottom: 1.2rem; }
    .block-head h2 { font-size: 1.15rem; margin: 0; }
    .block-head p { margin: 0; }
    .small { font-size: .82rem; }
    .info { flex: 1; min-width: 0; display: flex; flex-direction: column; }
    .info strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

    .drop { margin-top: 1.1rem; display: flex; flex-direction: column; align-items: center; gap: .3rem; text-align: center;
            padding: 2.4rem 1rem; border: 2px dashed #cfd3ea; border-radius: 16px; background: #fafaff; cursor: pointer;
            transition: all .15s; }
    .drop:hover, .drop.over, .drop:focus-visible { border-color: var(--primary); background: var(--primary-50); outline: none; }
    .drop-ico { width: 58px; height: 58px; border-radius: 50%; background: #fff; color: var(--primary);
                display: grid; place-items: center; box-shadow: var(--shadow-sm); margin-bottom: .4rem; }

    .picked, .doc { display: flex; align-items: center; gap: .9rem; width: 100%; text-align: left; font: inherit;
                    color: var(--text); padding: .85rem 1rem; border-radius: 14px; border: 1.5px solid var(--border); background: #fff; }
    .picked { margin-top: 1.1rem; border-color: #cfc9ff; background: var(--primary-50); }
    .file-ico { width: 42px; height: 42px; border-radius: 12px; background: var(--primary-50); color: var(--primary);
                display: grid; place-items: center; flex: none; }
    .picked .file-ico { background: #fff; }
    .doc-list { display: grid; gap: .6rem; margin-top: 1.1rem; }
    .doc { cursor: pointer; transition: all .15s; }
    .doc:hover { border-color: var(--primary); }
    .doc.selected { border-color: var(--primary); background: var(--primary-50); box-shadow: 0 0 0 3px rgba(91,75,255,.12); color: var(--primary); }
    .doc.selected .info strong { color: var(--text); }

    .levels { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: .85rem; }
    .level { display: flex; flex-direction: column; gap: .3rem; text-align: left; padding: 1rem 1.1rem; font: inherit;
             color: var(--text); border: 1.5px solid var(--border); border-radius: 14px; background: #fff; cursor: pointer; transition: all .15s; }
    .level:hover { border-color: var(--primary); }
    .level.selected { border-color: var(--primary); background: var(--primary-50); box-shadow: 0 0 0 3px rgba(91,75,255,.12); }
    .level span { font-size: .83rem; color: var(--muted); }

    .count-row { display: flex; align-items: baseline; gap: .6rem; margin-bottom: .6rem; }
    .count-num { font-size: 2.6rem; font-weight: 800; color: var(--primary); line-height: 1; }
    .range { width: 100%; accent-color: var(--primary); height: 28px; cursor: pointer; }
    .scale { display: flex; justify-content: space-between; color: var(--muted); font-size: .8rem; font-weight: 600; }

    .launch { display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap;
              padding: 1.25rem 1.5rem; position: sticky; bottom: 1rem; box-shadow: var(--shadow); }
    .summary { display: flex; flex-direction: column; min-width: 0; }
    .summary strong { max-width: 420px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  `]
})
export class QuizNewComponent {
  private docService = inject(DocumentService);
  private quizzes = inject(TeacherQuizService);
  private toast = inject(ToastService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  mode = signal<'upload' | 'existing'>('upload');
  file = signal<File | null>(null);
  fileError = signal('');
  dragging = signal(false);
  docs = signal<DocumentSummary[]>([]);
  selectedDoc = signal<number | null>(null);
  difficulty = signal<Difficulty>('MEDIUM');
  count = signal(10);
  submitting = signal(false);
  stage = signal<'idle' | 'uploading' | 'launching'>('idle');

  protected levels: { value: Difficulty; label: string; desc: string }[] = [
    { value: 'EASY', label: 'Facile', desc: 'Rappel des définitions et des faits du cours.' },
    { value: 'MEDIUM', label: 'Moyen', desc: 'Compréhension des notions et de leurs liens.' },
    { value: 'HARD', label: 'Difficile', desc: 'Analyse, avec des réponses piégeuses mais plausibles.' },
  ];

  protected canSubmit = computed(() =>
    this.mode() === 'upload' ? this.file() !== null : this.selectedDoc() !== null);

  protected chosenName = computed(() =>
    this.mode() === 'upload'
      ? this.file()?.name
      : this.docs().find(d => d.id === this.selectedDoc())?.fileName);

  protected levelLabel = computed(() => this.levels.find(l => l.value === this.difficulty())?.label);

  constructor() {
    this.docService.list().subscribe({
      next: list => {
        this.docs.set(list);
        // Coming from "Générer à nouveau": the course is already chosen.
        const wanted = Number(this.route.snapshot.queryParamMap.get('documentId'));
        if (wanted && list.some(d => d.id === wanted)) {
          this.mode.set('existing');
          this.selectedDoc.set(wanted);
        }
      },
      error: () => this.docs.set([]),
    });
  }

  // ---------- file selection ----------
  onPick(event: Event): void {
    const input = event.target as HTMLInputElement;
    const f = input.files?.[0];
    if (f) this.setFile(f);
    input.value = '';   // lets the teacher pick the same file again later
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();   // required, otherwise the browser refuses the drop
    this.dragging.set(true);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(false);
    const f = event.dataTransfer?.files?.[0];
    if (f) this.setFile(f);
  }

  private setFile(f: File): void {
    const ext = f.name.split('.').pop()?.toLowerCase() ?? '';
    if (!['pdf', 'docx', 'txt'].includes(ext)) {
      this.fileError.set('Format non pris en charge. Choisissez un PDF, un DOCX ou un TXT.');
      return;
    }
    if (f.size === 0) {
      this.fileError.set('Ce fichier est vide.');
      return;
    }
    if (f.size > MAX_SIZE) {
      this.fileError.set('Ce fichier dépasse 5 Mo.');
      return;
    }
    this.fileError.set('');
    this.file.set(f);
  }

  onCount(event: Event): void {
    this.count.set(Number((event.target as HTMLInputElement).value));
  }

  protected size(bytes: number): string {
    return bytes < 1024 * 1024
      ? `${Math.max(1, Math.round(bytes / 1024))} Ko`
      : `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
  }

  // ---------- launch ----------
  submit(): void {
    if (!this.canSubmit() || this.submitting()) return;
    this.submitting.set(true);

    // Step A: get the id of the course (upload it first if it is a new file).
    const file = this.file();
    const documentId$ = this.mode() === 'upload' && file
      ? this.docService.upload(file).pipe(
          tap(doc => {
            // From now on the course exists: a retry must not upload it twice.
            this.docs.update(list => [doc, ...list]);
            this.selectedDoc.set(doc.id);
            this.mode.set('existing');
            this.file.set(null);
            this.stage.set('launching');
          }),
          map(doc => doc.id))
      : of(this.selectedDoc()!);
    this.stage.set(this.mode() === 'upload' ? 'uploading' : 'launching');

    // Step B: ask for the generation. The server answers at once (202).
    documentId$.pipe(
      switchMap(documentId => this.quizzes.generate({
        documentId,
        numberOfQuestions: this.count(),
        difficulty: this.difficulty(),
      }))
    ).subscribe({
      next: () => {
        this.toast.success("Demande prise en compte. L'IA prépare votre brouillon, vous serez averti dès qu'il sera prêt.");
        this.router.navigate(['/teacher/quizzes']);
      },
      error: (err: HttpErrorResponse) => {
        this.submitting.set(false);
        this.stage.set('idle');
        this.toast.error(this.message(err));
      },
    });
  }

  private message(err: HttpErrorResponse): string {
    const api = typeof err.error?.message === 'string' ? err.error.message : '';
    switch (err.status) {
      case 0: return 'Serveur injoignable. Vérifiez que la passerelle est démarrée.';
      case 400:
      case 422: return api || 'Ce fichier ne peut pas être utilisé.';
      case 403: return 'Seuls les enseignants peuvent créer des quiz.';
      case 404: return 'Cours introuvable.';
      case 413: return 'Fichier trop volumineux (5 Mo maximum).';
      case 503: return "Un service est indisponible. Vérifiez que le service de documents est démarré.";
      default: return api || 'Une erreur est survenue. Réessayez.';
    }
  }
}