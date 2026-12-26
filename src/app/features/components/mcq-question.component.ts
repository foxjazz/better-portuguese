import {CommonModule} from '@angular/common';
import { Component, EventEmitter, Input, Output, OnInit, OnChanges, SimpleChanges, signal, ChangeDetectionStrategy } from '@angular/core';
import { McqQuestion } from '../../core/models/quiz.models';
import { QuizService } from '../../core/services/quiz.service';
import {DragDropModule} from '@angular/cdk/drag-drop';

@Component({
  standalone: true,
  selector: 'app-mcq-question',
  imports: [DragDropModule,CommonModule],
  template: `
    <div class="choices" role="radiogroup" aria-label="choices">
      <button
        *ngFor="let c of displayChoices(); let i = index"
        class="choice"
        [class.selected]="selectedId === c.id"
        (click)="choose(c.id)"
        (keydown)="onKey($event, i)"
      >
        <span class="key">{{ i + 1 }}</span>
        <span>{{ c.text }}</span>
      </button>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: [`
    .choices { display:grid; gap: 10px; }
    .choice { display:flex; gap:10px; align-items:center;
      padding: 12px 14px; border-radius: 14px;
      border:1px solid #1f2937; background:#0f1623; color:#e6edf3;
      cursor:pointer; text-align:left;
    }
    .choice:hover { border-color:#334155; }
    .choice.selected { outline: 2px solid #3b82f6; }
    .key { width: 22px; height: 22px; border-radius: 6px; display:grid; place-items:center;
      background:#111827; border:1px solid #1f2937; color:#a8b3cf; font-size: 12px;
    }
  `]
})
export class McqQuestionComponent implements OnInit, OnChanges {
  @Input({ required: true }) question!: McqQuestion;
  @Output() answered = new EventEmitter<void>();

  selectedId: string | null = null;
  displayChoices = signal<typeof this.question.choices>([]);

  constructor(private quizSvc: QuizService) {}

  ngOnInit() {
    this.initializeQuestion();
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['question'] && !changes['question'].firstChange) {
      // Question changed, reset and reinitialize
      this.selectedId = null;
      this.initializeQuestion();
    }
  }

  private initializeQuestion() {
    // Randomize choices
    this.displayChoices.set(this.shuffle([...this.question.choices]));
    
    // Load previous answer if exists
    const prev = this.quizSvc.getAnswer(this.question.id);
    if (prev?.type === 'mcq') {
      this.selectedId = prev.choiceId;
    } else {
      this.selectedId = null;
    }
  }

  private shuffle<T>(arr: T[]): T[] {
    const shuffled = [...arr];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }

  choose(choiceId: string) {
    this.selectedId = choiceId;
    
    // Find the text of the selected choice
    const selectedChoice = this.displayChoices().find(c => c.id === choiceId);
    const selectedText = selectedChoice?.text || '';
    
    // Find the text of the correct choice
    const correctChoiceId = this.question.correctChoiceId;
    const correctChoice = this.question.choices.find(c => c.id === correctChoiceId);
    const correctText = correctChoice?.text || '';
    
    // Check if answer is correct
    const isCorrect = choiceId === correctChoiceId;
    
    // Store the answer with correctness information
    this.quizSvc.setAnswer(this.question.id, { 
      type: 'mcq', 
      choiceId,
      isCorrect,
      userChoice: selectedText,
      correctChoice: correctText,
      examples: this.question.examples
    });
    this.answered.emit();
  }

  // Allow keys 1-4 for selection (when focused)
  onKey(e: KeyboardEvent, idx: number) {
    const key = e.key;
    if (key >= '1' && key <= '4') {
      const i = Number(key) - 1;
      const c = this.displayChoices()[i];
      if (c) this.choose(c.id);
    }
  }
}
