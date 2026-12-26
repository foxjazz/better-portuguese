import { Component, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { QuizService } from '../../core/services/quiz.service';

interface PositionalWord {
    pt: string;
    en: string;
    example?: string;
    category?: string;
}

@Component({
    standalone: true,
    selector: 'app-spell-positional-words',
    imports: [CommonModule, FormsModule],
    template: `
    <div class="wrap">
      <h1 class="h">Spell Positional Words</h1>
      <p class="s">Practice spelling Portuguese positional words</p>

      <div *ngIf="loading()" class="card loading">Loading positional words…</div>
      <div *ngIf="error()" class="card error">Error loading positional words. Please try again.</div>

      <div *ngIf="!loading() && !error()" class="config">
        <!-- Number of Questions -->
        <div class="section">
          <h3>Number of Questions</h3>
          <div class="slider-container">
            <input 
              type="range" 
              min="5" 
              max="40" 
              step="5"
              [(ngModel)]="questionCount"
              class="slider"
            />
            <span class="count">{{ questionCount }}</span>
          </div>
        </div>

        <!-- Info Display -->
        <div class="info" *ngIf="wordCount() > 0">
          <p><strong>{{ wordCount() }}</strong> positional words available</p>
        </div>

        <!-- Start Button -->
        <div class="actions">
          <button 
            (click)="startPractice()" 
            [disabled]="!canStart()"
            class="startBtn"
          >
            Start Practice Session
          </button>
        </div>
      </div>

      <div class="back">
        <button (click)="goBack()">← Back to Quizzes</button>
      </div>
    </div>
  `,
    changeDetection: ChangeDetectionStrategy.Eager,
    styles: [`
    .wrap { 
      padding: 22px; 
      max-width: 800px; 
      margin: 0 auto; 
      color: #e6edf3; 
    }
    
    .h { 
      font-size: 26px; 
      margin: 0 0 6px; 
      font-weight: 700;
    }
    
    .s { 
      margin: 0 0 24px; 
      color: #a8b3cf; 
      font-size: 16px;
    }
    
    .card { 
      text-align: center; 
      padding: 20px; 
      border-radius: 16px; 
      border: 1px solid #1f2937; 
      background: #0f1623; 
      color: #a8b3cf; 
      margin-bottom: 20px;
    }
    
    .config {
      background: #0f1623;
      border: 1px solid #1f2937;
      border-radius: 16px;
      padding: 24px;
      margin-bottom: 20px;
    }
    
    .section {
      margin-bottom: 24px;
    }
    
    .section h3 {
      font-size: 16px;
      font-weight: 600;
      margin: 0 0 12px;
      color: #e6edf3;
    }
    
    .slider-container {
      display: flex;
      align-items: center;
      gap: 16px;
    }
    
    .slider {
      flex: 1;
      height: 6px;
      border-radius: 3px;
      background: #1f2937;
      outline: none;
      -webkit-appearance: none;
    }
    
    .slider::-webkit-slider-thumb {
      -webkit-appearance: none;
      appearance: none;
      width: 20px;
      height: 20px;
      border-radius: 50%;
      background: #3b82f6;
      cursor: pointer;
    }
    
    .slider::-moz-range-thumb {
      width: 20px;
      height: 20px;
      border-radius: 50%;
      background: #3b82f6;
      cursor: pointer;
      border: none;
    }
    
    .count {
      font-size: 18px;
      font-weight: 600;
      color: #3b82f6;
      min-width: 40px;
      text-align: right;
    }

    .info {
      background: rgba(16, 185, 129, 0.1);
      border: 1px solid rgba(16, 185, 129, 0.3);
      border-radius: 8px;
      padding: 16px;
      margin-bottom: 16px;
    }

    .info p {
      margin: 0;
      color: #10b981;
      font-size: 14px;
      text-align: center;
    }
    
    .actions {
      margin-top: 24px;
      padding-top: 24px;
      border-top: 1px solid #1f2937;
    }
    
    .startBtn {
      width: 100%;
      padding: 16px;
      border-radius: 12px;
      border: none;
      background: #10b981;
      color: #fff;
      font-weight: 700;
      font-size: 16px;
      cursor: pointer;
      transition: all 0.2s;
      box-shadow: 0 4px 6px rgba(16, 185, 129, 0.2);
    }
    
    .startBtn:hover:not(:disabled) {
      background: #059669;
      box-shadow: 0 6px 8px rgba(16, 185, 129, 0.3);
      transform: translateY(-1px);
    }
    
    .startBtn:disabled {
      opacity: 0.4;
      cursor: not-allowed;
      box-shadow: none;
    }
    
    .back { 
      text-align: center; 
    }
    
    .back button { 
      padding: 10px 20px; 
      border-radius: 12px; 
      border: 1px solid #1f2937; 
      background: #111827; 
      color: #e6edf3; 
      cursor: pointer; 
      transition: all 0.2s;
    }
    
    .back button:hover { 
      border-color: #334155; 
      background: #1f2937;
    }
  `]
})
export class SpellPositionalWordsComponent implements OnInit {
    questionCount = 20;
    loading = signal(true);
    error = signal(false);
    wordCount = signal(0);

    private allWords: PositionalWord[] = [];

    constructor(
        private http: HttpClient,
        private quizService: QuizService,
        private router: Router
    ) { }

    ngOnInit() {
        this.loadWords();
    }

    private loadWords() {
        this.loading.set(true);
        this.error.set(false);

        this.http.get<PositionalWord[]>('/dictionary/positional.json').subscribe({
            next: (words) => {
                this.allWords = words;
                this.wordCount.set(words.length);
                this.loading.set(false);
                console.log('Loaded positional words:', words.length);
            },
            error: (err) => {
                console.error('Failed to load positional words:', err);
                this.error.set(true);
                this.loading.set(false);
            }
        });
    }

    canStart(): boolean {
        return this.wordCount() > 0;
    }

    startPractice() {
        if (!this.canStart()) return;

        const quiz = this.generateQuiz(this.allWords);
        this.quizService.loadQuiz(quiz);
        this.router.navigate(['/quiz/q/0']);
    }

    private generateQuiz(words: PositionalWord[]) {
        const questions: any[] = [];
        const usedIndices = new Set<number>();

        let attempts = 0;
        const maxAttempts = this.questionCount * 20;

        while (questions.length < this.questionCount && attempts < maxAttempts) {
            attempts++;

            const idx = Math.floor(Math.random() * words.length);
            if (usedIndices.has(idx)) continue;

            usedIndices.add(idx);

            const word = words[idx];

            const question = {
                id: `positional-spell-${questions.length}`,
                type: 'spell' as const,
                prompt: word.example ? `${word.en} - ${word.example}` : word.en,
                answer: word.pt
            };

            questions.push(question);
        }

        // Shuffle questions
        this.shuffleArray(questions);

        return {
            id: 'spell-positional-words',
            title: `Spell Positional Words (${questions.length} questions)`,
            questions
        };
    }

    private shuffleArray<T>(array: T[]): void {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
    }

    goBack() {
        this.router.navigate(['/pick']);
    }
}
