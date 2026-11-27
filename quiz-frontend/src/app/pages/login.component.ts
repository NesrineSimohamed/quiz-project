import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { ToastService } from '../core/toast.service';
import { AuthBrandComponent } from '../shared/auth-brand.component';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink, AuthBrandComponent],
  template: `
    <div class="auth-page">
      <app-auth-brand />
      <div class="auth-form-side">
        <div class="auth-card card">
          <h1>Bon retour !</h1>
          <p class="muted">Connectez-vous pour accéder à votre espace.</p>

          @if (error()) {
            <div class="alert alert-error">{{ error() }}</div>
          }

          <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
            <div class="field">
              <label for="email">Adresse email</label>
              <input id="email" class="input" type="email" formControlName="email"
                     placeholder="vous.exemple.com" autocomplete="email" [class.invalid]="invalid('email')" />
              @if (invalid('email')) { <span class="field-error">Entrez une adresse email valide.</span> }
            </div>

            <div class="field">
              <label for="password">Mot de passe</label>
              <input id="password" class="input" type="password" formControlName="password"
                     placeholder="Votre mot de passe" autocomplete="current-password" [class.invalid]="invalid('password')" />
              @if (invalid('password')) { <span class="field-error">Le mot de passe est obligatoire.</span> }
            </div>

            <button class="btn btn-primary btn-lg btn-block" type="submit" [disabled]="loading()">
              @if (loading()) { <span class="spinner"></span> Connexion... } @else { Se connecter }
            </button>
          </form>

          <p class="muted" style="margin-top:1.4rem; text-align:center">
            Pas encore de compte ? <a routerLink="/register">Créer un compte</a>
          </p>
        </div>
      </div>
    </div>
  `
})
export class LoginComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  private toast = inject(ToastService);

  loading = signal(false);
  error = signal('');

  form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  invalid(name: 'email' | 'password'): boolean {
    const c = this.form.controls[name];
    return c.invalid && c.touched;
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    this.error.set('');
    const { email, password } = this.form.getRawValue();

    this.auth.login(email, password).subscribe({
      next: () => {
        this.toast.success('Connexion réussie. Bienvenue !');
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
    if (err.status === 401) return 'Email ou mot de passe incorrect.';
    return 'Une erreur est survenue. Réessayez.';
  }
}