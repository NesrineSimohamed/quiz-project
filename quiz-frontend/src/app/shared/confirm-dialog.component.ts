import { AfterViewInit, Component, ElementRef, input, output, viewChild } from '@angular/core';
import { IconComponent } from './icon.component';

// Reusable component #6: a confirmation popup, built on the native <dialog>
// element (the browser puts it above everything and handles the dark backdrop).
// Usage:
//   <app-confirm-dialog heading="Supprimer ?" message="..." confirmLabel="Supprimer"
//                       [danger]="true" (confirmed)="remove()" (cancelled)="close()" />
@Component({
  selector: 'app-confirm-dialog',
  imports: [IconComponent],
  template: `
    <dialog #dlg (cancel)="onEscape($event)" (click)="onBackdropClick($event)">
      <div class="inner">
        <div class="icon" [class.danger]="danger()">
          <app-icon [name]="danger() ? 'alert' : 'info'" [size]="26" />
        </div>
        <h3>{{ heading() }}</h3>
        <p class="msg">{{ message() }}</p>
        <div class="actions">
          <button
            type="button"
            class="btn btn-secondary"
            [disabled]="busy()"
            (click)="cancelled.emit()"
          >
            {{ cancelLabel() }}
          </button>
          <button
            type="button"
            class="btn"
            [class.btn-danger]="danger()"
            [class.btn-primary]="!danger()"
            [disabled]="busy()"
            (click)="confirmed.emit()"
          >
            @if (busy()) {
              <span class="spinner"></span>
            }
            {{ confirmLabel() }}
          </button>
        </div>
      </div>
    </dialog>
  `,
  styles: [
    `
      dialog {
        border: 0;
        padding: 0;
        border-radius: 20px;
        width: min(440px, calc(100vw - 2rem));
        background: #fff;
        color: var(--text);
        box-shadow: 0 30px 70px rgba(27, 31, 59, 0.3);
      }
      dialog::backdrop {
        background: rgba(27, 31, 59, 0.45);
        backdrop-filter: blur(3px);
      }
      .inner {
        padding: 1.75rem;
        text-align: center;
      }
      .icon {
        width: 56px;
        height: 56px;
        border-radius: 50%;
        margin: 0 auto 1rem;
        display: grid;
        place-items: center;
        background: var(--primary-50);
        color: var(--primary);
      }
      .icon.danger {
        background: #fdecee;
        color: var(--danger);
      }
      h3 {
        font-size: 1.25rem;
        margin: 0 0 0.5rem;
      }
      .msg {
        margin: 0 0 1.5rem;
        color: var(--muted);
      }
      .actions {
        display: flex;
        gap: 0.75rem;
        justify-content: center;
      }
      .actions .btn {
        min-width: 120px;
      }
    `,
  ],
})
export class ConfirmDialogComponent implements AfterViewInit {
  heading = input.required<string>();
  message = input('');
  confirmLabel = input('Confirmer');
  cancelLabel = input('Annuler');
  danger = input(false);
  busy = input(false);

  confirmed = output<void>();
  cancelled = output<void>();

  private dlg = viewChild.required<ElementRef<HTMLDialogElement>>('dlg');

  // showModal() opens the dialog in the browser's top layer.
  ngAfterViewInit(): void {
    this.dlg().nativeElement.showModal();
  }

  // Escape key: we handle it ourselves, and not while a request is running.
  onEscape(event: Event): void {
    event.preventDefault();
    if (!this.busy()) this.cancelled.emit();
  }

  // A click on the dark area targets the <dialog> element itself.
  onBackdropClick(event: MouseEvent): void {
    if (event.target === this.dlg().nativeElement && !this.busy()) this.cancelled.emit();
  }
}
