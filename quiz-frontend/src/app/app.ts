import { Component, effect, inject, untracked } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth.service';
import { TeacherQuizService } from './core/teacher-quiz.service';
import { NavbarComponent } from './shared/navbar.component';
import { ToastComponent } from './shared/toast.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, NavbarComponent, ToastComponent],
  template: `
    <app-navbar />
    <main><router-outlet /></main>
    <app-toast />
  `,
  styles: [`main { min-height: calc(100vh - 64px); }`]
})
export class App {
  private auth = inject(AuthService);
  private teacherQuizzes = inject(TeacherQuizService);

  constructor() {
    // An effect re-runs whenever a signal it reads changes (here: the role).
    // A teacher logs in: start watching his quizzes. Logout or a student: stop.
    effect(() => {
      const role = this.auth.role();
      untracked(() => (role === 'TEACHER' ? this.teacherQuizzes.start() : this.teacherQuizzes.stop()));
    });
  }
}