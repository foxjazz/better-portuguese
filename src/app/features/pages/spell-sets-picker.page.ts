import { Component, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

import { Quiz } from '../../core/models/quiz.models';
import { QuizService } from '../../core/services/quiz.service';

@Component({
  selector: 'app-spell-sets-picker',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="wrap">
      <h1 class="h">Spelling Tests</h1>
      <p class="s">Portuguese Spelling Exercises - Individual Sets</p>

      <div *ngIf="loading()" class="card loading">Loading…</div>

      <div *ngIf="error() && !loading()" class="card error">
        Error loading spelling sets.
      </div>

      <div *ngIf="!loading() && !error()" class="filter-section">
        <div class="filter-box">
          <h3>Filter by Tense</h3>
          <div class="checkbox-group">
            <label class="checkbox" *ngFor="let tense of availableTenses()">
              <input 
                type="checkbox" 
                [(ngModel)]="selectedTenses[tense]"
                (change)="updateFilteredQuizzes()"
              />
              <span>{{ tense }}</span>
            </label>
          </div>
        </div>
      </div>

      <div class="grid" *ngIf="!loading() && !error()">
        <button
          type="button"
          class="card quiz"
          *ngFor="let q of filteredQuizzes()"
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
    
    .filter-section { margin-bottom: 20px; }
    .filter-box { 
      padding: 14px 16px; 
      border-radius: 16px; 
      border: 1px solid #1f2937; 
      background: #0f1623; 
    }
    .filter-box h3 { 
      margin: 0 0 12px; 
      font-size: 14px; 
      color: #a8b3cf; 
      font-weight: 600;
    }
    .checkbox-group { 
      display: flex; 
      flex-wrap: wrap; 
      gap: 12px; 
    }
    .checkbox { 
      display: flex; 
      align-items: center; 
      gap: 6px; 
      cursor: pointer; 
      user-select: none;
      font-size: 14px;
      color: #e6edf3;
    }
    .checkbox input { 
      cursor: pointer; 
      accent-color: #3b82f6;
    }
    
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
export class SpellSetsPickerPage implements OnInit {
  quizzes = signal<Quiz[]>([]);
  filteredQuizzesSignal = signal<Quiz[]>([]);
  loading = signal(true);
  error = signal(false);
  availableTenses = signal<string[]>([]);
  selectedTenses: Record<string, boolean> = {};

  constructor(
    private http: HttpClient,
    private router: Router,
    private quizSvc: QuizService
  ) {}

  ngOnInit(): void {
    // Load all 19 spell set files (or up to 19, whichever exist)
    const setNumbers = Array.from({ length: 19 }, (_, i) => i + 1);
    const requests = setNumbers.map(n => 
      this.http.get<any>(`/quizzes/spell-set${n}.json`).pipe(
        catchError(() => of(null)) // Return null for missing files
      )
    );

    forkJoin(requests).subscribe({
      next: (responses) => {
        console.log('Loaded spell sets:', responses);
        // Transform array format to Quiz objects, filtering out nulls (missing files)
        const quizzes = responses
          .map((questions, idx) => {
            if (!questions) return null; // Skip missing files
            return {
              id: `spell-set${idx + 1}`,
              title: `Spelling Set ${idx + 1}`,
              questions: Array.isArray(questions) ? questions : [questions]
            };
          })
          .filter((q): q is Quiz => q !== null && q.questions && q.questions.length > 0);
        
        console.log('Transformed quizzes:', quizzes);
        this.quizzes.set(quizzes);

        // Extract unique tenses from all quizzes
        const tensesSet = new Set<string>();
        quizzes.forEach(quiz => {
          quiz.questions.forEach(q => {
            const prompt = String((q as any).prompt ?? '').toLowerCase();
            if (prompt.includes('present')) tensesSet.add('Present');
            if (prompt.includes('past')) tensesSet.add('Past');
            if (prompt.includes('preterite')) tensesSet.add('Preterite');
            if (prompt.includes('imperfect')) tensesSet.add('Imperfect');
            if (prompt.includes('conditional')) tensesSet.add('Conditional');
            if (prompt.includes('future')) tensesSet.add('Future');
            if (prompt.includes('pluperfect')) tensesSet.add('Pluperfect');
            if (prompt.includes('progressive')) tensesSet.add('Progressive');
          });
        });

        const tenseArray = Array.from(tensesSet).sort();
        this.availableTenses.set(tenseArray);

        // Initialize all tenses as selected
        tenseArray.forEach(t => {
          this.selectedTenses[t] = true;
        });

        this.updateFilteredQuizzes();
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Failed to load spell sets:', err);
        this.error.set(true);
        this.loading.set(false);
      },
    });
  }

  filteredQuizzes(): Quiz[] {
    const selectedTenseArray = Object.keys(this.selectedTenses).filter(
      t => this.selectedTenses[t]
    );

    if (selectedTenseArray.length === 0) {
      return this.quizzes();
    }

    return this.quizzes().map(quiz => ({
      ...quiz,
      questions: quiz.questions.filter(q => {
        const prompt = String((q as any).prompt ?? '').toLowerCase();
        return selectedTenseArray.some(tense =>
          prompt.includes(tense.toLowerCase())
        );
      })
    })).filter(q => q.questions.length > 0);
  }

  updateFilteredQuizzes() {
    this.filteredQuizzesSignal.set(this.filteredQuizzes());
  }

  selectQuiz(q: Quiz) {
    this.quizSvc.loadQuiz(q);
    this.router.navigate(['/quiz/q/0']);
  }

  goBack() {
    this.router.navigate(['/pick']);
  }
}
