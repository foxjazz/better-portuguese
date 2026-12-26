import { Component, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { QuizService } from '../../core/services/quiz.service';

interface Adjective {
    pt: string;
    en: string;
    category?: string;
  example?: string;
  difficulty?: 'basic' | 'intermediate' | 'advanced';
}

@Component({
    standalone: true,
    selector: 'app-spell-adjectives',
    imports: [CommonModule, FormsModule],
    template: `
    <div class="wrap">
      <h1 class="h">Spell Adjectives Practice</h1>
      <p class="s">Practice spelling Portuguese adjectives with customizable filters</p>

      <div *ngIf="loading()" class="card loading">Loading adjectives…</div>
      <div *ngIf="error()" class="card error">Error loading adjectives. Please try again.</div>

      <div *ngIf="!loading() && !error()" class="config">
        <!-- Difficulty Filter -->
        <div class="section">
          <div class="section-header">
            <h3>Difficulty</h3>
            <button (click)="clearAllDifficulties()" class="clear-btn">Clear All</button>
          </div>
          <div class="checkGroup">
            <label *ngFor="let diff of allDifficulties" class="checkbox">
              <input 
                type="checkbox" 
                [(ngModel)]="selectedDifficulties[diff]"
                (change)="updateAdjectiveCount()"
              />
              <span>{{ getDifficultyLabel(diff) }} ({{ getDifficultyCount(diff) }})</span>
            </label>
          </div>
        </div>

        <!-- Category Filter -->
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
          <h3>Number of Questions</h3>
          <div class="slider-container">
            <input 
              type="range" 
              min="5" 
              max="50" 
              step="5"
              [(ngModel)]="questionCount"
              class="slider"
            />
            <span class="count">{{ questionCount }}</span>
          </div>
        </div>

        <!-- Info Display -->
        <div class="info" *ngIf="adjectiveCount() > 0">
          <p><strong>{{ adjectiveCount() }}</strong> adjectives available with selected filters</p>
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
      background: rgba(139, 92, 246, 0.1);
      border: 1px solid rgba(139, 92, 246, 0.3);
      border-radius: 8px;
      padding: 16px;
      margin-bottom: 16px;
    }

    .info p {
      margin: 0;
      color: #a78bfa;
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
      background: #8b5cf6;
      color: #fff;
      font-weight: 700;
      font-size: 16px;
      cursor: pointer;
      transition: all 0.2s;
      box-shadow: 0 4px 6px rgba(139, 92, 246, 0.2);
    }
    
    .startBtn:hover:not(:disabled) {
      background: #7c3aed;
      box-shadow: 0 6px 8px rgba(139, 92, 246, 0.3);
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
export class SpellAdjectivesComponent implements OnInit {
    allDifficulties: string[] = ['basic', 'intermediate', 'advanced'];
    selectedDifficulties: Record<string, boolean> = {
        basic: true,
        intermediate: true,
        advanced: true
    };

    allCategories: string[] = ['color', 'descriptive', 'emotional'];
    selectedCategories: Record<string, boolean> = {
        color: true,
        descriptive: true,
        emotional: true
    };

    questionCount = 20;
    loading = signal(true);
    error = signal(false);
    adjectiveCount = signal(0);

    private allAdjectives: Adjective[] = [];
    private adjectivesByDifficulty: Record<string, Adjective[]> = {
        basic: [],
        intermediate: [],
        advanced: []
    };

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
                this.categorizeByDifficulty();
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

    private categorizeByDifficulty() {
      const buckets: Record<string, Adjective[]> = {
        basic: [],
        intermediate: [],
        advanced: []
      };

      this.allAdjectives.forEach((adj, index) => {
        const fallback = index < 20 ? 'basic' : index < 40 ? 'intermediate' : 'advanced';
        const difficulty = adj.difficulty ?? fallback;
        if (!buckets[difficulty]) {
          buckets[fallback].push(adj);
          return;
        }
        buckets[difficulty].push(adj);
      });

      this.adjectivesByDifficulty = buckets;
    }

    clearAllDifficulties() {
        this.allDifficulties.forEach(diff => {
            this.selectedDifficulties[diff] = false;
        });
        this.updateAdjectiveCount();
    }

    clearAllCategories() {
        this.allCategories.forEach(cat => {
            this.selectedCategories[cat] = false;
        });
        this.updateAdjectiveCount();
    }

    getDifficultyLabel(difficulty: string): string {
        switch (difficulty) {
            case 'basic': return 'Basic';
            case 'intermediate': return 'Intermediate';
            case 'advanced': return 'Advanced';
            default: return difficulty;
        }
    }

    getDifficultyCount(difficulty: string): number {
        return this.adjectivesByDifficulty[difficulty]?.length ?? 0;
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
        let count = 0;
        this.allAdjectives.forEach(adj => {
            if ((adj.category || 'descriptive') === category) {
                count++;
            }
        });
        return count;
    }

    updateAdjectiveCount() {
        const filteredAdjectives = this.getFilteredAdjectives();
        this.adjectiveCount.set(filteredAdjectives.length);
    }

    private getFilteredAdjectives(): Adjective[] {
        const filtered: Adjective[] = [];
        this.allDifficulties.forEach(diff => {
            if (this.selectedDifficulties[diff]) {
                const byCategory = (this.adjectivesByDifficulty[diff] || []).filter(adj => {
                    const adjCategory = adj.category || 'descriptive';
                    return this.selectedCategories[adjCategory];
                });
                filtered.push(...byCategory);
            }
        });
        return filtered;
    }

    canStart(): boolean {
        const hasDifficulty = this.allDifficulties.some(d => this.selectedDifficulties[d]);
        return hasDifficulty && this.adjectiveCount() > 0;
    }

    startPractice() {
        if (!this.canStart()) return;

        const filteredAdjectives = this.getFilteredAdjectives();
        const quiz = this.generateQuiz(filteredAdjectives);
        this.quizService.loadQuiz(quiz);
        this.router.navigate(['/quiz/q/0']);
    }

    private generateQuiz(adjectives: Adjective[]) {
        const questions: any[] = [];
        const usedIndices = new Set<number>();

        let attempts = 0;
        const maxAttempts = this.questionCount * 20;

        while (questions.length < this.questionCount && attempts < maxAttempts) {
            attempts++;

            const idx = Math.floor(Math.random() * adjectives.length);
            if (usedIndices.has(idx)) continue;

            usedIndices.add(idx);

            const adjective = adjectives[idx];

            const question = {
              id: `adjective-${questions.length}`,
              type: 'spell' as const,
              prompt: adjective.en,
              answer: adjective.pt,
              example: adjective.example
            };

            questions.push(question);
        }

        // Shuffle questions
        this.shuffleArray(questions);

        return {
            id: 'spell-adjectives-practice',
            title: `Spell Adjectives (${questions.length} questions)`,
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
