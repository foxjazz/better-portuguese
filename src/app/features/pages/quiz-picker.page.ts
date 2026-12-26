import { Component, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';

import { Quiz } from '../../core/models/quiz.models';
import { QuizService } from '../../core/services/quiz.service';
import { INTERACTIVE_PHRASE_SETS } from '../data/interactive-phrases.config';

type QuizPack = { quizzes: Quiz[] };

@Component({
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="container">
      <h1 class="title">Quizzes to learn Portuguese</h1>
      
      <!-- FLASH CARDS SECTION -->
      <div class="section">
        <h2 class="section-title">Flash Cards</h2>
        
        <div class="category">
          <h3 class="category-title">Phrases</h3>
          <button class="flash-btn" (click)="goToFlashCards()">Practice with Flash Cards</button>
          <button class="flash-btn" (click)="goToFlashCardsReflexive()">Flash Reflexives</button>
        </div>

        <div class="category">
          <h3 class="category-title">Interactive Phrases</h3>
          <button
            class="flash-btn"
            *ngFor="let item of interactivePhraseSets"
            (click)="goToInteractivePhrases(item.id)"
          >
            {{ item.label }}
          </button>
        </div>
      </div>

      <!-- SPELLING SECTION -->
      <div class="section">
        <h2 class="section-title">Spelling Practice</h2>
        
        <div class="category">
          <h3 class="category-title">Nouns</h3>
          <button class="spell-btn" (click)="goToSpellNouns()">Spell Nouns</button>
        </div>
        
        <div class="category">
          <h3 class="category-title">Verbs</h3>
          <button class="spell-btn" (click)="goToSpellIt()">Verb Conjugations</button>
          <button class="spell-btn" (click)="goToSpellVerbEndings()">Verb Endings</button>
          <button class="spell-btn" (click)="goToSpellIrregularVerbs()">Irregular Verbs</button>
        </div>
        
        <div class="category">
          <h3 class="category-title">Adjectives</h3>
          <button class="spell-btn" (click)="goToSpellAdjectives()">Spell Adjectives</button>
        </div>
        
        <div class="category">
          <h3 class="category-title">Vocabulary</h3>
          <button class="spell-btn" (click)="goToSpellPositionalWords()">Spell Positional Words</button>
        </div>
        
        <div class="category">
          <h3 class="category-title">Adverbs & Sets</h3>
          <button class="spell-btn" (click)="goToSpellSets()">Spelling Sets 1-19</button>
        </div>
      </div>

      <!-- MULTIPLE CHOICE SECTION -->
      <div class="section">
        <h2 class="section-title">Multiple Choice</h2>
        
        <div class="category">
          <h3 class="category-title">Nouns</h3>
          <button class="mcq-btn" (click)="goToNounsMcq()">Nouns (Common, Food, Kitchen)</button>
        </div>

        <div class="category">
          <h3 class="category-title">Adjectives</h3>
          <button class="mcq-btn" (click)="goToAdjectivesMcq()">Adjectives</button>
        </div>

        <div class="category">
          <h3 class="category-title">Adverbs</h3>
          <button class="mcq-btn" (click)="goToAdverbsMcq()">Adverbs</button>
        </div>

        <div class="category">
          <h3 class="category-title">Verbs</h3>
          <button class="mcq-btn" (click)="goToVerbSets()">Verb Sets 1-5</button>
          <button class="mcq-btn" (click)="goToArVerbMeanings()">AR Verb Meanings</button>
          <button class="mcq-btn" (click)="goToErVerbMeanings()">ER Verb Meanings</button>
          <button class="mcq-btn" (click)="goToIrVerbMeanings()">IR Verb Meanings</button>
        </div>

        <div class="category">
          <h3 class="category-title">Vocabulary</h3>
          <button class="mcq-btn" (click)="goToPositionalMcq()">Positional Words</button>
        </div>
      </div>

      <!-- MATCHING SECTION -->
      <div class="section">
        <h2 class="section-title">Matching Practice</h2>
        
        <div class="category">
          <h3 class="category-title">Nouns</h3>
          <button class="match-btn" (click)="goToMatchNouns()">Match Nouns</button>
        </div>
        
        <div class="category">
          <h3 class="category-title">Adjectives</h3>
          <button class="match-btn" (click)="goToMatchAdjectives()">Match Adjectives</button>
        </div>
        
        <div class="category">
          <h3 class="category-title">Verbs</h3>
          <button class="match-btn" (click)="goToMatchVerbs()">Match Verbs Sets</button>
          <button class="match-btn" (click)="goToMixVerbs()">Match Verbs Mixed</button>
        </div>

        <div class="category">
          <h3 class="category-title">Vocabulary</h3>
          <button class="match-btn" (click)="goToMatchPositional()">Match Positional Words</button>
        </div>
      </div>

      <!-- STORIES SECTION -->
      <div class="section">
        <h2 class="section-title">Reading Practice</h2>
        
        <div class="category">
          <h3 class="category-title">Stories</h3>
          <button class="story-btn" (click)="goToStoriesPicker()">📖 Read Stories</button>
        </div>
      </div>

      <!-- COMPLETE THE SENTENCE SECTION -->
      <div class="section">
        <h2 class="section-title">Complete the Sentence</h2>
        
        <div class="category">
          <h3 class="category-title">Verb Exercises</h3>
          <button class="exercise-btn" (click)="goToCorrectSentence()">
            Exercise 1: ser, estar, caminhar, andar, falar, dizer, deitar, dormir, subir, levar, limpar, cozinhar, abrir, levantar, correr, nadar, achar, saber, lavar
          </button>
          <button class="exercise-btn" (click)="goToCorrectSentenceSet('verbSetIrregularPresent1.json')">
            Exercise 2: present tense irregulars (ter, ir, vir, dar, fazer)
          </button>
          <button class="exercise-btn" (click)="goToCorrectSentenceSet('VerbSetFutureCommon.json')">
            Exercise 3: future tense common verbs (irei, terei, levarei, farei...)
          </button>
          <button class="exercise-btn" (click)="goToCorrectSentenceSet('VerbSetPastCommon.json')">
            Exercise 4: past tense common verbs (fui, tive, levei, fiz...)
          </button>
        </div>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: [`
    .container {
      max-width: 1200px;
      margin: 0 auto;
      padding: 64px 20px 40px;
      background: linear-gradient(135deg, #0f1623 0%, #1a1f35 100%);
      min-height: 100vh;
    }

    .title {
      text-align: center;
      font-size: 36px;
      font-weight: 700;
      color: #e6edf3;
      margin: 16px 0 40px;
      text-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
      grid-column: 1 / -1;
    }

    .container {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 20px;
      grid-auto-flow: row;
    }

    .container > .title {
      grid-column: 1 / -1;
    }

    .section {
      background: #111827;
      border-radius: 16px;
      padding: 20px;
      border: 1px solid #1f2937;
    }

    .section-title {
      font-size: 18px;
      font-weight: 600;
      color: #60a5fa;
      margin-bottom: 16px;
      text-transform: uppercase;
      letter-spacing: 1px;
    }

    .category {
      margin-bottom: 16px;
    }

    .category-title {
      font-size: 12px;
      font-weight: 600;
      color: #a8b3cf;
      margin-bottom: 8px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .spell-btn, .mcq-btn, .match-btn, .exercise-btn {
      padding: 8px 16px;
      border-radius: 6px;
      border: none;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s;
      margin-right: 8px;
      margin-bottom: 6px;
      display: inline-block;
      font-size: 12px;
    }

    .spell-btn {
      background: #8b5cf6;
      color: #fff;
      border: 1px solid #7c3aed;
    }

    .spell-btn:hover {
      background: #7c3aed;
      transform: translateY(-2px);
      box-shadow: 0 4px 12px rgba(123, 58, 237, 0.3);
    }

    .mcq-btn {
      background: #3b82f6;
      color: #fff;
      border: 1px solid #2563eb;
    }

    .mcq-btn:hover {
      background: #2563eb;
      transform: translateY(-2px);
      box-shadow: 0 4px 12px rgba(37, 99, 235, 0.3);
    }

    .match-btn {
      background: #06b6d4;
      color: #fff;
      border: 1px solid #0891b2;
    }

    .match-btn:hover {
      background: #0891b2;
      transform: translateY(-2px);
      box-shadow: 0 4px 12px rgba(8, 145, 178, 0.3);
    }

    .exercise-btn {
      background: #f59e0b;
      color: #fff;
      border: 1px solid #d97706;
      text-align: left;
      width: 100%;
    }

    .exercise-btn:hover {
      background: #d97706;
      transform: translateY(-2px);
      box-shadow: 0 4px 12px rgba(217, 119, 6, 0.3);
    }

    .flash-btn {
      padding: 8px 16px;
      border-radius: 6px;
      border: none;
      background: #10b981;
      color: #fff;
      font-weight: 600;
      font-size: 12px;
      cursor: pointer;
      transition: all 0.2s;
      margin-right: 8px;
      margin-bottom: 6px;
      display: inline-block;
      border: 1px solid #059669;
    }

    .flash-btn:hover {
      background: #059669;
      transform: translateY(-2px);
      box-shadow: 0 4px 12px rgba(16, 185, 129, 0.3);
    }

    .story-btn {
      padding: 8px 16px;
      border-radius: 6px;
      border: none;
      background: #f59e0b;
      color: #fff;
      font-weight: 600;
      font-size: 12px;
      cursor: pointer;
      transition: all 0.2s;
      margin-right: 8px;
      margin-bottom: 6px;
      display: inline-block;
      border: 1px solid #d97706;
    }

    .story-btn:hover {
      background: #d97706;
      transform: translateY(-2px);
      box-shadow: 0 4px 12px rgba(245, 158, 11, 0.3);
    }

    @media (max-width: 900px) {
      .container > div {
        grid-template-columns: 1fr;
      }
    }

    @media (max-width: 600px) {
      .title {
        font-size: 24px;
        margin-bottom: 30px;
      }

      .section-title {
        font-size: 14px;
      }

      .container > div {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class QuizPickerPage implements OnInit {
  readonly interactivePhraseSets = INTERACTIVE_PHRASE_SETS;
  quizzes = signal<Quiz[]>([
    {
      id: 'test',
      title: 'TEST — Present Tense (demo)',
      questions: [
        {
          id: 'q1',
          type: 'mcq',
          prompt: 'Present (I): to speak',
          choices: [
            { id: 'a', text: 'falo' },
            { id: 'b', text: 'falei' },
            { id: 'c', text: 'falarei' },
            { id: 'd', text: 'vou falar' }
          ],
          correctChoiceId: 'a'
        }
      ]
    }
  ]);
  loading = signal(false);
  error = signal(false);

  constructor(
    private http: HttpClient,
    private router: Router,
    private quizSvc: QuizService
  ) {}

  ngOnInit(): void {
    // IMPORTANT: public/quizzes/... is served at /quizzes/...
    console.log('QuizPickerPage initialized');
    this.http.get<QuizPack>('/quizzes/pt-verb-tenses.json').subscribe({
      next: (pack) => {
        console.log('HTTP request successful, quizzes loaded:', pack);
        if (pack && pack.quizzes && pack.quizzes.length > 0) {
          this.quizzes.set(pack.quizzes);
          console.log('Quizzes updated:', this.quizzes().length);
        } else {
          console.warn('No quizzes in response');
        }
      },
      error: (err) => {
        console.error('HTTP request failed:', err);
        console.log('Using fallback test data, count:', this.quizzes().length);
      },
    });
  }
goToSpellIt(): void {
  this.router.navigateByUrl('/spell-it');
}
goToSpellNouns(): void {
  this.router.navigateByUrl('/spell-nouns');
}
goToSpellAdjectives(): void {
  this.router.navigateByUrl('/spell-adjectives');
}
goToMatchAdjectives(): void {
  this.router.navigateByUrl('/match-adjectives');
}

goToMatchNouns(): void {
  this.router.navigateByUrl('/match-nouns');
}

goToSpellIrregularVerbs(): void {
  this.router.navigateByUrl('/spell-irregular-verbs');
}
  start(quiz: Quiz): void {
    this.quizSvc.loadQuiz(quiz);
    this.router.navigateByUrl('/quiz/q/0');
  }

  goToMatchVerbs(): void {
    this.router.navigateByUrl('/match-verbs');
  }

  goToMixVerbs(): void {
    this.router.navigateByUrl('/mix-verbs');
  }

  goToVerbSets(): void {
    this.router.navigateByUrl('/verb-sets');
  }

  goToSpellSets(): void {
    this.router.navigateByUrl('/spell-sets');
  }

  goToSpellVerbEndings(): void {
    this.router.navigateByUrl('/spell-verb-endings');
  }

  goToArVerbMeanings(): void {
    this.router.navigateByUrl('/ar-verb-meanings');
  }

  goToErVerbMeanings(): void {
    this.router.navigateByUrl('/er-verb-meanings');
  }

  goToIrVerbMeanings(): void {
    this.router.navigateByUrl('/ir-verb-meanings');
  }

  goToPositionalMcq(): void {
    this.router.navigateByUrl('/positional-mcq');
  }

  goToMatchPositional(): void {
    this.router.navigateByUrl('/match-positional');
  }

  goToSpellPositionalWords(): void {
    this.router.navigateByUrl('/spell-positional-words');
  }

  goToNounsMcq(): void {
    this.router.navigateByUrl('/nouns-mcq');
  }

  goToAdjectivesMcq(): void {
    this.router.navigateByUrl('/adjectives-mcq');
  }

  goToAdverbsMcq(): void {
    this.router.navigateByUrl('/adverbs-mcq');
  }

  goToFlashCards(): void {
    this.router.navigateByUrl('/flash-cards');
  }

  goToFlashCardsReflexive(): void {
    this.router.navigateByUrl('/flash-cards-reflexive');
  }

  goToInteractivePhrases(id: string): void {
    this.router.navigate(['/interactive-phrases', id]);
  }

  goToCorrectSentence(): void {
    this.router.navigateByUrl('/correct-sentence');
  }

  goToCorrectSentenceSet(setFile: string): void {
    this.router.navigate(['/correct-sentence'], { queryParams: { set: setFile } });
  }

  goToStoriesPicker(): void {
    this.router.navigateByUrl('/stories-picker');
  }
}
