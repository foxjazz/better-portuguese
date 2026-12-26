import { Component, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { QuizService } from '../../core/services/quiz.service';

interface IrregularVerb {
  verb: string;
  translation: string;
  examples?: Record<string, Record<string, string>>;
  conjugations: {
    eu: { present?: string; imperfect?: string; preterite?: string; pluperfect?: string; future?: string; conditional?: string };
    tu: { present?: string; imperfect?: string; preterite?: string; pluperfect?: string; future?: string; conditional?: string };
    você: { present?: string; imperfect?: string; preterite?: string; pluperfect?: string; future?: string; conditional?: string };
    nós: { present?: string; imperfect?: string; preterite?: string; pluperfect?: string; future?: string; conditional?: string };
    vocês: { present?: string; imperfect?: string; preterite?: string; pluperfect?: string; future?: string; conditional?: string };
  };
}

type VerbTense = 'present' | 'imperfect' | 'preterite' | 'pluperfect' | 'future' | 'conditional';
type VerbPronoun = 'eu' | 'tu' | 'você' | 'nós' | 'vocês';

@Component({
  standalone: true,
  selector: 'app-spell-irregular-verbs',
  imports: [CommonModule, FormsModule],
  template: `
    <div class="wrap">
      <h1 class="h">Spell Irregular Verbs</h1>
      <p class="s">Practice spelling Portuguese irregular verb conjugations</p>

      <div *ngIf="loading()" class="card loading">Loading irregular verbs…</div>
      <div *ngIf="error()" class="card error">Error loading irregular verbs. Please try again.</div>

      <div *ngIf="!loading() && !error()" class="config">
        <!-- Tenses -->
        <div class="section">
          <h3>Tenses</h3>
          <div class="checkGroup">
            <label *ngFor="let tense of allTenses" class="checkbox">
              <input 
                type="checkbox" 
                [(ngModel)]="selectedTenses[tense]"
                (change)="onSelectionChange()"
              />
              <span>{{ getTenseLabel(tense) }}</span>
            </label>
          </div>
        </div>

        <!-- Pronouns -->
        <div class="section">
          <h3>Pronouns</h3>
          <div class="checkGroup">
            <label *ngFor="let pronoun of allPronouns" class="checkbox">
              <input 
                type="checkbox" 
                [(ngModel)]="selectedPronouns[pronoun]"
                (change)="onSelectionChange()"
              />
              <span>{{ pronoun }}</span>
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
          <p><strong>{{ verbCount() }}</strong> irregular verbs available</p>
          <p class="small">Up to {{ maxQuestions() }} unique questions possible</p>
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
export class SpellIrregularVerbsComponent implements OnInit {
  allTenses: VerbTense[] = ['present', 'imperfect', 'preterite', 'pluperfect', 'future', 'conditional'];
  allPronouns: VerbPronoun[] = ['eu', 'tu', 'você', 'nós', 'vocês'];

  selectedTenses: Record<VerbTense, boolean> = {
    present: true,
    imperfect: true,
    preterite: true,
    pluperfect: true,
    future: true,
    conditional: true
  };

  selectedPronouns: Record<VerbPronoun, boolean> = {
    eu: true,
    tu: true,
    você: true,
    nós: true,
    vocês: true
  };

  questionCount = 20;
  loading = signal(true);
  error = signal(false);
  verbCount = signal(0);
  maxQuestions = signal(0);

  private allVerbs: IrregularVerb[] = [];

  constructor(
    private http: HttpClient,
    private quizService: QuizService,
    private router: Router
  ) {}

  ngOnInit() {
    this.loadAllVerbs();
  }

  private loadAllVerbs() {
    this.loading.set(true);
    this.error.set(false);

    this.http.get<IrregularVerb[]>('/dictionary/verb-irregular.json').subscribe({
      next: (verbs) => {
        this.allVerbs = verbs;
        this.updateVerbCount();
        this.loading.set(false);
        console.log('Loaded irregular verbs:', this.allVerbs.length);
      },
      error: (err) => {
        console.error('Failed to load irregular verbs:', err);
        this.error.set(true);
        this.loading.set(false);
      }
    });
  }

  updateVerbCount() {
    this.verbCount.set(this.allVerbs.length);

    // Calculate max possible questions
    const selectedTensesCount = this.allTenses.filter(t => this.selectedTenses[t]).length;
    const selectedPronounsCount = this.allPronouns.filter(p => this.selectedPronouns[p]).length;
    this.maxQuestions.set(this.allVerbs.length * selectedTensesCount * selectedPronounsCount);
  }

  getTenseLabel(tense: VerbTense): string {
    switch (tense) {
      case 'present': return 'Present';
      case 'imperfect': return 'Imperfect';
      case 'preterite': return 'Preterite';
      case 'pluperfect': return 'Pluperfect';
      case 'future': return 'Future';
      case 'conditional': return 'Conditional';
      default: return 'Unknown';
    }
  }

  canStart(): boolean {
    const hasTense = this.allTenses.some(t => this.selectedTenses[t]);
    const hasPronoun = this.allPronouns.some(p => this.selectedPronouns[p]);
    return hasTense && hasPronoun && this.verbCount() > 0;
  }

  startPractice() {
    if (!this.canStart()) return;

    const selectedTensesList = this.allTenses.filter(t => this.selectedTenses[t]);
    const selectedPronounsList = this.allPronouns.filter(p => this.selectedPronouns[p]);
    const targetCount = Math.min(this.questionCount, this.maxQuestions());

    const quiz = this.generateQuiz(this.allVerbs, selectedTensesList, selectedPronounsList, targetCount);
    this.quizService.loadQuiz(quiz);
    this.router.navigate(['/quiz/q/0']);
  }

  private generateQuiz(
    verbs: IrregularVerb[],
    tenses: VerbTense[],
    pronouns: VerbPronoun[],
    targetCount: number
  ) {
    const questions: any[] = [];
    const usedCombinations = new Set<string>();

    let attempts = 0;
    const maxAttempts = targetCount * 20;

    while (questions.length < targetCount && attempts < maxAttempts) {
      attempts++;

      const verb = verbs[Math.floor(Math.random() * verbs.length)];
      const tense = tenses[Math.floor(Math.random() * tenses.length)];
      const pronoun = pronouns[Math.floor(Math.random() * pronouns.length)];

      const key = `${verb.verb}-${pronoun}-${tense}`;

      if (usedCombinations.has(key)) {
        continue;
      }

      // Check if the tense exists in the verb's conjugations
      const answer = verb.conjugations[pronoun][tense];
      if (!answer) {
        continue; // Skip if this tense/pronoun combination doesn't exist
      }

      usedCombinations.add(key);

      const tenseLabel = this.getTenseLabel(tense);
      const hiddenVerb = '?'.repeat(verb.verb.length);
      const question = {
        id: `irregular-verb-${questions.length}`,
        type: 'spell' as const,
        prompt: `${pronoun} (${hiddenVerb} - ${verb.translation}) [${tenseLabel}]`,
        answer: answer,
        verb: verb.verb,
        examples: verb.examples
      };

      questions.push(question);
    }

    // Shuffle questions
    this.shuffleArray(questions);

    return {
      id: 'spell-irregular-verbs',
      title: `Spell Irregular Verbs (${questions.length} questions)`,
      questions
    };
  }

  onSelectionChange() {
    this.updateVerbCount();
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