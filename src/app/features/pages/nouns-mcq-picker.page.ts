import { Component, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';

import { Quiz } from '../../core/models/quiz.models';
import { QuizService } from '../../core/services/quiz.service';

type NounEntry = {
  pt: string;
  en: string;
  example?: string;
  examplePt?: string;
  category?: string;
};

type Direction = 'pt-en' | 'en-pt';

@Component({
  selector: 'app-nouns-mcq-picker',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="wrap">
      <h1 class="h">Nouns MCQ Quiz</h1>
      <p class="s">Learn Portuguese nouns with multiple choice questions</p>

      <div *ngIf="loading()" class="card loading">Loading…</div>

      <div *ngIf="error() && !loading()" class="card error">
        Error loading quiz.
      </div>

      <div *ngIf="!loading() && !error()" class="picker-section">
        <div class="direction-grid">
          <button
            type="button"
            class="card direction"
            *ngFor="let dir of directions"
            [class.selected]="selectedDirection() === dir"
            (click)="selectDirection(dir)"
          >
            <div class="title">{{ directionLabel(dir) }}</div>
          </button>
        </div>

        <div class="count-section" *ngIf="selectedDirection()">
          <label>Number of Questions:</label>
          <input
            type="range"
            min="10"
            max="40"
            step="5"
            [(ngModel)]="questionCount"
            (change)="onCountChange()"
            class="slider"
          />
          <div class="count-display">{{ questionCount }} questions</div>
        </div>

        <div class="start-section" *ngIf="selectedDirection()">
          <button type="button" class="start-btn" (click)="startQuiz()">
            Start Quiz
          </button>
        </div>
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
    .picker-section { margin-bottom: 20px; }
    .direction-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 20px; }
    .card { text-align: left; padding: 14px 16px; border-radius: 16px; border: 1px solid #1f2937; background: #0f1623; color: #e6edf3; }
    .direction { cursor: pointer; text-align: center; }
    .direction:hover { border-color: #334155; }
    .direction.selected { border-color: #3b82f6; background: #1e3a8a; }
    .title { font-weight: 800; font-size: 16px; }
    .count-section { margin-bottom: 20px; padding: 16px; border-radius: 16px; border: 1px solid #1f2937; background: #0f1623; }
    .count-section label { display: block; margin-bottom: 12px; font-weight: 600; }
    .slider { width: 100%; cursor: pointer; }
    .count-display { text-align: center; margin-top: 12px; font-size: 18px; font-weight: 600; color: #3b82f6; }
    .start-section { text-align: center; }
    .start-btn { padding: 12px 32px; border-radius: 12px; border: none; background: #3b82f6; color: white; font-weight: 600; cursor: pointer; font-size: 16px; }
    .start-btn:hover { background: #2563eb; }
    .loading, .error { color: #a8b3cf; }
    .back { text-align: center; margin-top: 20px; }
    .back button { padding: 10px 20px; border-radius: 12px; border: 1px solid #1f2937; background: #111827; color: #e6edf3; cursor: pointer; }
    .back button:hover { border-color: #334155; }
  `]
})
export class NounsMcqPickerPage implements OnInit {
  selectedDirection = signal<Direction | null>(null);
  questionCount = 15;
  loading = signal(true);
  error = signal(false);

  directions: Direction[] = ['pt-en', 'en-pt'];
  private entries: NounEntry[] = [];

  constructor(
    private http: HttpClient,
    private router: Router,
    private quizSvc: QuizService
  ) {}

  ngOnInit(): void {
    forkJoin([
      this.http.get<any>('/dictionary/common-nouns.json'),
      this.http.get<NounEntry[]>('/dictionary/food.json'),
      this.http.get<NounEntry[]>('/dictionary/kitchen ware.json')
    ]).subscribe({
      next: ([commonNouns, food, kitchenWare]) => {
        // Combine all nouns
        const allNouns: NounEntry[] = [];

        // Process common-nouns (object with categories)
        if (commonNouns && typeof commonNouns === 'object' && !Array.isArray(commonNouns)) {
          for (const [category, items] of Object.entries(commonNouns)) {
            if (Array.isArray(items)) {
              allNouns.push(...(items as NounEntry[]));
            }
          }
        }

        // Process food (array)
        if (Array.isArray(food)) {
          allNouns.push(...food);
        }

        // Process kitchen ware (array)
        if (Array.isArray(kitchenWare)) {
          allNouns.push(...kitchenWare);
        }

        this.entries = allNouns || [];
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Failed to load nouns data:', err);
        this.error.set(true);
        this.loading.set(false);
      },
    });
  }

  selectDirection(dir: Direction): void {
    this.selectedDirection.set(dir);
  }

  onCountChange(): void {
    // Sync with slider
  }

  directionLabel(dir: Direction): string {
    return dir === 'pt-en' ? 'PT → EN' : 'EN → PT';
  }

  startQuiz(): void {
    const direction = this.selectedDirection();
    if (!direction) return;

    const allQuestions = this.buildAllQuestions(direction);
    const shuffledQuestions = this.shuffle(allQuestions);
    const selectedQuestions = shuffledQuestions.slice(0, this.questionCount);

    const quiz: Quiz = {
      id: `nouns-mcq-${direction}-${Date.now()}`,
      title: `Nouns MCQ — ${this.directionLabel(direction)}`,
      questions: selectedQuestions,
    };

    this.quizSvc.loadQuiz(quiz);
    this.router.navigate(['/quiz/q/0']);
  }

  goBack(): void {
    this.router.navigate(['/pick']);
  }

  private buildAllQuestions(direction: Direction): Quiz['questions'] {
    const isPtToEn = direction === 'pt-en';
    const poolPt = this.buildPool(this.entries, 'pt');
    const poolEn = this.buildPool(this.entries, 'en');
    const fallbackPool = isPtToEn ? poolEn : poolPt;

    const questions = this.entries.map((entry, index) => {
      const correctText = isPtToEn ? entry.en : entry.pt;
      const choiceTexts = this.pickChoices([correctText], fallbackPool, correctText);
      const shuffled = this.shuffle(choiceTexts);

      const choices = shuffled.map((text, i) => ({ id: `c${i + 1}`, text }));
      const correctChoiceId = choices.find((c) => c.text === correctText)?.id || 'c1';

      const prompt = isPtToEn
        ? `What does '${entry.pt}' mean?`
        : `How do you say '${entry.en}' in Portuguese?`;

      const examples = [entry.example, entry.examplePt].filter(Boolean) as string[];

      return {
        id: `${isPtToEn ? 'nouns-mcq-pt-en' : 'nouns-mcq-en-pt'}-${String(index + 1).padStart(3, '0')}`,
        type: 'mcq',
        prompt,
        choices,
        correctChoiceId,
        examples,
      } as Quiz['questions'][number];
    });

    return questions;
  }

  private buildPool(entries: NounEntry[], side: 'pt' | 'en'): string[] {
    const pool = new Set<string>();
    for (const e of entries) {
      if (side === 'pt') {
        pool.add(e.pt);
      } else {
        pool.add(e.en);
      }
    }
    return Array.from(pool);
  }

  private pickChoices(source: string[], fallbackPool: string[], correctText: string): string[] {
    const unique = Array.from(new Set(source));
    if (!unique.includes(correctText)) unique.unshift(correctText);

    const picks: string[] = [];
    for (const item of unique) {
      if (picks.length >= 4) break;
      picks.push(item);
    }

    if (picks.length < 4) {
      for (const item of fallbackPool) {
        if (picks.length >= 4) break;
        if (!picks.includes(item)) picks.push(item);
      }
    }

    while (picks.length < 4) picks.push(correctText);

    return picks;
  }

  private shuffle<T>(arr: T[]): T[] {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }
}
