import { Component, HostListener, input, output } from '@angular/core';
import { IconComponent } from './icon.component';

// Reusable component #6: a confirmation popup.
// Usage:
//   <app-confirm-dialog heading="Supprimer ?" message="..." confirmLabel="Supprimer"
//                       [danger]="true" (confirmed)="remove()" (cancelled)="close()" />
@Component({
  selector: 'app-confirm-dialog',
  imports: [IconComponent],
  template: `
    <div class="backdrop" (click)="cancelled.emit()">
      <div class="dialog" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
        <div class="icon" [class.danger]="danger()">
          <app-icon [name]="danger() ? 'alert' : 'info'" [size]="26" />
        </div>
        <h3>{{ heading() }}</h3>
        <p class="muted">{{ message() }}</p>
        <div class="actions">
          <button type="button" class="btn btn-secondary" [disabled]="busy()" (click)="cancelled.emit()">
            {{ cancelLabel() }}
          </button>
          <button type="button" class="btn" [class.btn-danger]="danger()" [class.btn-primary]="!danger()"
                  [disabled]="busy()" (click)="confirmed.emit()">
            @if (busy()) { <span class="spinner"></span> }
            {{ confirmLabel() }}
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .backdrop { position: fixed; inset: 0; z-index: 200; display: grid; place-items: center; padding: 1rem;
                background: rgba(27, 31, 59, .45); backdrop-filter: blur(3px); animation: fade .18s ease both; }
    .dialog { width: min(440px, 100%); background: #fff; border-radius: 20px; padding: 1.75rem; text-align: center;
              box-shadow: 0 30px 70px rgba(27, 31, 59, .3); animation: pop .22s ease both; }
    .icon { width: 56px; height: 56px; border-radius: 50%; margin: 0 auto 1rem; display: grid; place-items: center;
            background: var(--primary-50); color: var(--primary); }
    .icon.danger { background: #fdecee; color: var(--danger); }
    h3 { font-size: 1.25rem; margin-bottom: .5rem; }
    p { margin-bottom: 1.5rem; }
    .actions { display: flex; gap: .75rem; justify-content: center; }
    .actions .btn { min-width: 120px; }
    @keyframes fade { from { opacity: 0; } to { opacity: 1; } }
    @keyframes pop { from { opacity: 0; transform: translateY(12px) scale(.97); } to { opacity: 1; transform: none; } }
  `]
})
export class ConfirmDialogComponent {
  heading = input.required<string>();
  message = input('');
  confirmLabel = input('Confirmer');
  cancelLabel = input('Annuler');
  danger = input(false);
  busy = input(false);

  confirmed = output<void>();
  cancelled = output<void>();

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (!this.busy()) this.cancelled.emit();
  }
}