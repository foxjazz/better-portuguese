import { Component, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { forkJoin } from 'rxjs';
import { QuizService } from '../../core/services/quiz.service';

interface VerbConjugation {
  verb: string;
  translation: string;
  example?: string;
  conjugations: {
    eu: { present: string; past: string; future: string };
    tu: { present: string; past: string; future: string };
    você: { present: string; past: string; future: string };
    nós: { present: string; past: string; future: string };
    vocês: { present: string; past: string; future: string };
  };
}

type VerbTense = 'present' | 'past' | 'future';
type VerbPronoun = 'eu' | 'tu' | 'você' | 'nós' | 'vocês';
type VerbEnding = 'AR' | 'ER' | 'IR';

@Component({
  standalone: true,
  selector: 'app-spell-verbs',
  imports: [CommonModule, FormsModule],
  template: `
    <div class="wrap">
      <h1 class="h">Verb Conjugation Practice</h1>
      <p class="s">Practice Portuguese verb conjugations with customizable filters</p>

      <div *ngIf="loading()" class="card loading">Loading verbs…</div>
      <div *ngIf="error()" class="card error">Error loading verbs. Please try again.</div>

      <div *ngIf="!loading() && !error()" class="config">
        <!-- Verb Endings -->
        <div class="section">
          <div class="section-header">
            <h3>Verb Endings</h3>
            <button (click)="clearAllEndings()" class="clear-btn">Clear All</button>
          </div>
          <div class="checkGroup">
            <label *ngFor="let ending of allEndings" class="checkbox">
              <input 
                type="checkbox" 
                [(ngModel)]="selectedEndings[ending]"
                (change)="updateVerbCount()"
              />
              <span>-{{ending}} verbs</span>
            </label>
          </div>
        </div>

        <!-- Tenses -->
        <div class="section">
          <div class="section-header">
            <h3>Tenses</h3>
            <button (click)="clearAllTenses()" class="clear-btn">Clear All</button>
          </div>
          <div class="checkGroup">
            <label *ngFor="let tense of allTenses" class="checkbox">
              <input 
                type="checkbox" 
                [(ngModel)]="selectedTenses[tense]"
              />
              <span>{{ getTenseLabel(tense) }}</span>
            </label>
          </div>
        </div>

        <!-- Pronouns -->
        <div class="section">
          <div class="section-header">
            <h3>Pronouns</h3>
            <button (click)="clearAllPronouns()" class="clear-btn">Clear All</button>
          </div>
          <div class="checkGroup">
            <label *ngFor="let pronoun of allPronouns" class="checkbox">
              <input 
                type="checkbox" 
                [(ngModel)]="selectedPronouns[pronoun]"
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
          <p>{{ verbCount() }} verbs available</p>
        </div>

        <!-- Start Button -->
        <div class="actions">
          <button 
            (click)="startPractice()" 
            [disabled]="!canStart()"
            class="startBtn"
          >
            Start Practice
          </button>
        </div>
      </div>

      <div class="back">
        <button (click)="goBack()">Back to Quizzes</button>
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
    }
    
    .s { 
      margin: 0 0 24px; 
      color: #a8b3cf; 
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
    
    .section:last-child {
      margin-bottom: 0;
    }
    
    .section h3 {
      font-size: 16px;
      font-weight: 600;
      margin: 0 0 12px;
      color: #e6edf3;
    }
    
    .checkGroup {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
      gap: 12px;
    }
    
    .checkbox {
      display: flex;
      align-items: center;
      gap: 8px;
      cursor: pointer;
      padding: 8px;
      border-radius: 6px;
      transition: background 0.2s;
    }
    
    .checkbox:hover {
      background: rgba(59, 130, 246, 0.1);
    }
    
    .checkbox input[type="checkbox"] {
      width: 18px;
      height: 18px;
      cursor: pointer;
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
      padding: 12px;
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
      padding: 14px;
      border-radius: 12px;
      border: none;
      background: #3b82f6;
      color: #fff;
      font-weight: 600;
      font-size: 16px;
      cursor: pointer;
      transition: background 0.2s;
    }
    
    .startBtn:hover:not(:disabled) {
      background: #2563eb;
    }
    
    .startBtn:disabled {
      opacity: 0.5;
      cursor: not-allowed;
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
    }
    
    .back button:hover { 
      border-color: #334155; 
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
export class SpellVerbsComponent implements OnInit {
  allEndings: VerbEnding[] = ['AR', 'ER', 'IR'];
  allTenses: VerbTense[] = ['present', 'past', 'future'];
  allPronouns: VerbPronoun[] = ['eu', 'tu', 'você', 'nós', 'vocês'];

  selectedEndings: Record<VerbEnding, boolean> = {
    AR: true,
    ER: true,
    IR: true
  };

  selectedTenses: Record<VerbTense, boolean> = {
    present: true,
    past: false,
    future: false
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
  
  private allVerbs: VerbConjugation[] = [];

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

    const requests = this.allEndings.map(ending => 
      this.http.get<VerbConjugation[]>(`/dictionary/verb-set-${ending}.json`)
    );
    
    forkJoin(requests).subscribe({
      next: (results) => {
        this.allVerbs = results.flat();
        this.updateVerbCount();
        this.loading.set(false);
        console.log('Loaded verbs:', this.allVerbs.length);
      },
      error: (err) => {
        console.error('Failed to load verbs:', err);
        this.error.set(true);
        this.loading.set(false);
      }
    });
  }

  updateVerbCount() {
    const selectedEndingsList = this.allEndings.filter(e => this.selectedEndings[e]);
    const filteredVerbs = this.allVerbs.filter(verb => {
      if (verb.verb.endsWith('ar') && selectedEndingsList.includes('AR')) return true;
      if (verb.verb.endsWith('er') && selectedEndingsList.includes('ER')) return true;
      if (verb.verb.endsWith('ir') && selectedEndingsList.includes('IR')) return true;
      return false;
    });
    this.verbCount.set(filteredVerbs.length);
  }

  clearAllEndings() {
    this.allEndings.forEach(ending => {
      this.selectedEndings[ending] = false;
    });
    this.updateVerbCount();
  }

  clearAllTenses() {
    this.allTenses.forEach(tense => {
      this.selectedTenses[tense] = false;
    });
  }

  clearAllPronouns() {
    this.allPronouns.forEach(pronoun => {
      this.selectedPronouns[pronoun] = false;
    });
  }

  getTenseLabel(tense: VerbTense): string {
    switch (tense) {
      case 'present': return 'Present';
      case 'past': return 'Past';
      case 'future': return 'Future';
    }
  }

  canStart(): boolean {
    const hasEnding = this.allEndings.some(e => this.selectedEndings[e]);
    const hasTense = this.allTenses.some(t => this.selectedTenses[t]);
    const hasPronoun = this.allPronouns.some(p => this.selectedPronouns[p]);
    return hasEnding && hasTense && hasPronoun && this.verbCount() > 0;
  }

  startPractice() {
    if (!this.canStart()) return;

    const selectedEndingsList = this.allEndings.filter(e => this.selectedEndings[e]);
    const selectedTensesList = this.allTenses.filter(t => this.selectedTenses[t]);
    const selectedPronounsList = this.allPronouns.filter(p => this.selectedPronouns[p]);

    // Filter verbs by selected endings
    const filteredVerbs = this.allVerbs.filter(verb => {
      if (verb.verb.endsWith('ar') && selectedEndingsList.includes('AR')) return true;
      if (verb.verb.endsWith('er') && selectedEndingsList.includes('ER')) return true;
      if (verb.verb.endsWith('ir') && selectedEndingsList.includes('IR')) return true;
      return false;
    });

    const quiz = this.generateQuiz(filteredVerbs, selectedTensesList, selectedPronounsList);
    this.quizService.loadQuiz(quiz);
    this.router.navigate(['/quiz/q/0']);
  }

  private generateQuiz(
    verbs: VerbConjugation[], 
    tenses: VerbTense[], 
    pronouns: VerbPronoun[]
  ) {
    const questions: any[] = [];
    const usedCombinations = new Set<string>();

    let attempts = 0;
    while (questions.length < this.questionCount && attempts < this.questionCount * 10) {
      attempts++;
      
      const verb = verbs[Math.floor(Math.random() * verbs.length)];
      const tense = tenses[Math.floor(Math.random() * tenses.length)];
      const pronoun = pronouns[Math.floor(Math.random() * pronouns.length)];
      
      const key = `${verb.verb}-${pronoun}-${tense}`;
      
      if (usedCombinations.has(key)) {
        continue;
      }
      
      usedCombinations.add(key);
      
      const answer = verb.conjugations[pronoun][tense];
      const tenseLabel = this.getTenseLabel(tense);
      const example = verb.example ? ` - ${verb.example}` : '';
      
      questions.push({
        id: `verb-${questions.length}`,
        type: 'spell',
        prompt: `${pronoun} (${verb.verb} - ${verb.translation}${example}) [${tenseLabel}]`,
        answer: answer
      });
    }

    // Shuffle questions
    this.shuffleArray(questions);

    return {
      id: 'verb-conjugation-practice',
      title: 'Verb Conjugation Practice',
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