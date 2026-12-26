import { Component, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { QuizService } from '../../core/services/quiz.service';
import { MatchQuestion, MatchItem } from '../../core/models/quiz.models';

interface Noun {
  pt: string;
  en: string;
  example?: string;
  category: string;
  'sub-category': string;
}

@Component({
  selector: 'app-match-nouns-picker',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="wrap">
      <h1 class="h">Match Nouns Practice</h1>
      <p class="s">Practice matching Portuguese nouns with customizable categories</p>

      <div *ngIf="loading()" class="card loading">Loading nouns…</div>
      <div *ngIf="error()" class="card error">Error loading nouns. Please try again.</div>

      <div *ngIf="!loading() && !error()" class="config">
        <!-- Main Category Selection -->
        <div class="section">
          <h3>Main Category</h3>
          <div class="categoryButtons">
            <button 
              *ngFor="let cat of mainCategories()"
              (click)="selectMainCategory(cat)"
              [class.active]="selectedMainCategory() === cat"
              class="catBtn"
            >
              {{ getCategoryLabel(cat) }} ({{ getMainCategoryCount(cat) }})
            </button>
          </div>
        </div>

        <!-- Sub-Categories Filter -->
        <div class="section" *ngIf="selectedMainCategory()">
          <div class="section-header">
            <h3>Sub-Categories</h3>
            <div class="btn-group">
              <button (click)="selectAllSubCategories()" class="clear-btn">Select All</button>
              <button (click)="clearAllSubCategories()" class="clear-btn">Clear All</button>
            </div>
          </div>
          <div class="checkGroup">
            <label *ngFor="let subcat of availableSubCategories()" class="checkbox">
              <input 
                type="checkbox" 
                [(ngModel)]="selectedSubCategories[subcat]"
                (change)="updateNounCount()"
              />
              <span>{{ subcat }} ({{ getSubCategoryCount(subcat) }})</span>
            </label>
          </div>
        </div>

        <!-- Question Count -->
        <div class="section" *ngIf="selectedMainCategory()">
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
        <div class="section" *ngIf="selectedMainCategory()">
          <h3>Pairs per Question</h3>
          <div class="slider-container">
            <input 
              type="range" 
              min="1" 
              max="15" 
              step="1"
              [(ngModel)]="pairCount"
              class="slider"
            />
            <span class="count">{{ pairCount }}</span>
          </div>
        </div>

        <!-- Info Display -->
        <div class="info" *ngIf="selectedMainCategory() && nounCount() > 0" [class.warn]="nounCount() < 3">
          <p><strong>{{ nounCount() }}</strong> nouns available</p>
          <p style="margin-top: 8px; font-size: 13px;">Total needed: <strong>{{ pairCount * questionCount }}</strong> nouns</p>
          <p class="warn-text" *ngIf="nounCount() < 3">Add more categories until you have at least 3 words.</p>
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
    .section-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 12px;
    }
    .section-header h3 {
      margin: 0;
    }
    .btn-group {
      display: flex;
      gap: 8px;
    }
    .clear-btn {
      padding: 4px 12px;
      font-size: 11px;
      background: #1f2937;
      border: 1px solid #374151;
      border-radius: 6px;
      color: #a8b3cf;
      cursor: pointer;
      transition: all 0.2s;
    }
    .clear-btn:hover {
      background: #374151;
      color: #e6edf3;
    }
    .categoryButtons {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
    }
    .catBtn {
      padding: 8px 16px;
      background: #0f1623;
      border: 1px solid #334155;
      border-radius: 8px;
      color: #a8b3cf;
      cursor: pointer;
      transition: all 0.2s;
      font-size: 13px;
      font-weight: 600;
    }
    .catBtn:hover {
      border-color: #475569;
      background: #1a1f35;
    }
    .catBtn.active {
      background: #3b82f6;
      border-color: #2563eb;
      color: #fff;
    }
    .checkGroup {
      display: grid;
      gap: 8px;
    }
    .checkbox {
      display: flex;
      align-items: center;
      gap: 8px;
      cursor: pointer;
      font-size: 13px;
    }
    .checkbox input {
      cursor: pointer;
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
      margin-top: 8px;
      font-size: 12px;
      color: #f59e0b;
    }
    .info p {
      margin: 0;
    }
    .actions {
      display: flex;
      gap: 10px;
    }
    .startBtn {
      flex: 1;
      padding: 12px;
      background: #10b981;
      border: 1px solid #059669;
      border-radius: 8px;
      color: #fff;
      font-weight: 700;
      cursor: pointer;
      font-size: 14px;
      transition: all 0.2s;
    }
    .startBtn:hover:not(:disabled) {
      background: #059669;
    }
    .startBtn:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
    .card {
      padding: 12px;
      border-radius: 8px;
      border: 1px solid #1f2937;
      background: #0f1623;
      margin-bottom: 16px;
    }
    .loading, .error {
      color: #a8b3cf;
    }
    .error {
      background: rgba(239, 68, 68, 0.1);
      border-color: #ef4444;
      color: #fca5a5;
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
export class MatchNounsPickerPage implements OnInit {
  allNouns: Noun[] = [];
  mainCategories = signal<string[]>([]);
  selectedMainCategory = signal<string | null>(null);
  selectedSubCategories: Record<string, boolean> = {};
  availableSubCategories = signal<string[]>([]);
  
  questionCount = 3;
  pairCount = 5;
  nounCount = signal(0);
  
  loading = signal(true);
  error = signal(false);

  constructor(
    private http: HttpClient,
    private router: Router,
    private quizSvc: QuizService
  ) {}

  ngOnInit(): void {
    forkJoin({
      commonNouns: this.http.get<Record<string, Noun[]>>('/dictionary/common-nouns.json'),
      food: this.http.get<Noun[]>('/dictionary/food.json'),
      plantsTools: this.http.get<any>('/dictionary/plants-tools.json')
    }).subscribe({
      next: (data) => {
        this.processNouns(data.commonNouns, data.food, data.plantsTools);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Failed to load nouns:', err);
        this.error.set(true);
        this.loading.set(false);
      }
    });
  }

  private processNouns(commonNouns: Record<string, Noun[]>, food: Noun[], plantsTools: any): void {
    const allNouns: Noun[] = [];

    // Process common nouns
    Object.entries(commonNouns).forEach(([category, nouns]) => {
      nouns.forEach(noun => {
        allNouns.push({ ...noun, category, 'sub-category': noun['sub-category'] });
      });
    });

    // Process food
    food.forEach(noun => {
      allNouns.push({ ...noun, category: 'food', 'sub-category': noun['sub-category'] });
    });

    // Process plants-tools
    plantsTools.forEach((group: any) => {
      Object.entries(group).forEach(([key, items]: [string, any]) => {
        if (Array.isArray(items)) {
          const category = key === 'trees_and_plants' ? 'plants' : 'tools';
          items.forEach((item: Noun) => {
            allNouns.push({ ...item, category, 'sub-category': item['sub-category'] });
          });
        }
      });
    });

    this.allNouns = allNouns;
    const categories = [...new Set(allNouns.map(n => n.category))].sort();
    this.mainCategories.set(categories);
  }

  selectMainCategory(category: string): void {
    this.selectedMainCategory.set(category);
    this.selectedSubCategories = {};
    
    const subCats = [...new Set(
      this.allNouns
        .filter(n => n.category === category)
        .map(n => n['sub-category'])
    )].sort();
    
    this.availableSubCategories.set(subCats);
    this.nounCount.set(0);
  }

  clearAllSubCategories(): void {
    this.selectedSubCategories = {};
    this.updateNounCount();
  }

  selectAllSubCategories(): void {
    const subCats = this.availableSubCategories();
    subCats.forEach(subcat => {
      this.selectedSubCategories[subcat] = true;
    });
    this.updateNounCount();
  }

  updateNounCount(): void {
    const selectedSubs = Object.keys(this.selectedSubCategories).filter(k => this.selectedSubCategories[k]);
    const count = this.allNouns.filter(n => 
      n.category === this.selectedMainCategory() && 
      selectedSubs.includes(n['sub-category'])
    ).length;
    this.nounCount.set(count);
    this.adjustCounts(count);
  }

  private adjustCounts(count: number): void {
    if (count <= 0) {
      return;
    }

    if (this.pairCount > count) {
      this.pairCount = count;
    }

    const maxQuestions = Math.max(1, Math.floor(count / Math.max(1, this.pairCount)));
    if (this.questionCount > maxQuestions) {
      this.questionCount = maxQuestions;
    }
  }

  getMainCategoryCount(category: string): number {
    return this.allNouns.filter(n => n.category === category).length;
  }

  getSubCategoryCount(subCategory: string): number {
    return this.allNouns.filter(n => 
      n.category === this.selectedMainCategory() && 
      n['sub-category'] === subCategory
    ).length;
  }

  getCategoryLabel(category: string): string {
    const labels: Record<string, string> = {
      'common_nouns': 'Common Nouns',
      'home_and_household': 'Home & Household',
      'clothing': 'Clothing',
      'transport': 'Transport',
      'places_and_services': 'Places & Services',
      'people_and_relationships': 'People & Relationships',
      'time': 'Time',
      'weather_and_nature': 'Weather & Nature',
      'technology': 'Technology',
      'money_and_shopping': 'Money & Shopping',
      'health_and_body': 'Health & Body',
      'food': 'Food',
      'plants': 'Plants',
      'tools': 'Tools'
    };
    return labels[category] || category;
  }

  canStart(): boolean {
    return !!this.selectedMainCategory() && 
           Object.values(this.selectedSubCategories).some(v => v) && 
           this.nounCount() > 0;
  }

  startPractice(): void {
    const selectedSubs = Object.keys(this.selectedSubCategories).filter(k => this.selectedSubCategories[k]);
    const selectedNouns = this.allNouns.filter(n => 
      n.category === this.selectedMainCategory() && 
      selectedSubs.includes(n['sub-category'])
    );

    const adjustedPairCount = Math.max(1, Math.min(this.pairCount, selectedNouns.length));
    const maxQuestions = Math.max(1, Math.floor(selectedNouns.length / adjustedPairCount));
    const adjustedQuestionCount = Math.min(this.questionCount, maxQuestions);

    const quiz = this.generateMatchQuiz(selectedNouns, adjustedPairCount, adjustedQuestionCount);
    this.quizSvc.loadQuiz(quiz);
    this.router.navigateByUrl('/quiz/q/0');
  }

  private generateMatchQuiz(nouns: Noun[], pairCount: number, questionCount: number): any {
    const questions: MatchQuestion[] = [];
    const totalNeeded = pairCount * questionCount;
    const shuffled = this.shuffleArray([...nouns]).slice(0, totalNeeded);

    for (let q = 0; q < questionCount; q++) {
      const start = q * pairCount;
      const end = start + pairCount;
      const questionNouns = shuffled.slice(start, end);

      const left: MatchItem[] = questionNouns.map((noun, i) => ({
        id: `left-${i}`,
        text: noun.pt
      }));

      // Create right items with original indices tracked
      const rightUnshuffled = questionNouns.map((noun, i) => ({
        originalIndex: i,
        text: noun.en
      }));

      const rightShuffled = this.shuffleArray(rightUnshuffled);
      
      // Assign new IDs based on shuffled position
      const right: MatchItem[] = rightShuffled.map((item, i) => ({
        id: `right-${i}`,
        text: item.text
      }));

      // Create correct pairs mapping: leftId -> rightId (shuffled position)
      const correctPairs: Record<string, string> = {};
      rightShuffled.forEach((item: any, i: number) => {
        const leftId = `left-${item.originalIndex}`;
        const rightId = `right-${i}`;
        correctPairs[leftId] = rightId;
      });

      questions.push({
        id: `q${q}`,
        type: 'match',
        prompt: `Match the Portuguese nouns (${q + 1}/${questionCount})`,
        left,
        right,
        correctPairs
      });
    }

    return {
      id: `match-nouns-${Date.now()}`,
      title: `Match Nouns - ${this.selectedMainCategory()}`,
      questions
    };
  }

  private shuffleArray<T>(array: T[]): T[] {
    const arr = [...array];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  goBack(): void {
    this.router.navigateByUrl('/pick');
  }
}
