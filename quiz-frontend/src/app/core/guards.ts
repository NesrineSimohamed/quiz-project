import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';
import { Role } from './models';

export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.validSession() ? true : inject(Router).createUrlTree(['/login']);
};

export const roleGuard = (role: Role): CanActivateFn => () => {
  const auth = inject(AuthService);
  return auth.role() === role ? true : inject(Router).createUrlTree([auth.homeRoute()]);
};

export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.validSession() ? inject(Router).createUrlTree([auth.homeRoute()]) : true;
};