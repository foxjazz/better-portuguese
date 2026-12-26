import { Component, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { forkJoin } from 'rxjs';
import { QuizService } from '../../core/services/quiz.service';

interface VerbEnding {
  pt: string;
  en: string;
  example?: string;
}

type VerbEndingType = 'AR' | 'ER' | 'IR';

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="wrap">
      <h1 class="h">Spell Verb Endings</h1>
      <p class="s">Practice spelling Portuguese verbs by their endings</p>

      <div *ngIf="loading()" class="card loading">Loading verbs…</div>
      <div *ngIf="error()" class="card error">Error loading verbs. Please try again.</div>

      <div *ngIf="!loading() && !error()" class="config">
        <!-- Verb Endings -->
        <div class="section">
          <h3>Verb Endings</h3>
          <div class="checkGroup">
            <label *ngFor="let ending of allEndings" class="checkbox">
              <input 
                type="checkbox" 
                [(ngModel)]="selectedEndings[ending]"
                (change)="updateVerbCount()"
              />
              <span>-{{ending}} verbs ({{ getEndingCount(ending) }})</span>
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
        <div class="info" *ngIf="verbCount() > 0">
          <p><strong>{{ verbCount() }}</strong> verbs available with selected filters</p>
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
      margin: 0 0 4px 0;
      color: #10b981;
      font-size: 14px;
      text-align: center;
    }

    .info p:last-child {
      margin-bottom: 0;
    }

    .info p.small {
      font-size: 12px;
      color: #6ee7b7;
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
export class SpellVerbEndingsPage implements OnInit {
  allEndings: VerbEndingType[] = ['AR', 'ER', 'IR'];

  selectedEndings: Record<VerbEndingType, boolean> = {
    AR: true,
    ER: true,
    IR: true
  };

  questionCount = 20;
  loading = signal(true);
  error = signal(false);
  verbCount = signal(0);

  private allVerbs: VerbEnding[] = [];
  private verbsByEnding: Record<VerbEndingType, VerbEnding[]> = {
    AR: [],
    ER: [],
    IR: []
  };

  constructor(
    private http: HttpClient,
    private quizService: QuizService,
    private router: Router
  ) { }

  ngOnInit() {
    this.loadAllVerbs();
  }

  private loadAllVerbs() {
    this.loading.set(true);
    this.error.set(false);

    const requests = [
      this.http.get<VerbEnding[]>('/dictionary/verb-ending-ar.json'),
      this.http.get<VerbEnding[]>('/dictionary/verb-ending-er.json'),
      this.http.get<VerbEnding[]>('/dictionary/verb-ending-ir.json')
    ];

    forkJoin(requests).subscribe({
      next: (results) => {
        this.verbsByEnding.AR = results[0];
        this.verbsByEnding.ER = results[1];
        this.verbsByEnding.IR = results[2];
        this.allVerbs = results.flat();
        this.updateVerbCount();
        this.loading.set(false);
        console.log('Loaded verb endings:', this.allVerbs.length);
      },
      error: (err) => {
        console.error('Failed to load verb endings:', err);
        this.error.set(true);
        this.loading.set(false);
      }
    });
  }

  getEndingCount(ending: VerbEndingType): number {
    return this.verbsByEnding[ending].length;
  }

  updateVerbCount() {
    const filteredVerbs = this.getFilteredVerbs();
    this.verbCount.set(filteredVerbs.length);
  }

  private getFilteredVerbs(): VerbEnding[] {
    const selectedEndingsList = this.allEndings.filter(e => this.selectedEndings[e]);
    return this.allVerbs.filter(verb => {
      if (verb.pt.endsWith('ar') && selectedEndingsList.includes('AR')) return true;
      if (verb.pt.endsWith('er') && selectedEndingsList.includes('ER')) return true;
      if (verb.pt.endsWith('ir') && selectedEndingsList.includes('IR')) return true;
      return false;
    });
  }

  canStart(): boolean {
    const hasEnding = this.allEndings.some(e => this.selectedEndings[e]);
    return hasEnding && this.verbCount() > 0;
  }

  startPractice() {
    if (!this.canStart()) return;

    const filteredVerbs = this.getFilteredVerbs();
    const quiz = this.generateQuiz(filteredVerbs);
    this.quizService.loadQuiz(quiz);
    this.router.navigate(['/quiz/q/0']);
  }

  private generateQuiz(verbs: VerbEnding[]) {
    const questions: any[] = [];
    const usedVerbs = new Set<string>();

    // Shuffle the verbs first
    const shuffledVerbs = [...verbs];
    this.shuffleArray(shuffledVerbs);

    // Take up to questionCount unique verbs
    for (let i = 0; i < Math.min(this.questionCount, shuffledVerbs.length); i++) {
      const verb = shuffledVerbs[i];
      
      if (usedVerbs.has(verb.pt)) {
        continue;
      }

      usedVerbs.add(verb.pt);

      const hiddenVerb = '?'.repeat(verb.pt.length);
      const example = verb.example ? ` - ${verb.example}` : '';

      const question = {
        id: `verb-ending-${questions.length}`,
        type: 'spell' as const,
        prompt: `Spell the verb: ${verb.en}${example}`,
        answer: verb.pt,
        verb: verb.pt
      };

      console.log(`[generateQuiz] Created question: id=${question.id}, answer="${question.answer}", en="${verb.en}"`);
      questions.push(question);
    }

    console.log(`[generateQuiz] Total questions: ${questions.length}`);
    return {
      id: 'spell-verb-endings',
      title: `Spell Verb Endings (${questions.length} questions)`,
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
