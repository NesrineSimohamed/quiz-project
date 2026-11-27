import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <header class="nav">
      <div class="container nav-inner">
        <a routerLink="/" class="brand">
          <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
            <defs>
              <linearGradient id="logoGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stop-color="#5b4bff" /><stop offset="1" stop-color="#c084fc" />
              </linearGradient>
            </defs>
            <rect width="34" height="34" rx="10" fill="url(#logoGrad)" />
            <path d="M9 17.5l5.2 5.2L25 11.5" stroke="#fff" stroke-width="3.2" fill="none"
                  stroke-linecap="round" stroke-linejoin="round" />
          </svg>
          <span>Rév<b>is</b>IA</span>
        </a>

        @if (auth.session(); as s) {
          <nav class="links">
            @if (s.role === 'STUDENT') {
              <a routerLink="/student/quizzes" routerLinkActive="active">Quiz</a>
              <a routerLink="/student/history" routerLinkActive="active">Mes résultats</a>
            } @else {
              <a routerLink="/teacher/quizzes" routerLinkActive="active">Mes quiz</a>
              <a routerLink="/teacher/dashboard" routerLinkActive="active">Tableau de bord</a>
            }
          </nav>
          <div class="user">
            <span class="avatar">{{ initial() }}</span>
            <div class="who">
              <span class="mail">{{ s.email }}</span>
              <span class="badge" [class.badge-primary]="s.role === 'TEACHER'" [class.badge-success]="s.role === 'STUDENT'">
                {{ s.role === 'TEACHER' ? 'Enseignant' : 'Étudiant' }}
              </span>
            </div>
            <button class="btn btn-secondary btn-sm" (click)="auth.logout()">Déconnexion</button>
          </div>
        } @else {
          <div class="spacer"></div>
          <div class="actions">
            <a routerLink="/login" class="btn btn-ghost btn-sm">Se connecter</a>
            <a routerLink="/register" class="btn btn-primary btn-sm">Créer un compte</a>
          </div>
        }
      </div>
    </header>
  `,
  styles: [`
    .nav { position: sticky; top: 0; z-index: 50; height: 64px; background: rgba(255,255,255,.86);
           backdrop-filter: blur(12px); border-bottom: 1px solid var(--border); }
    .nav-inner { height: 100%; display: flex; align-items: center; gap: 1.5rem; }
    .brand { display: flex; align-items: center; gap: .6rem; font-weight: 800; font-size: 1.25rem;
             color: var(--text); text-decoration: none; letter-spacing: -.02em; }
    .brand:hover { text-decoration: none; }
    .brand b { color: var(--primary); }
    .links { display: flex; gap: .25rem; margin-left: 1rem; flex: 1; }
    .links a { padding: .5rem .9rem; border-radius: 10px; color: var(--muted); font-weight: 600; text-decoration: none; }
    .links a:hover { background: var(--primary-50); color: var(--primary); }
    .links a.active { background: var(--primary-50); color: var(--primary); }
    .spacer { flex: 1; }
    .actions { display: flex; gap: .5rem; align-items: center; }
    .user { display: flex; align-items: center; gap: .75rem; }
    .avatar { width: 36px; height: 36px; border-radius: 50%; background: var(--gradient); color: #fff;
              display: grid; place-items: center; font-weight: 700; }
    .who { display: flex; flex-direction: column; align-items: flex-start; line-height: 1.25; }
    .mail { font-size: .85rem; font-weight: 600; max-width: 190px; overflow: hidden;
            text-overflow: ellipsis; white-space: nowrap; }
    @media (max-width: 820px) {
      .who { display: none; }
      .links a { padding: .5rem .6rem; font-size: .9rem; }
    }
  `]
})
export class NavbarComponent {
  protected auth = inject(AuthService);
  protected initial = computed(() => (this.auth.email().charAt(0) || '?').toUpperCase());
}