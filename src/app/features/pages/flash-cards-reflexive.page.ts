import { Component, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';

type Phrase = {
  id: string;
  en: string;
  pt: string;
  words?: Array<{ en: string; pt: string }>;
};

@Component({
  selector: 'app-flash-cards-reflexive',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="wrap">
      <h1 class="h">Flash Cards - Reflexive Verbs</h1>
      <p class="s">Practice Portuguese reflexive verb phrases with interactive flash cards</p>

      <div *ngIf="loading()" class="card loading">Loading phrases…</div>
      <div *ngIf="error()" class="card error">Error loading phrases. Please try again.</div>

      <div *ngIf="!loading() && !error() && currentPhrase()" class="flash-card-container">
        <div class="progress">Card {{ currentIndex() + 1 }} of {{ totalPhrases() }}</div>
        
        <div class="flash-card" [class.flipped]="isFlipped()" (click)="flipCard()">
          <div class="card-inner">
            <div class="card-front">
              <div class="lang-label">English</div>
              <div class="phrase-text">{{ currentPhrase().en }}</div>
              <div class="hint">Click to reveal Portuguese</div>
            </div>
            <div class="card-back">
              <div class="lang-label">Portuguese</div>
              <div class="phrase-text">{{ currentPhrase().pt }}</div>
              <div class="words-list" *ngIf="currentPhrase().words && currentPhrase().words!.length > 0">
                <div class="words-title">Key Words:</div>
                <div class="word-pair" *ngFor="let word of currentPhrase().words">
                  <span class="word-en">{{ word.en }}</span>
                  <span class="word-arrow">→</span>
                  <span class="word-pt">{{ word.pt }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="controls">
          <button class="control-btn" (click)="previousCard()" [disabled]="currentIndex() === 0">
            ← Previous
          </button>
          <button class="control-btn shuffle-btn" (click)="shuffleCards()">
            🔀 Shuffle
          </button>
          <button class="control-btn" (click)="nextCard()" [disabled]="currentIndex() === totalPhrases() - 1">
            Next →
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
      min-height: 100vh;
    }
    
    .h {
      font-size: 26px;
      margin: 0 0 6px;
      font-weight: 700;
      text-align: center;
    }
    
    .s {
      margin: 0 0 24px;
      color: #a8b3cf;
      font-size: 16px;
      text-align: center;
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
    
    .flash-card-container {
      display: flex;
      flex-direction: column;
      gap: 24px;
      margin-bottom: 20px;
    }
    
    .progress {
      text-align: center;
      color: #a8b3cf;
      font-size: 14px;
      font-weight: 600;
    }
    
    .flash-card {
      perspective: 1000px;
      cursor: pointer;
      height: 400px;
      position: relative;
    }
    
    .card-inner {
      position: relative;
      width: 100%;
      height: 100%;
      text-align: center;
      transition: transform 0.6s;
      transform-style: preserve-3d;
    }
    
    .flash-card.flipped .card-inner {
      transform: rotateY(180deg);
    }
    
    .card-front,
    .card-back {
      position: absolute;
      width: 100%;
      height: 100%;
      backface-visibility: hidden;
      border-radius: 16px;
      border: 2px solid #3b82f6;
      background: linear-gradient(135deg, #0f1623 0%, #1a2332 100%);
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      padding: 32px;
      box-shadow: 0 8px 16px rgba(0, 0, 0, 0.3);
    }
    
    .card-back {
      transform: rotateY(180deg);
      border-color: #10b981;
      background: linear-gradient(135deg, #0f1623 0%, #1a2f23 100%);
    }
    
    .lang-label {
      position: absolute;
      top: 16px;
      left: 16px;
      font-size: 12px;
      font-weight: 600;
      text-transform: uppercase;
      color: #64748b;
      letter-spacing: 1px;
    }
    
    .phrase-text {
      font-size: 24px;
      font-weight: 600;
      color: #e6edf3;
      line-height: 1.4;
      margin-bottom: 16px;
    }
    
    .hint {
      font-size: 14px;
      color: #64748b;
      font-style: italic;
    }
    
    .words-list {
      margin-top: 24px;
      padding-top: 24px;
      border-top: 1px solid rgba(100, 116, 139, 0.3);
      width: 100%;
    }
    
    .words-title {
      font-size: 12px;
      font-weight: 600;
      color: #10b981;
      text-transform: uppercase;
      letter-spacing: 1px;
      margin-bottom: 12px;
    }
    
    .word-pair {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      margin-bottom: 8px;
      font-size: 14px;
    }
    
    .word-en {
      color: #a8b3cf;
    }
    
    .word-arrow {
      color: #64748b;
      font-size: 12px;
    }
    
    .word-pt {
      color: #10b981;
      font-weight: 600;
    }
    
    .controls {
      display: flex;
      justify-content: center;
      gap: 12px;
      flex-wrap: wrap;
    }
    
    .control-btn {
      padding: 12px 24px;
      border-radius: 12px;
      border: 1px solid #3b82f6;
      background: #0f1623;
      color: #3b82f6;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s;
      font-size: 14px;
    }
    
    .control-btn:hover:not(:disabled) {
      background: #3b82f6;
      color: #fff;
      transform: translateY(-2px);
      box-shadow: 0 4px 8px rgba(59, 130, 246, 0.3);
    }
    
    .control-btn:disabled {
      opacity: 0.3;
      cursor: not-allowed;
    }
    
    .shuffle-btn {
      border-color: #10b981;
      color: #10b981;
    }
    
    .shuffle-btn:hover {
      background: #10b981;
      color: #fff;
    }
    
    .back {
      text-align: center;
      margin-top: 32px;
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
    
    @media (max-width: 640px) {
      .flash-card {
        height: 350px;
      }
      
      .phrase-text {
        font-size: 20px;
      }
      
      .card-front,
      .card-back {
        padding: 24px;
      }
    }
  `]
})
export class FlashCardsReflexivePage implements OnInit {
  allPhrases: Phrase[] = [];
  shuffledPhrases: Phrase[] = [];
  currentIndex = signal(0);
  isFlipped = signal(false);
  loading = signal(true);
  error = signal(false);

  constructor(
    private http: HttpClient,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.http.get<Phrase[]>('/phrases/phraseReflesive.json').subscribe({
      next: (phrases) => {
        this.allPhrases = phrases || [];
        this.shuffledPhrases = this.shuffleArray([...this.allPhrases]);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Failed to load reflexive phrases:', err);
        this.error.set(true);
        this.loading.set(false);
      }
    });
  }

  currentPhrase = () => this.shuffledPhrases[this.currentIndex()];
  totalPhrases = () => this.shuffledPhrases.length;

  flipCard(): void {
    this.isFlipped.set(!this.isFlipped());
  }

  nextCard(): void {
    if (this.currentIndex() < this.totalPhrases() - 1) {
      this.currentIndex.set(this.currentIndex() + 1);
      this.isFlipped.set(false);
    }
  }

  previousCard(): void {
    if (this.currentIndex() > 0) {
      this.currentIndex.set(this.currentIndex() - 1);
      this.isFlipped.set(false);
    }
  }

  shuffleCards(): void {
    this.shuffledPhrases = this.shuffleArray([...this.allPhrases]);
    this.currentIndex.set(0);
    this.isFlipped.set(false);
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
