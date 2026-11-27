import { Component, inject } from '@angular/core';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-toast',
  template: `
    <div class="stack" aria-live="polite">
      @for (t of toast.toasts(); track t.id) {
        <div class="toast" [class]="t.type">
          <span>{{ t.message }}</span>
          <button type="button" aria-label="Fermer" (click)="toast.dismiss(t.id)">×</button>
        </div>
      }
    </div>
  `,
  styles: [`
    .stack { position: fixed; top: 78px; right: 1rem; z-index: 100; display: flex; flex-direction: column; gap: .6rem;
             width: min(380px, calc(100vw - 2rem)); }
    .toast { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: .85rem 1rem;
             border-radius: 12px; background: #fff; border-left: 5px solid var(--primary);
             box-shadow: 0 12px 30px rgba(36,31,100,.18); font-weight: 500; animation: slide-in .3s ease both; }
    .toast.success { border-left-color: var(--success); }
    .toast.error { border-left-color: var(--danger); }
    .toast button { border: 0; background: transparent; font-size: 1.3rem; line-height: 1; cursor: pointer; color: var(--muted); }
    @keyframes slide-in { from { opacity: 0; transform: translateX(24px); } to { opacity: 1; transform: none; } }
  `]
})
export class ToastComponent {
  protected toast = inject(ToastService);
}