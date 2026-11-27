import { Routes } from '@angular/router';
import { authGuard, guestGuard, roleGuard } from './core/guards';
import { HomeComponent } from './pages/home.component';
import { LoginComponent } from './pages/login.component';
import { PlaceholderComponent } from './pages/placeholder.component';
import { RegisterComponent } from './pages/register.component';

export const routes: Routes = [
  { path: '', component: HomeComponent, pathMatch: 'full' },
  { path: 'login', component: LoginComponent, canActivate: [guestGuard] },
  { path: 'register', component: RegisterComponent, canActivate: [guestGuard] },

  {
    path: 'student',
    canActivate: [authGuard, roleGuard('STUDENT')],
    children: [
      { path: 'quizzes', component: PlaceholderComponent, data: { title: 'Quiz disponibles' } },
      { path: 'history', component: PlaceholderComponent, data: { title: 'Mes résultats' } },
      { path: '', pathMatch: 'full', redirectTo: 'quizzes' },
    ],
  },

  {
    path: 'teacher',
    canActivate: [authGuard, roleGuard('TEACHER')],
    children: [
      { path: 'quizzes', component: PlaceholderComponent, data: { title: 'Mes quiz' } },
      { path: 'dashboard', component: PlaceholderComponent, data: { title: 'Tableau de bord' } },
      { path: '', pathMatch: 'full', redirectTo: 'quizzes' },
    ],
  },

  { path: '**', redirectTo: '' },
];