import { Component, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { QuizService } from '../../core/services/quiz.service';
import { MatchQuestion, MatchItem } from '../../core/models/quiz.models';

interface PositionalWord {
  pt: string;
  en: string;
  example?: string;
  category?: string;
}

@Component({
  selector: 'app-positional-match-picker',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="wrap">
      <h1 class="h">Match Positional Words</h1>
      <p class="s">Practice matching Portuguese positional words with their English meanings</p>

      <div *ngIf="loading()" class="card loading">Loading words…</div>
      <div *ngIf="error()" class="card error">Error loading words. Please try again.</div>

      <div *ngIf="!loading() && !error()" class="config">
        <!-- Question Count -->
        <div class="section">
          <h3>Questions</h3>
          <div class="slider-container">
            <input 
              type="range" 
              min="1" 
              max="10" 
              step="1"
              [(ngModel)]="questionCount"
              class="slider"
            />
            <span class="count">{{ questionCount }}</span>
          </div>
        </div>

        <!-- Pairs per Question -->
        <div class="section">
          <h3>Pairs per Question</h3>
          <div class="slider-container">
            <input 
              type="range" 
              min="1" 
              max="10" 
              step="1"
              [(ngModel)]="pairCount"
              class="slider"
            />
            <span class="count">{{ pairCount }}</span>
          </div>
        </div>

        <!-- Info Display -->
        <div class="info" [class.warn]="wordCount() < 3">
          <p><strong>{{ wordCount() }}</strong> words available</p>
          <p style="margin-top: 8px; font-size: 13px;">Total needed: <strong>{{ pairCount * questionCount }}</strong> words</p>
          <p class="warn-text" *ngIf="wordCount() < (pairCount * questionCount)">Not enough words for this combination.</p>
        </div>

        <!-- Start Button -->
        <div class="actions" *ngIf="canStart()">
          <button 
            (click)="startPractice()" 
            class="startBtn"
          >
            Start Matching Practice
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
      max-width: 900px; 
      margin: 0 auto; 
      color: #e6edf3; 
    }
    .h { 
      font-size: 26px; 
      margin: 0 0 6px; 
      font-weight: 700;
    }
    .s { 
      margin: 0 0 16px; 
      color: #a8b3cf; 
      font-size: 14px;
    }
    .config {
      display: flex;
      flex-direction: column;
      gap: 20px;
      margin-bottom: 20px;
    }
    .section {
      background: #111827;
      border: 1px solid #1f2937;
      border-radius: 12px;
      padding: 16px;
    }
    .section h3 {
      margin: 0 0 12px;
      font-size: 14px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: #60a5fa;
    }
    .slider-container {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .slider {
      flex: 1;
      height: 6px;
      cursor: pointer;
    }
    .count {
      font-weight: 700;
      min-width: 30px;
      text-align: right;
      color: #60a5fa;
    }
    .info {
      background: rgba(59, 130, 246, 0.1);
      border: 1px solid #3b82f6;
      border-radius: 8px;
      padding: 12px;
      font-size: 13px;
      color: #60a5fa;
    }
    .info.warn {
      background: rgba(217, 119, 6, 0.2);
      border-color: #d97706;
      color: #f59e0b;
    }
    .warn-text {
      color: #f97316;
      margin-top: 8px !important;
    }
    .actions {
      display: flex;
      justify-content: center;
      margin-top: 20px;
    }
    .startBtn {
      padding: 12px 32px;
      background: #3b82f6;
      border: none;
      border-radius: 8px;
      color: white;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s;
      font-size: 16px;
    }
    .startBtn:hover {
      background: #2563eb;
      transform: translateY(-2px);
    }
    .loading, .error {
      color: #a8b3cf;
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
      font-weight: 600;
    }
    .back button:hover {
      border-color: #334155;
      background: #1f2937;
    }
  `]
})
export class PositionalMatchPickerPage implements OnInit {
  allWords: PositionalWord[] = [];
  questionCount = 3;
  pairCount = 5;
  wordCount = signal(0);
  
  loading = signal(true);
  error = signal(false);

  constructor(
    private http: HttpClient,
    private router: Router,
    private quizSvc: QuizService
  ) {}

  ngOnInit(): void {
    this.http.get<PositionalWord[]>('/dictionary/positional.json').subscribe({
      next: (words) => {
        this.allWords = words || [];
        this.wordCount.set(this.allWords.length);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Failed to load positional words:', err);
        this.error.set(true);
        this.loading.set(false);
      }
    });
  }

  canStart(): boolean {
    return this.wordCount() >= (this.pairCount * this.questionCount);
  }

  startPractice(): void {
    const quiz = this.generateMatchQuiz(this.allWords, this.pairCount, this.questionCount);
    this.quizSvc.loadQuiz(quiz);
    this.router.navigateByUrl('/quiz/q/0');
  }

  private generateMatchQuiz(words: PositionalWord[], pairCount: number, questionCount: number): any {
    const questions: MatchQuestion[] = [];
    const totalNeeded = pairCount * questionCount;
    const shuffled = this.shuffleArray([...words]).slice(0, totalNeeded);

    for (let q = 0; q < questionCount; q++) {
      const start = q * pairCount;
      const end = start + pairCount;
      const questionWords = shuffled.slice(start, end);

      const left: MatchItem[] = questionWords.map((w, i) => ({
        id: `pt-${i}`,
        text: w.pt
      }));

      // Create right items with original indices tracked
      const rightUnshuffled = questionWords.map((w, i) => ({
        originalIndex: i,
        text: w.en
      }));

      const rightShuffled = this.shuffleArray(rightUnshuffled);
      
      // Assign new IDs based on shuffled position
      const right: MatchItem[] = rightShuffled.map((item, i) => ({
        id: `en-${i}`,
        text: item.text
      }));

      // Create correct pairs mapping: leftId -> rightId (shuffled position)
      const correctPairs: Record<string, string> = {};
      rightShuffled.forEach((item: any, i: number) => {
        const leftId = `pt-${item.originalIndex}`;
        const rightId = `en-${i}`;
        correctPairs[leftId] = rightId;
      });

      const question: MatchQuestion = {
        id: `positional-match-${String(q + 1).padStart(3, '0')}`,
        type: 'match',
        prompt: `Match the Portuguese words with their English translations`,
        left,
        right,
        correctPairs
      };

      questions.push(question);
    }

    return {
      id: `positional-match-${Date.now()}`,
      title: `Positional Words Matching`,
      questions
    };
  }

  private shuffleArray<T>(arr: T[]): T[] {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  goBack(): void {
    this.router.navigate(['/pick']);
  }
}
