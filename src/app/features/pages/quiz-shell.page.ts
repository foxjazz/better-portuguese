import { CommonModule } from '@angular/common';
import { Component, ChangeDetectionStrategy } from '@angular/core';
import { Router, RouterOutlet, RouterLink } from '@angular/router';
import { QuizService } from '../../core/services/quiz.service';
import { ProgressComponent } from '../components/progress.component';
import { finalize } from 'rxjs/operators';



@Component({
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, ProgressComponent],
  template: `
    <div class="shell" *ngIf="loaded">
      <header class="topbar">
        <div class="title">{{ title }}</div>
        <a class="link" routerLink="/pick">Mudar</a>
      </header>

      <app-progress></app-progress>

      <main class="content">
        <router-outlet />
      </main>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: [`
    .shell { min-height: 100vh; background: #0b0f14; color: #e6edf3; }
    .topbar { display:flex; align-items:center; justify-content:space-between; padding:16px 20px; border-bottom:1px solid #1f2937; }
    .title { font-weight:700; font-size:18px; }
    .link { color:#9bd; text-decoration:none; }
    .content { padding: 18px 20px; max-width: 980px; margin: 0 auto; }
  `]
})
export class QuizShellPage {
  title = 'Quiz';
  loaded = false;

  constructor(private quizSvc: QuizService, private router: Router) {}

  ngOnInit() {
    if (!this.quizSvc.hasQuiz()) {
      this.router.navigate(['/pick']);
      return;
    }
    this.title = this.quizSvc.getQuiz().title;
    this.loaded = true;
  }
}
