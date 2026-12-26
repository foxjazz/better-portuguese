import { Component, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';

import { Quiz } from '../../core/models/quiz.models';
import { QuizService } from '../../core/services/quiz.service';

@Component({
  selector: 'app-match-verb-picker',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="wrap">
      <h1 class="h">Match Verbs</h1>
      <p class="s">Portuguese Verb Matching Exercises</p>

      <div *ngIf="loading()" class="card loading">Loading…</div>

      <div *ngIf="error() && !loading()" class="card error">
        Error loading verb sets.
      </div>

      <div class="grid" *ngIf="!loading() && !error()">
        <button
          type="button"
          class="card quiz"
          *ngFor="let q of quizzes()"
          (click)="selectQuiz(q)"
        >
          <div class="title">{{ q.title }}</div>
          <div class="meta">{{ q.questions.length }} questions</div>
        </button>
      </div>

      <div class="back">
        <button (click)="goBack()">Back to Quizzes</button>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: [`
    .wrap { padding: 22px; max-width: 980px; margin: 0 auto; color: #e6edf3; }
    .h { font-size: 26px; margin: 0 0 6px; }
    .s { margin: 0 0 16px; color: #a8b3cf; }
    .grid { display: grid; gap: 12px; margin-bottom: 20px; }
    .card { text-align: left; padding: 14px 16px; border-radius: 16px; border: 1px solid #1f2937; background: #0f1623; color: #e6edf3; }
    .quiz { cursor: pointer; }
    .quiz:hover { border-color: #334155; }
    .title { font-weight: 800; font-size: 16px; margin-bottom: 6px; }
    .meta { color: #a8b3cf; font-size: 13px; }
    .loading, .error { color: #a8b3cf; }
    .back { text-align: center; }
    .back button { padding: 10px 20px; border-radius: 12px; border: 1px solid #1f2937; background: #111827; color: #e6edf3; cursor: pointer; }
    .back button:hover { border-color: #334155; }
  `]
})
export class MatchVerbPickerPage implements OnInit {
  quizzes = signal<Quiz[]>([]);
  loading = signal(true);
  error = signal(false);

  constructor(
    private http: HttpClient,
    private router: Router,
    private quizSvc: QuizService
  ) {}

  ngOnInit(): void {
    this.http.get<Quiz[]>('/quizzes/verbs.json').subscribe({
      next: (quizzes) => {
        console.log('Loaded verb sets:', quizzes);
        this.quizzes.set(quizzes);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Failed to load verb sets:', err);
        this.error.set(true);
        this.loading.set(false);
      },
    });
  }

  selectQuiz(quiz: Quiz): void {
    this.quizSvc.loadQuiz(quiz);
    this.router.navigateByUrl('/quiz/q/0');
  }

  goBack(): void {
    this.router.navigateByUrl('/pick');
  }
}
