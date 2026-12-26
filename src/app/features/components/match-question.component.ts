import {CommonModule} from '@angular/common';
import { Component, EventEmitter, Input, Output, OnInit, OnChanges, SimpleChanges, signal, ChangeDetectionStrategy } from '@angular/core';
import { CdkDragDrop, DragDropModule } from '@angular/cdk/drag-drop';
import { MatchQuestion, MatchItem } from '../../core/models/quiz.models';
import { QuizService } from '../../core/services/quiz.service';

type Pairs = Record<string, string>; // leftId -> rightId

@Component({
  standalone: true,
  selector: 'app-match-question',
  imports: [DragDropModule,CommonModule],
  template: `
    <div class="container" cdkDropListGroup>
      <!-- LEFT DRAGGABLES -->
      <div class="leftCol">
        <div class="coltitle">Items to match</div>
        <div class="pool" cdkDropList="pool" #poolRef="cdkDropList">
          <div class="card"
               *ngFor="let l of remainingLeft()"
               cdkDrag
               [cdkDragData]="l.id">
            {{ l.text }}
          </div>
        </div>
      </div>

      <!-- RIGHT TARGETS -->
      <div class="rightCol">
        <div class="coltitle">Match these</div>
        <div class="itemsList">
          <div class="pairRow" *ngFor="let r of displayRight()">
            <div
              cdkDropList
              [cdkDropListData]="r.id"
              [cdkDropListConnectedTo]="[poolRef]"
              (cdkDropListDropped)="drop($event)"
              class="dropBox"
              [class.correct]="feedback() && checkIfCorrect(r.id)"
              [class.incorrect]="feedback() && !checkIfCorrect(r.id) && pairsByRight[r.id]"
            >
              <ng-container *ngIf="pairsByRight[r.id] as leftId">
                <div class="matched" [class.correct]="feedback() && checkIfCorrect(r.id)" (click)="feedback() ? null : unpairRight(r.id)">
                  <span>{{ leftById[leftId]?.text }}</span>
                  <span class="x" *ngIf="!feedback()" (click)="unpairRight(r.id)">✕</span>
                </div>
              </ng-container>
              <ng-template #empty>
                <div class="hint">Drop</div>
              </ng-template>
            </div>
            <div class="answerBox">{{ r.text }}</div>
          </div>
        </div>
        
        <!-- Feedback panel -->
        <div class="feedbackPanel" *ngIf="feedback()">
          <div class="feedbackContent" [class.allCorrect]="allCorrect()">
            <div class="feedbackTitle" *ngIf="allCorrect()">✓ All correct!</div>
            <div class="feedbackTitle error" *ngIf="!allCorrect()">✗ Some are incorrect:</div>
            <ul class="feedbackList" *ngIf="!allCorrect()">
              <li *ngFor="let r of displayRight()">
                <ng-container *ngIf="!checkIfCorrect(r.id) && pairsByRight[r.id]">
                  <strong>{{ r.text }}</strong> should match with <strong>{{ leftById[findLeftIdForRight(r.id)]?.text }}</strong>, not <strong>{{ leftById[pairsByRight[r.id]]?.text }}</strong>
                </ng-container>
              </li>
            </ul>
            <div class="btnGroup" *ngIf="!allCorrect()">
              <button class="retryBtn" (click)="retryQuestion()">Try again</button>
              <button class="restartBtn" (click)="restartQuiz()">Restart practice</button>
            </div>
          </div>
        </div>

        <button class="clear" (click)="clearAll()" *ngIf="!feedback()">Clear</button>
        <button class="submit" (click)="checkAnswers()" *ngIf="!feedback() && isAllMatched()">Check answers</button>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: [`
    .container { display: grid; grid-template-columns: 200px 1fr; gap: 20px; align-items: start; }
    .leftCol, .rightCol { }
    .coltitle { font-weight: 700; margin-bottom: 10px; color: #a8b3cf; font-size: 12px; }
    .pool { display: flex; flex-direction: column; gap: 8px; }
    .card { 
      border: 1px solid #1f2937; 
      background: #0b1220; 
      border-radius: 10px; 
      padding: 8px 10px; 
      cursor: grab; 
      user-select: none;
      font-size: 13px;
      text-align: center;
      min-height: 36px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .itemsList { display: flex; flex-direction: column; gap: 10px; }
    .pairRow { display: grid; grid-template-columns: 120px 1fr; gap: 8px; align-items: center; }
    .dropBox { 
      border: 2px dashed #334155; 
      border-radius: 8px; 
      padding: 8px;
      min-height: 36px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: rgba(15, 22, 35, 0.5);
    }
    .dropBox.correct { border-color: #10b981; background: rgba(16, 185, 129, 0.1); }
    .dropBox.incorrect { border-color: #ef4444; background: rgba(239, 68, 68, 0.1); }
    .dropBox.cdk-drop-list-dragging { background: rgba(59, 130, 246, 0.1); }
    .hint { color: #64748b; font-size: 11px; }
    .matched { 
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      font-size: 12px;
      width: 100%;
    }
    .matched.correct { color: #10b981; }
    .matched span:first-child { flex: 1; min-width: 0; }
    .x { color: #94a3b8; cursor: pointer; flex-shrink: 0; }
    .answerBox {
      border: 1px solid #1f2937;
      background: #0b1220;
      border-radius: 8px;
      padding: 8px 10px;
      font-size: 13px;
      text-align: center;
      min-height: 36px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .feedbackPanel {
      margin-top: 16px;
      border-radius: 8px;
      border: 1px solid #1f2937;
      background: #0b1220;
      padding: 12px;
    }
    .feedbackContent.allCorrect {
      border: 1px solid #10b981;
      background: rgba(16, 185, 129, 0.1);
    }
    .feedbackTitle { font-weight: 600; margin-bottom: 8px; color: #10b981; }
    .feedbackTitle.error { color: #ef4444; }
    .feedbackList { list-style: none; padding: 0; margin: 8px 0; font-size: 12px; }
    .feedbackList li { margin: 6px 0; color: #e6edf3; }
    .feedbackList strong { color: #fbbf24; }
    .continueBtn, .retryBtn, .restartBtn { 
      width: 100%; padding: 8px; margin-top: 8px; border-radius: 8px; border: none; cursor: pointer; font-weight: 600;
    }
    .continueBtn { background: #10b981; color: #0b1220; }
    .continueBtn:hover { background: #059669; }
    .retryBtn { background: #ef4444; color: #fff; }
    .retryBtn:hover { background: #dc2626; }
    .restartBtn { background: #f97316; color: #fff; margin-top: 6px; }
    .restartBtn:hover { background: #ea580c; }
    .btnGroup { display: flex; flex-direction: column; gap: 0; }
    .clear, .submit { 
      width: 100%; 
      padding: 8px; 
      margin-top: 10px;
      border-radius: 8px;
      border: 1px solid #1f2937; 
      background: #111827; 
      color: #e6edf3; 
      cursor: pointer;
      font-size: 12px;
    }
    .submit { background: #3b82f6; border-color: #3b82f6; color: #fff; }
    .submit:hover { background: #2563eb; }
  `]
})
export class MatchQuestionComponent implements OnInit, OnChanges {
  @Input({ required: true }) question!: MatchQuestion;
  @Output() answered = new EventEmitter<void>();
  @Output() restart = new EventEmitter<void>();

  leftById: Record<string, MatchItem> = {};
  pairsByRight: Record<string, string> = {}; // rightId -> leftId
  feedback = signal(false);
  allCorrect = signal(false);
  displayLeft = signal<MatchItem[]>([]);
  displayRight = signal<MatchItem[]>([]);

  constructor(private quizSvc: QuizService) {}

  ngOnInit() {
    this.initializeQuestion();
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['question'] && !changes['question'].firstChange) {
      // Question changed, reset and reinitialize
      this.pairsByRight = {};
      this.feedback.set(false);
      this.allCorrect.set(false);
      this.initializeQuestion();
    }
  }

  private initializeQuestion() {
    this.leftById = Object.fromEntries(this.question.left.map(l => [l.id, l]));
    
    // Randomize left and right arrays for display
    this.displayLeft.set(this.shuffle([...this.question.left]));
    this.displayRight.set(this.shuffle([...this.question.right]));
    
    const prev = this.quizSvc.getAnswer(this.question.id);
    if (prev?.type === 'match') {
      // Convert old format (leftId -> rightId) to new format (rightId -> leftId)
      const oldPairs = prev.pairs as Record<string, string>;
      for (const [leftId, rightId] of Object.entries(oldPairs)) {
        this.pairsByRight[rightId] = leftId;
      }
    } else {
      // No previous answer, start fresh
      this.pairsByRight = {};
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

  remainingLeft(): MatchItem[] {
    const used = new Set(Object.values(this.pairsByRight));
    return this.question.left.filter(l => !used.has(l.id));
  }

  isAllMatched(): boolean {
    return Object.keys(this.pairsByRight).length === this.question.right.length;
  }

  checkIfCorrect(rightId: string): boolean {
    if (!this.pairsByRight[rightId]) return false;
    const leftId = this.pairsByRight[rightId];
    // correctPairs is leftId -> rightId, so check if the pairing exists
    const correctRight = (this.question.correctPairs as any)[leftId];
    return correctRight === rightId;
  }

  findLeftIdForRight(rightId: string): string {
    // Find the leftId that should map to this rightId by searching correctPairs
    for (const [leftId, rId] of Object.entries(this.question.correctPairs)) {
      if (rId === rightId) return leftId;
    }
    return '';
  }

  getRightText(rightId: string): string {
    return this.question.right.find(r => r.id === rightId)?.text || rightId;
  }

  drop(ev: CdkDragDrop<string>) {
    console.log('Drop event:', ev);
    const rightId = ev.container.data as string;
    const leftId = ev.item.data as string;
    
    console.log('Dropped:', { leftId, rightId });

    if (!rightId || !leftId) {
      console.warn('Missing data:', { rightId, leftId });
      return;
    }

    // if leftId already used elsewhere, unpair it first
    for (const [r, l] of Object.entries(this.pairsByRight)) {
      if (l === leftId) delete this.pairsByRight[r];
    }

    this.pairsByRight[rightId] = leftId;
  }

  unpairRight(rightId: string) {
    delete this.pairsByRight[rightId];
  }

  clearAll() {
    this.pairsByRight = {};
  }

  checkAnswers() {
    // Check if all answers are correct
    let allCorrect = true;
    for (const rightId of Object.keys(this.pairsByRight)) {
      if (!this.checkIfCorrect(rightId)) {
        allCorrect = false;
        break;
      }
    }
    this.allCorrect.set(allCorrect);
    this.feedback.set(true);
    this.persist();
    
    // Auto-advance if all answers are correct
    if (allCorrect) {
      setTimeout(() => this.continueToDone(), 800);
    }
  }

  retryQuestion() {
    this.feedback.set(false);
    this.pairsByRight = {};
  }

  restartQuiz() {
    this.restart.emit();
  }

  continueToDone() {
    // Auto-advance immediately when all answers are correct
    this.answered.emit();
  }

  private persist() {
    // Convert back to old format for storage
    const pairs: Pairs = {};
    for (const [rightId, leftId] of Object.entries(this.pairsByRight)) {
      pairs[leftId] = rightId;
    }
    this.quizSvc.setAnswer(this.question.id, { type: 'match', pairs });
  }
}
