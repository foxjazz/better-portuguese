import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output, signal, ViewChild, ElementRef, OnInit, OnChanges, SimpleChanges, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SpellQuestion } from '../../core/models/quiz.models';
import { QuizService } from '../../core/services/quiz.service';
import { scrubUserInput } from '../../core/utils/input-scrubber';
import { ScrubInputDirective } from '../directives/scrub-input.directive';

@Component({
  standalone: true,
  selector: 'app-spell-word',
  imports: [CommonModule, FormsModule, ScrubInputDirective],
  template: `
    <div class="spellContainer">
      <div class="prompt">
        <span>{{ getPrompt() }}</span>
        <span class="prompt-example" *ngIf="question.example">({{ question.example }})</span>
        <button
          class="hintBtn"
          (click)="toggleHint()"
          *ngIf="!showFeedback()"
          title="Reveal the verb"
        >
          💡
        </button>
        <button
          class="examplesBtn"
          (click)="toggleExamples()"
          *ngIf="question.examples"
          title="Show examples"
        >
          {{ showExamples() ? 'Hide examples' : 'Show examples' }}
        </button>
      </div>

      <div class="examplesPanel" *ngIf="showExamples() && question.examples">
        <div class="examplesHeader">Examples</div>
        <div class="examplesGrid">
          <div class="examplesPronoun" *ngFor="let pronoun of getExamplePronouns()">
            <div class="examplesPronounTitle">{{ pronoun }}</div>
            <ul class="examplesList">
              <li *ngFor="let ex of getExamplesForPronoun(pronoun)">
                <span class="tense">{{ getTenseLabel(ex[0]) }}:</span>
                <span class="exampleText">{{ ex[1] }}</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div class="imageWrap" *ngIf="question.imageUrl">
        <img [src]="question.imageUrl" [alt]="question.answer" />
      </div>

      <div class="inputWrapper">
        <input
          #spellInput
          type="text"
          class="spellInput"
          [(ngModel)]="userInput"
          (keydown.enter)="handleEnter()"
          (keydown.arrowLeft)="goPrevious.emit()"
          (keydown.arrowRight)="goNext.emit()"
          (keydown.arrowDown)="displayAnswer()"
          [disabled]="showFeedback() && isCorrect()"
          placeholder="Type the word..."
          autocomplete="off"
          autocapitalize="off"
          spellcheck="false"
          appScrubInput
        />
        <button
          class="checkBtn"
          (click)="submit()"
          *ngIf="userInput.trim() && !showFeedback()"
          [disabled]="!userInput.trim()"
        >
          Check
        </button>
        <button
          class="displayBtn"
          (click)="displayAnswer()"
          *ngIf="!showFeedback()"
        >
          Display Answer
        </button>
        <button
          class="skipBtn"
          (click)="skip()"
        >
          Skip
        </button>
      </div>

      <!-- Feedback panel -->
      <div class="feedbackPanel" *ngIf="showFeedback()">
        <div class="feedbackContent" [class.correct]="isCorrect()">
          <div class="feedbackTitle" *ngIf="isCorrect()">✓ Correct!</div>
          <div class="feedbackTitle error" *ngIf="!isCorrect() && !isDisplaying()">✗ Incorrect</div>

          <div class="answerBox" *ngIf="!isCorrect() || isDisplaying()">
            <div class="label" *ngIf="!isCorrect() && !isDisplaying()">The correct spelling is:</div>
            <div class="correctAnswer">{{ question.answer }}</div>
          </div>

          <button
            class="retryBtn"
            (click)="retry()"
            *ngIf="!isCorrect() && !isDisplaying()"
          >
            Try again
          </button>
        </div>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: [`
    .spellContainer {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .prompt {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      padding: 12px;
      background: rgba(59, 130, 246, 0.1);
      border: 1px solid rgba(59, 130, 246, 0.3);
      border-radius: 8px;
      color: #e6edf3;
      font-size: 14px;
    }

    .prompt-example {
      color: #a8b3cf;
      font-size: 12px;
      margin-left: auto;
      white-space: nowrap;
    }

    .hintBtn {
      padding: 4px 8px;
      border: none;
      border-radius: 4px;
      background: transparent;
      color: #fff;
      font-size: 18px;
      cursor: pointer;
      transition: background 0.2s;
      flex-shrink: 0;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .hintBtn:hover {
      background: rgba(59, 130, 246, 0.3);
    }

    .examplesBtn {
      padding: 6px 10px;
      border: 1px solid #1f2937;
      border-radius: 6px;
      background: #111827;
      color: #e6edf3;
      font-size: 12px;
      cursor: pointer;
      transition: all 0.2s;
      flex-shrink: 0;
    }

    .examplesBtn:hover {
      border-color: #334155;
      background: #1f2937;
    }

    .examplesPanel {
      border-radius: 8px;
      border: 1px solid #1f2937;
      background: #0b1220;
      padding: 12px;
    }

    .examplesHeader {
      font-weight: 600;
      margin-bottom: 8px;
      color: #e6edf3;
      font-size: 13px;
    }

    .examplesGrid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 12px;
    }

    .examplesPronoun {
      border: 1px solid #1f2937;
      border-radius: 6px;
      padding: 8px;
      background: #0f1623;
    }

    .examplesPronounTitle {
      font-weight: 600;
      color: #a8b3cf;
      font-size: 12px;
      margin-bottom: 6px;
      text-transform: uppercase;
    }

    .examplesList {
      list-style: none;
      padding: 0;
      margin: 0;
      display: flex;
      flex-direction: column;
      gap: 6px;
      font-size: 12px;
      color: #e6edf3;
    }

    .imageWrap {
      display: flex;
      justify-content: center;
      align-items: center;
      padding: 8px;
      border-radius: 10px;
      border: 1px solid #1f2937;
      background: #0b1220;
    }

    .imageWrap img {
      max-width: 300px;
      max-height: 300px;
      width: 100%;
      height: auto;
      border-radius: 8px;
      object-fit: contain;
    }

    .tense {
      font-weight: 600;
      color: #60a5fa;
      margin-right: 6px;
    }

    .exampleText {
      color: #e6edf3;
    }

    .inputWrapper {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }

    .spellInput {
      flex: 1;
      min-width: 200px;
      padding: 12px 14px;
      border: 1px solid #1f2937;
      border-radius: 8px;
      background: #0f1623;
      color: #e6edf3;
      font-size: 16px;
      font-family: inherit;
    }

    .spellInput:focus {
      outline: none;
      border-color: #3b82f6;
      box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.1);
    }

    .spellInput:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    .spellInput::placeholder {
      color: #64748b;
    }

    .checkBtn, .displayBtn, .skipBtn {
      padding: 12px 20px;
      border: none;
      border-radius: 8px;
      color: #fff;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.2s;
    }

    .checkBtn {
      background: #3b82f6;
    }

    .checkBtn:hover:not(:disabled) {
      background: #2563eb;
    }

    .displayBtn {
      background: #8b5cf6;
    }

    .displayBtn:hover {
      background: #7c3aed;
    }

    .skipBtn {
      background: #64748b;
    }

    .skipBtn:hover:not(:disabled) {
      background: #475569;
    }

    .checkBtn:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    .feedbackPanel {
      border-radius: 8px;
      border: 1px solid #1f2937;
      background: #0b1220;
      padding: 12px;
    }

    .feedbackContent {
      border: 1px solid #ef4444;
      background: rgba(239, 68, 68, 0.1);
      border-radius: 6px;
      padding: 12px;
    }

    .feedbackContent.correct {
      border-color: #10b981;
      background: rgba(16, 185, 129, 0.1);
    }

    .feedbackTitle {
      font-weight: 600;
      margin-bottom: 8px;
      color: #10b981;
    }

    .feedbackTitle.error {
      color: #ef4444;
    }

    .answerBox {
      margin: 8px 0;
      padding: 8px;
      background: rgba(0, 0, 0, 0.3);
      border-radius: 4px;
    }

    .label {
      font-size: 12px;
      color: #a8b3cf;
      margin-bottom: 6px;
    }

    .correctAnswer {
      font-size: 16px;
      font-weight: 600;
      color: #fbbf24;
    }

    .retryBtn {
      width: 100%;
      padding: 8px;
      margin-top: 8px;
      border-radius: 6px;
      border: none;
      background: #ef4444;
      color: #fff;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.2s;
    }

    .retryBtn:hover {
      background: #dc2626;
    }
  `]
})
export class SpellWordComponent implements OnInit, OnChanges {
  @Input({ required: true }) question!: SpellQuestion;
  @Output() answered = new EventEmitter<void>();
  @Output() goPrevious = new EventEmitter<void>();
  @Output() goNext = new EventEmitter<void>();
  @ViewChild('spellInput') spellInput!: ElementRef<HTMLInputElement>;

  userInput = '';
  showFeedback = signal(false);
  isCorrect = signal(false);
  isDisplaying = signal(false);
  showHint = signal(false);
  showExamples = signal(false);
  errorCount = 0;

  constructor(private quizSvc: QuizService) { }

  ngOnInit() {
    this.initializeQuestion();
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['question'] && !changes['question'].firstChange) {
      this.userInput = '';
      this.showFeedback.set(false);
      this.isCorrect.set(false);
      this.isDisplaying.set(false);
      this.showHint.set(false);
      this.showExamples.set(false);
      this.errorCount = 0;
      this.initializeQuestion();
    }
  }

  private initializeQuestion() {
    const prev = this.quizSvc.getAnswer(this.question.id);
    if (prev?.type === 'spell') {
      this.userInput = scrubUserInput(prev.answer);
      this.errorCount = prev.errorCount || 0;
    } else {
      this.userInput = '';
      this.errorCount = 0;
    }
    setTimeout(() => this.spellInput?.nativeElement?.focus(), 0);
  }

 getPrompt(): string {
  const basePrompt = this.question.prompt;
  const verb = this.question.verb || '';
  
  console.log('basePrompt:', basePrompt);
  console.log('verb:', verb);
  console.log('showHint:', this.showHint());
  
  if (this.showHint()) {
    // Replace ???? with the actual verb
    const result = basePrompt.replace(/\?+/g, verb);
    console.log('result after replace:', result);
    return result;
  }
  return basePrompt;
}

  toggleHint() {
    this.showHint.update(v => !v);
  }

  toggleExamples() {
    this.showExamples.update(v => !v);
  }

  getExamplePronouns(): string[] {
    if (!this.question.examples) return [];
    return Object.keys(this.question.examples);
  }

  getExamplesForPronoun(pronoun: string): [string, string][] {
    if (!this.question.examples) return [];
    return Object.entries(this.question.examples[pronoun] || {});
  }

  getTenseLabel(tense: string): string {
    const labels: Record<string, string> = {
      present: 'Present',
      imperfect: 'Imperfect',
      preterite: 'Preterite',
      pluperfect: 'Pluperfect',
      future: 'Future',
      conditional: 'Conditional'
    };
    return labels[tense] || tense;
  }

  submit() {
    this.userInput = scrubUserInput(this.userInput);
    if (!this.userInput.trim()) return;

    const normalized = this.normalizeSpellAnswer(this.userInput);
    const correctNormalized = this.normalizeSpellAnswer(this.question.answer);
    const correct = normalized === correctNormalized;

    this.isCorrect.set(correct);
    this.showFeedback.set(true);
    
    if (!correct) {
      this.errorCount++;
    }
    
    this.persist();

    if (correct) {
      setTimeout(() => this.answered.emit(), 800);
    }
  }

  handleEnter() {
    if (this.showFeedback() && this.isDisplaying()) {
      this.retry();
    } else if (this.showFeedback() && !this.isCorrect()) {
      this.retry();
    } else if (!this.showFeedback()) {
      this.submit();
    }
  }

  retry() {
    this.userInput = '';
    this.showFeedback.set(false);
    this.isCorrect.set(false);
    this.isDisplaying.set(false);
    this.showHint.set(false);
    setTimeout(() => this.spellInput?.nativeElement?.focus(), 0);
  }

  skip() {
    this.answered.emit();
  }

  displayAnswer() {
    this.isDisplaying.set(true);
    this.showFeedback.set(true);
  }

  private persist() {
    const cleaned = scrubUserInput(this.userInput);
    const normalized = this.normalizeSpellAnswer(cleaned);
    const correctNormalized = this.normalizeSpellAnswer(this.question.answer);
    const correct = normalized === correctNormalized;
    
    this.quizSvc.setAnswer(this.question.id, {
      type: 'spell',
      answer: cleaned.trim(),
      correctAnswer: this.question.answer,
      isCorrect: correct,
      wasIncorrect: !correct,
      errorCount: this.errorCount
    });
  }

  private normalizeSpellAnswer(input: string): string {
    const trimmed = scrubUserInput(input).trim().toLowerCase();
    const pronouns = [
      'eu',
      'tu',
      'ele',
      'ela',
      'você',
      'voce',
      'nós',
      'nos',
      'a gente',
      'vocês',
      'voces',
      'eles',
      'elas'
    ];
    const pattern = new RegExp(`^(${pronouns.join('|')})[\s,]+`, 'i');
    const withoutPronoun = trimmed.replace(pattern, '').trim();
    const firstToken = withoutPronoun.split(/\s+/)[0] || '';
    return firstToken.replace(/[.,;:!?]+$/g, '').trim();
  }
}