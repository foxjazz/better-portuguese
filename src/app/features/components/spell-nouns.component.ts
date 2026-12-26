import { Component, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { catchError, forkJoin, of } from 'rxjs';
import { QuizService } from '../../core/services/quiz.service';

interface Noun {
    pt: string;
    en: string;
    example?: string;
}

interface NounCategory {
    category: string;
    nouns: Noun[];
}

interface PictureEntry {
  pt: string;
  image: string;
}

@Component({
    standalone: true,
    selector: 'app-spell-nouns',
    imports: [CommonModule, FormsModule],
    template: `
    <div class="wrap">
      <h1 class="h">Spell Nouns Practice</h1>
      <p class="s">Practice spelling Portuguese nouns with customizable filters</p>

      <div *ngIf="loading()" class="card loading">Loading nouns…</div>
      <div *ngIf="error()" class="card error">Error loading nouns. Please try again.</div>

      <div *ngIf="!loading() && !error()" class="config">
        <!-- Noun Categories -->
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
                (change)="updateNounCount()"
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
        <div class="info" *ngIf="nounCount() > 0">
          <p><strong>{{ nounCount() }}</strong> nouns available with selected filters</p>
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
export class SpellNounsComponent implements OnInit {
    allCategories: string[] = [];
    selectedCategories: Record<string, boolean> = {};

    questionCount = 20;
    loading = signal(true);
    error = signal(false);
    nounCount = signal(0);

    private allNounsByCategory: Record<string, Noun[]> = {};
    private pictureMap = new Map<string, string>();
    private nounFiles = [
        { file: '/dictionary/common-nouns.json', type: 'object' },
        { file: '/dictionary/food.json', type: 'array' },
        { file: '/dictionary/plants-tools.json', type: 'object' },
        { file: '/dictionary/kitchen ware.json', type: 'array' }
    ];

    constructor(
        private http: HttpClient,
        private quizService: QuizService,
        private router: Router
    ) { }

    ngOnInit() {
        this.loadAllNouns();
    }

    private loadAllNouns() {
        this.loading.set(true);
        this.error.set(false);

        const requests = this.nounFiles.map(item =>
          this.http.get<any>(item.file)
        );

        requests.push(
          this.http
            .get<PictureEntry[]>('/pictures/picture-map.json')
            .pipe(catchError(() => of([])))
        );

        forkJoin(requests).subscribe({
            next: (results) => {
              const nounResults = results.slice(0, this.nounFiles.length);
              const pictureResults = results[this.nounFiles.length] as PictureEntry[];

              this.processNounData(nounResults);
              this.processPictureMap(pictureResults);
                this.initializeCategories();
                this.loading.set(false);
                console.log('Loaded nouns:', Object.keys(this.allNounsByCategory));
            },
            error: (err) => {
                console.error('Failed to load nouns:', err);
                this.error.set(true);
                this.loading.set(false);
            }
        });
    }

    private processNounData(data: any[]) {
        // Process common-nouns.json (object with categories)
        if (data[0] && typeof data[0] === 'object' && !Array.isArray(data[0])) {
            const commonNouns = data[0];
            for (const [category, items] of Object.entries(commonNouns)) {
                this.allNounsByCategory[category] = items as Noun[];
            }
        }

        // Process food.json (array)
        if (Array.isArray(data[1]) && data[1].length > 0) {
            this.allNounsByCategory['food'] = data[1];
        }

        // Process plants-tools.json (array of category objects)
        if (Array.isArray(data[2]) && data[2].length > 0) {
            const plantTools = data[2];
            for (const categoryObj of plantTools) {
                // Each object has one category as key
                for (const [category, items] of Object.entries(categoryObj)) {
                    this.allNounsByCategory[category] = items as Noun[];
                }
            }
        }

        // Process kitchen ware.json (array)
        if (Array.isArray(data[3]) && data[3].length > 0) {
            this.allNounsByCategory['kitchen ware'] = data[3];
        }
    }

    private processPictureMap(rows: PictureEntry[]) {
      this.pictureMap.clear();
      for (const row of rows || []) {
        const key = this.normalizePt(row.pt);
        if (key && row.image) {
          this.pictureMap.set(key, row.image);
        }
      }
    }

    private initializeCategories() {
        this.allCategories = Object.keys(this.allNounsByCategory).sort();
        this.selectedCategories = {};
        this.allCategories.forEach(cat => {
            this.selectedCategories[cat] = true;
        });
        this.updateNounCount();
    }

    clearAllCategories() {
        this.allCategories.forEach(cat => {
            this.selectedCategories[cat] = false;
        });
        this.updateNounCount();
    }

    getCategoryLabel(category: string): string {
        return category
            .split('_')
            .map(w => w.charAt(0).toUpperCase() + w.slice(1))
            .join(' ');
    }

    getCategoryCount(category: string): number {
        return this.allNounsByCategory[category]?.length ?? 0;
    }

    updateNounCount() {
        const filteredNouns = this.getFilteredNouns();
        this.nounCount.set(filteredNouns.length);
    }

    private getFilteredNouns(): Noun[] {
        const selectedCats = this.allCategories.filter(c => this.selectedCategories[c]);
        const filtered: Noun[] = [];
        selectedCats.forEach(cat => {
            filtered.push(...(this.allNounsByCategory[cat] || []));
        });
        return filtered;
    }

    canStart(): boolean {
        const hasCategory = this.allCategories.some(c => this.selectedCategories[c]);
        return hasCategory && this.nounCount() > 0;
    }

    startPractice() {
        if (!this.canStart()) return;

        const filteredNouns = this.getFilteredNouns();
        const actualQuestionCount = Math.min(this.questionCount, filteredNouns.length);
        
        if (actualQuestionCount < this.questionCount) {
            alert(`Only ${actualQuestionCount} nouns available. Quiz will have ${actualQuestionCount} questions instead of ${this.questionCount}.`);
        }

        const quiz = this.generateQuiz(filteredNouns, actualQuestionCount);
        this.quizService.loadQuiz(quiz);
        this.router.navigate(['/quiz/q/0']);
    }

    private generateQuiz(nouns: Noun[], questionCount: number) {
        const questions: any[] = [];
        const usedIndices = new Set<number>();

        let attempts = 0;
        const maxAttempts = questionCount * 20;

        while (questions.length < questionCount && attempts < maxAttempts) {
            attempts++;

            const idx = Math.floor(Math.random() * nouns.length);
            if (usedIndices.has(idx)) continue;

            usedIndices.add(idx);

            const noun = nouns[idx];
            const imageUrl = this.pictureMap.get(this.normalizePt(noun.pt));

            const question = {
                id: `noun-${questions.length}`,
                type: 'spell' as const,
                prompt: noun.example ? `${noun.en} - ${noun.example}` : noun.en,
              answer: noun.pt,
              imageUrl
            };

            questions.push(question);
        }

        // Shuffle questions
        this.shuffleArray(questions);

        return {
            id: 'spell-nouns-practice',
            title: `Spell Nouns (${questions.length} questions)`,
            questions
        };
    }

    private shuffleArray<T>(array: T[]): void {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
    }

    private normalizePt(value: string): string {
      return (value || '').trim().toLowerCase();
    }

    goBack() {
        this.router.navigate(['/pick']);
    }
}