import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';
import { API_URL } from './config';
import { ToastService } from './toast.service';

// Adds "Authorization: Bearer <token>" to every request going to the gateway,
// and logs the user out if the gateway answers 401 outside the /auth routes.
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const toast = inject(ToastService);
  const token = auth.token();

  const request = token && req.url.startsWith(API_URL)
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

  return next(request).pipe(
    catchError((err: HttpErrorResponse) => {
      if (err.status === 401 && !req.url.includes('/auth/')) {
        toast.info('Votre session a expiré, veuillez vous reconnecter.');
        auth.logout();
      }
      return throwError(() => err);
    })
  );
};