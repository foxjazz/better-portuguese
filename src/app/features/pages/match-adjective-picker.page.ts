import { Component, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { QuizService } from '../../core/services/quiz.service';

interface Adjective {
    pt: string;
    en: string;
    category?: string;
}

@Component({
    standalone: true,
    imports: [CommonModule, FormsModule],
    template: `
    <div class="wrap">
      <h1 class="h">Match Adjectives Practice</h1>
      <p class="s">Practice matching Portuguese adjectives with customizable categories</p>

      <div *ngIf="loading()" class="card loading">Loading adjectives…</div>
      <div *ngIf="error()" class="card error">Error loading adjectives. Please try again.</div>

      <div *ngIf="!loading() && !error()" class="config">
        <!-- Categories Filter -->
        <div class="section">
          <div class="section-header">
            <h3>Categories</h3>
            <button (click)="clearAllCategories()" class="clear-btn">Clear All</button>
          </div>
          <div class="checkGroup">
            <label *ngFor="let cat of allCategories" class="checkbox">
              <input 
                type="checkbox" 
                [(ngModel)]="selectedCategories[cat]"
                (change)="updateAdjectiveCount()"
              />
              <span>{{ getCategoryLabel(cat) }} ({{ getCategoryCount(cat) }})</span>
            </label>
          </div>
        </div>

        <!-- Question Count -->
        <div class="section">
          <h3>Questions</h3>
          <div class="slider-container">
            <input 
              type="range" 
              min="1" 
              max="5" 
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
              min="3" 
              max="15" 
              step="1"
              [(ngModel)]="pairCount"
              class="slider"
            />
            <span class="count">{{ pairCount }}</span>
          </div>
        </div>

        <!-- Info Display -->
        <div class="info" *ngIf="adjectiveCount() > 0">
          <p><strong>{{ adjectiveCount() }}</strong> adjectives available</p>
          <p style="margin-top: 8px; font-size: 13px;">Total needed: <strong>{{ pairCount * questionCount }}</strong> adjectives</p>
        </div>

        <!-- Start Button -->
        <div class="actions">
          <button 
            (click)="startPractice()" 
            [disabled]="!canStart()"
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
    
    .checkGroup {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
      gap: 12px;
    }
    
    .checkbox {
      display: flex;
      align-items: center;
      gap: 8px;
      cursor: pointer;
      padding: 8px 12px;
      border-radius: 6px;
      transition: background 0.2s;
      border: 1px solid transparent;
    }
    
    .checkbox:hover {
      background: rgba(59, 130, 246, 0.1);
      border-color: rgba(59, 130, 246, 0.3);
    }
    
    .checkbox input[type="checkbox"] {
      width: 18px;
      height: 18px;
      cursor: pointer;
      accent-color: #3b82f6;
    }
    
    .checkbox span {
      color: #e6edf3;
      font-size: 14px;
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
      background: rgba(59, 130, 246, 0.1);
      border: 1px solid rgba(59, 130, 246, 0.3);
      border-radius: 8px;
      padding: 16px;
      margin-bottom: 16px;
    }

    .info p {
      margin: 0;
      color: #3b82f6;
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
      background: #3b82f6;
      color: #fff;
      font-weight: 700;
      font-size: 16px;
      cursor: pointer;
      transition: all 0.2s;
      box-shadow: 0 4px 6px rgba(59, 130, 246, 0.2);
    }
    
    .startBtn:hover:not(:disabled) {
      background: #2563eb;
      box-shadow: 0 6px 8px rgba(59, 130, 246, 0.3);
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

    .section-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 12px;
    }

    .section-header h3 {
      margin: 0;
      font-size: 16px;
      font-weight: 600;
    }

    .clear-btn {
      padding: 6px 12px;
      border-radius: 6px;
      border: 1px solid #334155;
      background: #1f2937;
      color: #9bd;
      font-size: 12px;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.2s;
    }

    .clear-btn:hover {
      border-color: #9bd;
      background: #27374f;
    }
  `]
})
export class MatchAdjectivePickerComponent implements OnInit {
    allCategories: string[] = ['color', 'descriptive', 'emotional'];
    selectedCategories: Record<string, boolean> = {
        color: true,
        descriptive: true,
        emotional: true
    };

    pairCount = 8;
    questionCount = 3;
    loading = signal(true);
    error = signal(false);
    adjectiveCount = signal(0);

    private allAdjectives: Adjective[] = [];

    constructor(
        private http: HttpClient,
        private quizService: QuizService,
        private router: Router
    ) { }

    ngOnInit() {
        this.loadAdjectives();
    }

    private loadAdjectives() {
        this.loading.set(true);
        this.error.set(false);

        this.http.get<Adjective[]>('/dictionary/adjectives.json').subscribe({
            next: (adjectives) => {
                this.allAdjectives = adjectives;
                this.updateAdjectiveCount();
                this.loading.set(false);
                console.log('Loaded adjectives:', this.allAdjectives.length);
            },
            error: (err) => {
                console.error('Failed to load adjectives:', err);
                this.error.set(true);
                this.loading.set(false);
            }
        });
    }

    clearAllCategories() {
        this.allCategories.forEach(cat => {
            this.selectedCategories[cat] = false;
        });
        this.updateAdjectiveCount();
    }

    getCategoryLabel(category: string): string {
        switch (category) {
            case 'color': return 'Colors';
            case 'descriptive': return 'Descriptive';
            case 'emotional': return 'Emotional';
            default: return category;
        }
    }

    getCategoryCount(category: string): number {
        return this.allAdjectives.filter(adj => (adj.category || 'descriptive') === category).length;
    }

    updateAdjectiveCount() {
        const filtered = this.getFilteredAdjectives();
        this.adjectiveCount.set(filtered.length);
    }

    private getFilteredAdjectives(): Adjective[] {
        return this.allAdjectives.filter(adj => {
            const adjCategory = adj.category || 'descriptive';
            return this.selectedCategories[adjCategory];
        });
    }

    canStart(): boolean {
        const hasCategory = this.allCategories.some(c => this.selectedCategories[c]);
        const totalNeeded = this.pairCount * this.questionCount;
        return hasCategory && this.adjectiveCount() >= totalNeeded;
    }

    startPractice() {
        if (!this.canStart()) return;

        const filteredAdjectives = this.getFilteredAdjectives();
        const quiz = this.generateMatchQuiz(filteredAdjectives);
        this.quizService.loadQuiz(quiz);
        this.router.navigate(['/quiz/q/0']);
    }

    private generateMatchQuiz(adjectives: Adjective[]) {
        // Shuffle all adjectives
        const shuffled = [...adjectives].sort(() => Math.random() - 0.5);
        
        const questions: any[] = [];
        let adjectiveIndex = 0;

        // Create multiple questions
        for (let q = 0; q < this.questionCount; q++) {
            // Get next batch of adjectives
            const selected = shuffled.slice(adjectiveIndex, adjectiveIndex + this.pairCount);
            adjectiveIndex += this.pairCount;

            // If we run out of adjectives, shuffle again and continue
            if (selected.length < this.pairCount) {
                const remaining = this.pairCount - selected.length;
                const reshuffled = [...adjectives].sort(() => Math.random() - 0.5);
                selected.push(...reshuffled.slice(0, remaining));
            }

            // Create left items (English) and right items (Portuguese)
            const leftItems = selected.map((adj, idx) => ({
                id: `left-${q}-${idx}`,
                text: adj.en
            }));

            const rightItems = selected.map((adj, idx) => ({
                id: `right-${q}-${idx}`,
                text: adj.pt
            }));

            // Shuffle right items to make matching harder
            const shuffledRight = [...rightItems].sort(() => Math.random() - 0.5);

            // Create a mapping for correct answers (leftId -> rightId)
            const correctPairs: Record<string, string> = {};
            leftItems.forEach((left, idx) => {
                correctPairs[left.id] = rightItems[idx].id;
            });

            const question = {
                id: `match-adjectives-${q + 1}`,
                type: 'match' as const,
                prompt: `Match the English adjectives with their Portuguese translations (${q + 1}/${this.questionCount})`,
                left: leftItems,
                right: shuffledRight,
                correctPairs
            };

            questions.push(question);
        }

        return {
            id: 'match-adjectives-practice',
            title: `Match Adjectives (${this.questionCount} questions, ${this.pairCount} pairs each)`,
            questions
        };
    }

    goBack() {
        this.router.navigate(['/pick']);
    }
}
