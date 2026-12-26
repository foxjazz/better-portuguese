import { ChangeDetectorRef, Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { QuizService } from '../../core/services/quiz.service';

@Component({
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="card">
      <div class="h">Results</div>
      <div class="s">{{ percentage }}% Success</div>
      <div class="scoreDetail">{{ score.correct }} / {{ score.total }} correct</div>
      <div class="errors" *ngIf="errorCount > 0">Typing mistakes: {{ errorCount }}</div>

      <div class="incorrectList" *ngIf="incorrectAnswers.length > 0">
        <div class="incorrectTitle">Questions to Review:</div>
        <div class="incorrectItem" *ngFor="let item of incorrectAnswers">
          <div class="incorrectPrompt">{{ item.prompt }}</div>
          <div class="incorrectComparison">
            <span class="userAnswer">{{ item.userAnswer }}</span>
            <span class="arrow">→</span>
            <span class="correctAnswer">{{ item.correctAnswer }}</span>
          </div>
          <div class="incorrectExamples" *ngIf="item.examples?.length">
            <div class="example" *ngFor="let ex of item.examples">{{ ex }}</div>
          </div>
          <div class="incorrectExampleLine">
            <span class="label">Example:</span>
            <span class="value">{{ item.exampleLookup || '—' }}</span>
          </div>
        </div>
      </div>

      <div class="row">
        <button (click)="restart()" class="restartBtn">Restart</button>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: [`
    .card { border:1px solid #1f2937; background:#0f1623; border-radius:16px; padding:16px; }
    .h { font-size: 20px; font-weight: 800; margin-bottom: 8px; }
    .s { color:#a8b3cf; margin-bottom: 4px; font-size: 18px; font-weight: 600; }
    .scoreDetail { color:#10b981; font-size: 14px; margin-bottom: 12px; }
    .errors { color:#ef4444; font-size: 14px; margin-bottom: 12px; }
    .incorrectList {
      margin: 16px 0;
      padding: 12px;
      background: rgba(239, 68, 68, 0.1);
      border: 1px solid rgba(239, 68, 68, 0.3);
      border-radius: 8px;
    }
    .incorrectTitle {
      font-weight: 700;
      color: #ef4444;
      margin-bottom: 12px;
      font-size: 16px;
    }
    .incorrectItem {
      margin-bottom: 12px;
      padding: 8px;
      background: rgba(15, 22, 35, 0.6);
      border-radius: 6px;
    }
    .incorrectItem:last-child { margin-bottom: 0; }
    .incorrectPrompt {
      color: #a8b3cf;
      font-size: 13px;
      margin-bottom: 6px;
    }
    .incorrectComparison {
      display: flex;
      align-items: center;
      gap: 8px;
      font-family: monospace;
    }
    .incorrectExamples {
      margin-top: 8px;
      color: #9ca3af;
      font-size: 12px;
      display: grid;
      gap: 4px;
    }
    .incorrectExamples .example {
      padding-left: 2px;
    }
    .incorrectExampleLine {
      margin-top: 8px;
      color: #9ca3af;
      font-size: 12px;
      display: flex;
      gap: 6px;
      align-items: baseline;
    }
    .incorrectExampleLine .label {
      color: #94a3b8;
      font-weight: 600;
    }
    .userAnswer {
      color: #ef4444;
      text-decoration: line-through;
      font-size: 14px;
    }
    .arrow {
      color: #64748b;
      font-size: 12px;
    }
    .correctAnswer {
      color: #10b981;
      font-weight: 600;
      font-size: 14px;
    }
    .restartBtn { 
      padding: 10px 20px; 
      border-radius: 12px; 
      border: 1px solid #3b82f6; 
      background: #0f1623; 
      color: #3b82f6; 
      cursor: pointer; 
      font-weight: 600; 
      transition: all 0.2s;
    }
    .restartBtn:hover { 
      background: #3b82f6; 
      color: #0f1623; 
    }
  `]
})
export class ResultsPage implements OnInit {
  score = { correct: 0, total: 0 };
  errorCount = 0;
  percentage = 0;
  incorrectAnswers: Array<{ prompt: string; userAnswer: string; correctAnswer: string; examples?: string[]; exampleLookup?: string | null }> = [];
  private exampleMap = new Map<string, string>();

  constructor(
    private quizSvc: QuizService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {
    this.score = this.quizSvc.computeScore();
    this.errorCount = this.quizSvc.computeErrors();
    this.percentage = this.score.total > 0 ? Math.round((this.score.correct / this.score.total) * 100) : 0;
    this.incorrectAnswers = this.quizSvc.getIncorrectAnswers().map((item) => ({
      ...item,
      exampleLookup: item.examples?.[0] ?? ''
    }));
  }

  ngOnInit(): void {
    console.log('[Results] loading verb examples');
    this.loadVerbExamples();
  }

  private loadVerbExamples(): void {
    const urls = [
      '/dictionary/verbEndingExample.json',
      'dictionary/verbEndingExample.json',
      './dictionary/verbEndingExample.json'
    ];

    this.fetchFirstOk(urls)
      .then((rows) => {
        console.log('[Results] verb examples loaded:', rows?.length ?? 0);
        this.exampleMap.clear();
        for (const row of rows || []) {
          const key = (row.pt || '').trim().toLowerCase();
          if (key && row.example) this.exampleMap.set(key, row.example);
        }
        this.applyLookupExamples();
        this.cdr.detectChanges();
      })
      .catch(() => {
        console.log('[Results] verb examples failed to load');
        // Silently ignore lookup failures
      });
  }

  private async fetchFirstOk(
    urls: string[]
  ): Promise<Array<{ pt: string; example: string }>> {
    for (const url of urls) {
      try {
        const res = await fetch(url);
        if (!res.ok) continue;
        return await res.json();
      } catch {
        // try next
      }
    }
    return [];
  }

  private applyLookupExamples(): void {
    if (!this.incorrectAnswers.length) return;

    this.incorrectAnswers = this.incorrectAnswers.map((item) => {
      if (item.examples?.length) {
        console.log('[Results] example from question:', item.correctAnswer, item.examples[0]);
        return { ...item, exampleLookup: item.examples[0], examples: item.examples };
      }

      const quoted = this.extractQuoted(item.prompt);
      const candidates = [item.correctAnswer, item.userAnswer, quoted]
        .map((v) => this.normalizeLookup(v))
        .filter(Boolean);

      for (const candidate of candidates) {
        const example = this.exampleMap.get(candidate);
        if (example) {
          console.log('[Results] example matched:', candidate, example);
          return { ...item, exampleLookup: example, examples: [example] };
        }
      }

      console.log('[Results] no example match for:', item.correctAnswer, candidates);
      return { ...item, exampleLookup: item.exampleLookup ?? '' };
    });

    this.cdr.detectChanges();
  }

  private extractQuoted(prompt: string): string {
    if (!prompt) return '';
    const match = prompt.match(/'([^']+)'/);
    return match?.[1] ?? '';
  }

  private normalizeLookup(value?: string): string {
    if (!value) return '';
    let v = value.trim().toLowerCase();
    v = v.replace(/^['"]|['"]$/g, '');
    v = v.split('(')[0].trim();
    v = v.split('/')[0].trim();
    v = v.split(';')[0].trim();
    v = v.split(',')[0].trim();
    v = v.replace(/[.,;:!?]+$/g, '').trim();
    return v;
  }

  restart(): void {
    const quiz = this.quizSvc.getQuiz();
    
    // Navigate to the appropriate quiz picker for a fresh random set
    if (quiz.id.startsWith('match-nouns')) {
      this.router.navigate(['/match-nouns']);
    } else if (quiz.id.startsWith('positional-match')) {
      this.router.navigate(['/match-positional']);
    } else if (quiz.id.startsWith('ar-verb')) {
      this.router.navigate(['/ar-verb-meanings']);
    } else if (quiz.id.startsWith('er-verb')) {
      this.router.navigate(['/er-verb-meanings']);
    } else if (quiz.id.startsWith('ir-verb')) {
      this.router.navigate(['/ir-verb-meanings']);
    } else if (quiz.id.startsWith('nouns-mcq')) {
      this.router.navigate(['/nouns-mcq']);
    } else if (quiz.id.startsWith('adjectives-mcq')) {
      this.router.navigate(['/adjectives-mcq']);
    } else if (quiz.id.startsWith('adverbs-mcq')) {
      this.router.navigate(['/adverbs-mcq']);
    } else if (quiz.id.startsWith('positional-mcq')) {
      this.router.navigate(['/positional-mcq']);
    } else if (quiz.id.startsWith('spell-nouns')) {
      this.router.navigate(['/spell-nouns']);
    } else if (quiz.id.startsWith('spell-positional-words')) {
      this.router.navigate(['/spell-positional-words']);
    } else if (quiz.id.startsWith('spell-adjectives')) {
      this.router.navigate(['/spell-adjectives']);
    } else if (quiz.id.startsWith('spell-irregular-verbs')) {
      this.router.navigate(['/spell-irregular-verbs']);
    } else if (quiz.id.startsWith('spell-it')) {
      this.router.navigate(['/spell-it']);
    } else if (quiz.id.startsWith('spell-verb-endings')) {
      this.router.navigate(['/spell-verb-endings']);
    } else if (quiz.id.startsWith('spell-set')) {
      this.router.navigate(['/spell-sets']);
    } else if (quiz.id.startsWith('positional')) {
      this.router.navigate(['/positional-mcq']);
    } else {
      this.quizSvc.clearAnswers();
      this.router.navigate(['/quiz/q/0']);
    }
  }
}

