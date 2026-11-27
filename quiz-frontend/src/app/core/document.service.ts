import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_URL } from './config';
import { DocumentSummary } from './models';

// Everything the frontend asks of document-service (through the gateway).
@Injectable({ providedIn: 'root' })
export class DocumentService {
  private http = inject(HttpClient);

  list(): Observable<DocumentSummary[]> {
    return this.http.get<DocumentSummary[]>(`${API_URL}/documents`);
  }

  upload(file: File): Observable<DocumentSummary> {
    // A file travels as "multipart/form-data". The field MUST be named "file"
    // (see @RequestParam("file") in DocumentController). We do not set the
    // Content-Type ourselves: the browser adds it, with the right boundary.
    const form = new FormData();
    form.append('file', file);
    return this.http.post<DocumentSummary>(`${API_URL}/documents`, form);
  }
}