import { Routes } from '@angular/router';
import { authGuard, guestGuard, roleGuard } from './core/guards';
import { HomeComponent } from './pages/home.component';
import { LoginComponent } from './pages/login.component';
import { PlaceholderComponent } from './pages/placeholder.component';
import { RegisterComponent } from './pages/register.component';
import { HistoryComponent } from './pages/student/history.component';
import { QuizListComponent } from './pages/student/quiz-list.component';
import { QuizResultComponent } from './pages/student/quiz-result.component';
import { QuizTakeComponent } from './pages/student/quiz-take.component';
import { QuizNewComponent } from './pages/teacher/quiz-new.component';
import { QuizReviewComponent } from './pages/teacher/quiz-review.component';
import { TeacherQuizListComponent } from './pages/teacher/quiz-list.component';

export const routes: Routes = [
  { path: '', component: HomeComponent, pathMatch: 'full' },
  { path: 'login', component: LoginComponent, canActivate: [guestGuard] },
  { path: 'register', component: RegisterComponent, canActivate: [guestGuard] },

  // Student area: logged in AND role STUDENT
  {
    path: 'student',
    canActivate: [authGuard, roleGuard('STUDENT')],
    children: [
      { path: 'quizzes', component: QuizListComponent },
      { path: 'quizzes/:id', component: QuizTakeComponent },
      { path: 'result/:attemptId', component: QuizResultComponent },
      { path: 'history', component: HistoryComponent },
      { path: '', pathMatch: 'full', redirectTo: 'quizzes' },
    ],
  },

  // Teacher area: logged in AND role TEACHER
  {
    path: 'teacher',
    canActivate: [authGuard, roleGuard('TEACHER')],
    children: [
      { path: 'quizzes', component: TeacherQuizListComponent },
      { path: 'quizzes/:id', component: QuizReviewComponent },
      { path: 'new', component: QuizNewComponent },
      { path: 'dashboard', component: PlaceholderComponent, data: { title: 'Tableau de bord' } },  // part 4
      { path: '', pathMatch: 'full', redirectTo: 'quizzes' },
    ],
  },

  { path: '**', redirectTo: '' },
];