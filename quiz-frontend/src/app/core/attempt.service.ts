import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { AuthService } from './auth.service';
import { API_URL } from './config';
import { AttemptResult, AttemptSummary } from './models';

@Injectable({ providedIn: 'root' })
export class AttemptService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);

  // answers[i] = chosen option index for question i, or null if left blank.
  submit(quizId: number, answers: (number | null)[]): Observable<AttemptResult> {
    return this.http.post<AttemptResult>(`${API_URL}/attempts`, { quizId, answers }).pipe(
      // The backend has no "get one attempt" endpoint, so we keep the result
      // in this browser tab: the result page survives a refresh.
      tap(result => sessionStorage.setItem(this.key(result.attemptId), JSON.stringify(result)))
    );
  }

  mine(): Observable<AttemptSummary[]> {
    return this.http.get<AttemptSummary[]>(`${API_URL}/attempts/mine`);
  }

  storedResult(attemptId: number): AttemptResult | null {
    try {
      const raw = sessionStorage.getItem(this.key(attemptId));
      return raw ? (JSON.parse(raw) as AttemptResult) : null;
    } catch {
      return null;
    }
  }

  // ---------- Streaming explanation (Server-Sent Events) ----------
  // We use fetch() instead of the browser's EventSource because EventSource
  // cannot send the "Authorization" header. We read the response piece by piece.
  async streamExplanation(attemptId: number, questionId: number, onText: (piece: string) => void): Promise<void> {
    const response = await fetch(`${API_URL}/attempts/${attemptId}/questions/${questionId}/explanation`, {
      headers: { Authorization: `Bearer ${this.auth.token()}`, Accept: 'text/event-stream' },
    });

    if (response.status === 401) {
      this.auth.logout();
      throw new Error('Votre session a expiré.');
    }
    if (!response.ok) {
      throw new Error(response.status === 503
        ? 'Le service est momentanément indisponible.'
        : 'Impossible de générer une explication pour cette question.');
    }
    if (!response.body) {
      throw new Error('Votre navigateur ne prend pas en charge le streaming.');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      // An SSE message ends with a blank line ("\n\n"): we cut the buffer there.
      let end: number;
      while ((end = buffer.indexOf('\n\n')) !== -1) {
        this.handleEvent(buffer.slice(0, end), onText);
        buffer = buffer.slice(end + 2);
      }
    }
  }

  // One SSE message looks like:   data:some words      (or "event:error" + data)
  private handleEvent(raw: string, onText: (piece: string) => void): void {
    let name = 'message';
    const data: string[] = [];
    for (const line of raw.split('\n')) {
      if (line.startsWith('event:')) name = line.slice(6).trim();
      // No trim here: a piece may start with a space that belongs to the text.
      else if (line.startsWith('data:')) data.push(line.slice(5));
    }
    const text = data.join('\n');
    if (name === 'error') {
      throw new Error(text.trim() || 'Explication indisponible.');
    }
    if (text) onText(text);
  }

  private key(attemptId: number): string {
    return `revisia.result.${attemptId}`;
  }
}