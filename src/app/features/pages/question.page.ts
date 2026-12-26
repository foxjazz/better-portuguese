import {CommonModule} from '@angular/common';
import { Component, computed, signal, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { QuizService } from '../../core/services/quiz.service';
import { McqQuestionComponent } from '../components/mcq-question.component';
import { MatchQuestionComponent } from '../components/match-question.component';
import { SpellWordComponent } from '../components/spell-word.component';
import { Question } from '../../core/models/quiz.models';

@Component({
  standalone: true,
  imports: [McqQuestionComponent, MatchQuestionComponent, SpellWordComponent, CommonModule],
  template: `
    <div class="qwrap" *ngIf="question">
      <div class="prompt">{{ question.prompt }}</div>

      <app-mcq-question
        *ngIf="question.type === 'mcq'"
        [question]="question"
        (answered)="onAnswered($event)">
      </app-mcq-question>

      <app-match-question
        *ngIf="question.type === 'match'"
        [question]="question"
        (answered)="onAnswered($event)"
        (restart)="restartPractice()">
      </app-match-question>

      <app-spell-word
        *ngIf="question.type === 'spell'"
        [question]="question"
        (answered)="onAnswered($event)"
        (goPrevious)="prev()"
        (goNext)="next()">
      </app-spell-word>

      <div class="nav">
        <button (click)="prev()" [disabled]="index() === 0">◀ Previous</button>
        <button (click)="next()" [disabled]="!canGoNext()">Next ▶</button>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: [`
    .prompt { font-size: 20px; font-weight: 700; margin: 14px 0 16px; }
    .nav { display:flex; justify-content:space-between; margin-top: 18px; }
    button { background:#111827; border:1px solid #1f2937; color:#e6edf3; padding:10px 14px; border-radius:12px; cursor:pointer; }
    button:disabled { opacity:.4; cursor:not-allowed; }
  `]
})
export class QuestionPage {
  index = signal(0);
  question: Question | null = null;
  answered = signal(false);

  constructor(private route: ActivatedRoute, private router: Router, private quizSvc: QuizService) {
    this.route.paramMap.subscribe(pm => {
      if (!this.quizSvc.hasQuiz()) {
        this.router.navigate(['/pick']);
        return;
      }

      const idx = Number(pm.get('index') ?? 0);
      const total = this.quizSvc.questionCount();

      if (Number.isNaN(idx) || idx < 0 || idx >= total) {
        this.router.navigate([total > 0 ? '/quiz/results' : '/pick']);
        return;
      }

      this.index.set(idx);
      const q = this.quizSvc.getQuestion(idx);

      if (!q) {
        this.router.navigate([total > 0 ? '/quiz/results' : '/pick']);
        return;
      }

      this.question = q;
      this.answered.set(!!this.quizSvc.getAnswer(this.question.id));
    });
  }

  onAnswered(_ans: any) {
    this.answered.set(true);
    // Auto-advance to next question after a short delay
    setTimeout(() => this.next(), 500);
  }

  canGoNext() {
    return this.answered();
  }

  prev() {
    const i = this.index();
    if (i > 0) this.router.navigate(['/quiz/q', i - 1]);
  }

  next() {
    const i = this.index();
    const last = this.quizSvc.questionCount() - 1;
    if (i < last) this.router.navigate(['/quiz/q', i + 1]);
    else this.router.navigate(['/quiz/results']);
  }

  restartPractice() {
    // Navigate back to the appropriate picker page based on quiz type
    const quiz = this.quizSvc.getQuiz();
    if (quiz.id.startsWith('match-nouns')) {
      this.router.navigate(['/match-nouns']);
    } else {
      this.router.navigate(['/pick']);
    }
  }
}
