import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { API_URL } from './config';
import { Role, Session } from './models';

// The single place that knows "who is logged in".
@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private readonly KEY = 'revisia.session';

  private _session = signal<Session | null>(this.load());

  readonly session = this._session.asReadonly();
  readonly role = computed<Role | null>(() => this._session()?.role ?? null);
  readonly email = computed(() => this._session()?.email ?? '');
  readonly token = computed(() => this._session()?.token ?? null);

  login(email: string, password: string): Observable<Session> {
    return this.http
      .post<Session>(`${API_URL}/auth/login`, { email, password })
      .pipe(tap(session => this.save(session)));
  }

  register(email: string, password: string, role: Role): Observable<unknown> {
    return this.http.post(`${API_URL}/auth/register`, { email, password, role });
  }

  logout(): void {
    this.clear();
    this.router.navigate(['/login']);
  }

  validSession(): boolean {
    const s = this._session();
    if (s && this.isExpired(s.token)) {
      this.clear();
      return false;
    }
    return s !== null;
  }

  homeRoute(): string {
    return this._session()?.role === 'TEACHER' ? '/teacher/quizzes' : '/student/quizzes';
  }

  private save(session: Session): void {
    localStorage.setItem(this.KEY, JSON.stringify(session));
    this._session.set(session);
  }

  private clear(): void {
    localStorage.removeItem(this.KEY);
    this._session.set(null);
  }

  private load(): Session | null {
    try {
      const raw = localStorage.getItem(this.KEY);
      if (!raw) return null;
      const session = JSON.parse(raw) as Session;
      return this.isExpired(session.token) ? null : session;
    } catch {
      return null;
    }
  }

  private isExpired(token: string): boolean {
    try {
      const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
      return payload.exp * 1000 < Date.now();
    } catch {
      return true;
    }
  }
}