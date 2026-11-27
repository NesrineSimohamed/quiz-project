import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { switchMap } from 'rxjs';
import { AuthService } from '../core/auth.service';
import { Role } from '../core/models';
import { ToastService } from '../core/toast.service';
import { AuthBrandComponent } from '../shared/auth-brand.component';

const passwordsMatch: ValidatorFn = (group: AbstractControl): ValidationErrors | null =>
  group.get('password')?.value === group.get('confirm')?.value ? null : { mismatch: true };

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink, AuthBrandComponent],
  template: `
    <div class="auth-page">
      <app-auth-brand />
      <div class="auth-form-side">
        <div class="auth-card card">
          <h1>Créer un compte</h1>
          <p class="muted">Rejoignez RévisIA en quelques secondes.</p>

          @if (error()) {
            <div class="alert alert-error">{{ error() }}</div>
          }

          <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
            <div class="field">
              <label>Je suis...</label>
              <div class="roles">
                <label class="role" [class.selected]="form.controls.role.value === 'STUDENT'">
                  <input type="radio" formControlName="role" value="STUDENT" />
                  <strong>Étudiant</strong>
                  <span>Je m'entraîne sur des quiz</span>
                </label>
                <label class="role" [class.selected]="form.controls.role.value === 'TEACHER'">
                  <input type="radio" formControlName="role" value="TEACHER" />
                  <strong>Enseignant</strong>
                  <span>Je crée et valide des quiz</span>
                </label>
              </div>
            </div>

            <div class="field">
              <label for="email">Adresse email</label>
              <input id="email" class="input" type="email" formControlName="email"
                     placeholder="vous.exemple.com" autocomplete="email" [class.invalid]="invalid('email')" />
              @if (invalid('email')) { <span class="field-error">Entrez une adresse email valide.</span> }
            </div>

            <div class="field">
              <label for="password">Mot de passe</label>
              <input id="password" class="input" type="password" formControlName="password"
                     placeholder="6 caractères minimum" autocomplete="new-password" [class.invalid]="invalid('password')" />
              @if (invalid('password')) { <span class="field-error">Au moins 6 caractères.</span> }
            </div>

            <div class="field">
              <label for="confirm">Confirmer le mot de passe</label>
              <input id="confirm" class="input" type="password" formControlName="confirm"
                     placeholder="Retapez le mot de passe" autocomplete="new-password" [class.invalid]="mismatch()" />
              @if (mismatch()) { <span class="field-error">Les mots de passe ne correspondent pas.</span> }
            </div>

            <button class="btn btn-primary btn-lg btn-block" type="submit" [disabled]="loading()">
              @if (loading()) { <span class="spinner"></span> Création... } @else { Créer mon compte }
            </button>
          </form>

          <p class="muted" style="margin-top:1.4rem; text-align:center">
            Déjà inscrit ? <a routerLink="/login">Se connecter</a>
          </p>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .roles { display: grid; grid-template-columns: 1fr 1fr; gap: .75rem; }
    .role { position: relative; display: flex; flex-direction: column; gap: .15rem; padding: .9rem 1rem;
            border: 1.5px solid var(--border); border-radius: 12px; cursor: pointer; transition: all .15s; font-weight: 400; }
    .role:hover { border-color: var(--primary); }
    .role.selected { border-color: var(--primary); background: var(--primary-50); box-shadow: 0 0 0 3px rgba(91,75,255,.12); }
    .role input { position: absolute; opacity: 0; pointer-events: none; }
    .role strong { font-size: .98rem; }
    .role span { font-size: .8rem; color: var(--muted); }
  `]
})
export class RegisterComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  private toast = inject(ToastService);

  loading = signal(false);
  error = signal('');

  form = this.fb.nonNullable.group(
    {
      role: ['STUDENT' as Role, Validators.required],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      confirm: ['', Validators.required],
    },
    { validators: passwordsMatch }
  );

  invalid(name: 'email' | 'password'): boolean {
    const c = this.form.controls[name];
    return c.invalid && c.touched;
  }

  mismatch(): boolean {
    return this.form.hasError('mismatch') && this.form.controls.confirm.touched;
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    this.error.set('');
    const { email, password, role } = this.form.getRawValue();

    this.auth.register(email, password, role).pipe(
      switchMap(() => this.auth.login(email, password))
    ).subscribe({
      next: () => {
        this.toast.success('Compte créé. Bienvenue sur RévisIA !');
        this.router.navigate([this.auth.homeRoute()]);
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        this.error.set(this.message(err));
      },
    });
  }

  private message(err: HttpErrorResponse): string {
    if (err.status === 0) return 'Serveur injoignable. Vérifiez que la passerelle (port 8080) est démarrée.';
    if (err.status === 409) return 'Un compte existe déjà avec cet email.';
    if (err.status === 400) return 'Données invalides. Vérifiez vos informations.';
    return 'Une erreur est survenue. Réessayez.';
  }
}