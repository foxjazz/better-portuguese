import { Component, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';
import { isSafeAssetFilename, scrubUserInput } from '../../core/utils/input-scrubber';
import { ScrubInputDirective } from '../directives/scrub-input.directive';

interface SentenceExercise {
  sentence: string;
  answer: string;
  hint: string;
}

interface VerbSet {
  verbs: string[];
  sentences: SentenceExercise[];
}

@Component({
  selector: 'app-correct-sentence',
  standalone: true,
  imports: [CommonModule, FormsModule, ScrubInputDirective],
  template: `
    <div class="exercise-container">
      <div class="header">
        <h1>Correct the Sentence</h1>
        <p>Fill in the blank with the correct verb form</p>
        <div class="header-controls">
          <label class="audio-toggle">
            <input 
              type="checkbox" 
              [(ngModel)]="audioEnabled"
              (change)="toggleAudio()"
            />
            <span>🔊 Audio</span>
          </label>
          <button class="back-btn" (click)="goBack()">← Back</button>
        </div>
      </div>

      @if (loading()) {
        <div class="loading">Loading exercises...</div>
      } @else if (error()) {
        <div class="error">Error loading exercises. Please try again.</div>
      } @else {
        <div class="progress-info">
          <div class="verb-list">
            <strong>Verbs in this set:</strong> {{ verbs().join(', ') }}
          </div>
          <div class="score">
            Question {{ currentIndex() + 1 }} of {{ totalQuestions() }}
            <span class="score-detail">
              Correct: {{ correctCount() }} | Incorrect: {{ incorrectCount() }}
            </span>
          </div>
        </div>

        @if (currentExercise(); as exercise) {
          <div class="exercise-card">
            <div class="sentence-display">
              {{ getSentenceParts(exercise.sentence)[0] }}
              <input
                #answerInput
                type="text"
                class="answer-input"
                [(ngModel)]="userAnswer"
                (keydown.enter)="checkAnswer()"
                [disabled]="showFeedback()"
                [class.correct]="showFeedback() && isCorrect()"
                [class.incorrect]="showFeedback() && !isCorrect()"
                placeholder="verb"
                autocomplete="off"
                autocapitalize="off"
                spellcheck="false"
                appScrubInput
              />
              {{ getSentenceParts(exercise.sentence)[1] }}
            </div>

            @if (showHint()) {
              <div class="hint-box">
                💡 Hint: {{ exercise.hint }}
              </div>
            }

            @if (showFeedback()) {
              <div class="feedback" [class.correct]="isCorrect()" [class.incorrect]="!isCorrect()">
                @if (isCorrect()) {
                  <div class="feedback-icon">✓</div>
                  <div class="feedback-text">Correct!</div>
                } @else {
                  <div class="feedback-icon">✗</div>
                  <div class="feedback-text">
                    Incorrect. The correct answer is: <strong>{{ exercise.answer }}</strong>
                    <div class="translation-hint">{{ exercise.hint }}</div>
                  </div>
                }
                @if (isSpeaking()) {
                  <div class="audio-playing">🔊 Playing audio...</div>
                }
              </div>
            }

            <div class="action-buttons">
              @if (!showFeedback()) {
                <button class="btn btn-hint" (click)="toggleHint()">
                  {{ showHint() ? 'Hide Hint' : 'Show Hint' }}
                </button>
                <button class="btn btn-primary" (click)="checkAnswer()" [disabled]="!userAnswer.trim()">
                  Check Answer
                </button>
              } @else {
                <button class="btn btn-audio" (click)="playAudio()" [disabled]="isSpeaking()">
                  🔊 Replay Audio
                </button>
                <button class="btn btn-next" (click)="nextExercise()">
                  {{ currentIndex() < totalQuestions() - 1 ? 'Next →' : 'Finish' }}
                </button>
              }
            </div>
          </div>
        }

        @if (showResults()) {
          <div class="results-card">
            <h2>Exercise Complete!</h2>
            <div class="results-stats">
              <div class="stat">
                <div class="stat-value">{{ correctCount() }}</div>
                <div class="stat-label">Correct</div>
              </div>
              <div class="stat">
                <div class="stat-value">{{ incorrectCount() }}</div>
                <div class="stat-label">Incorrect</div>
              </div>
              <div class="stat">
                <div class="stat-value">{{ getScorePercentage() }}%</div>
                <div class="stat-label">Score</div>
              </div>
            </div>
            <div class="results-actions">
              <button class="btn btn-primary" (click)="restart()">Try Again</button>
              <button class="btn btn-secondary" (click)="goBack()">Back to Menu</button>
            </div>
          </div>
        }
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: [`
    .exercise-container {
      padding: 20px;
      max-width: 900px;
      margin: 0 auto;
      color: #e6edf3;
    }

    .header {
      text-align: center;
      margin-bottom: 30px;
    }

    .header h1 {
      font-size: 32px;
      margin: 0 0 8px 0;
      color: #e6edf3;
    }

    .header p {
      color: #9ca3af;
      margin: 0 0 16px 0;
    }

    .header-controls {
      display: flex;
      align-items: center;
      gap: 16px;
      justify-content: center;
    }

    .audio-toggle {
      display: flex;
      align-items: center;
      gap: 8px;
      cursor: pointer;
      user-select: none;
      color: #e6edf3;
      font-weight: 500;
    }

    .audio-toggle input[type="checkbox"] {
      cursor: pointer;
      width: 18px;
      height: 18px;
      accent-color: #3b82f6;
    }

    .back-btn {
      padding: 8px 16px;
      background-color: #374151;
      color: white;
      border: none;
      border-radius: 6px;
      cursor: pointer;
      font-size: 14px;
    }

    .back-btn:hover {
      background-color: #4b5563;
    }

    .progress-info {
      background: #1f2937;
      padding: 16px;
      border-radius: 8px;
      margin-bottom: 20px;
    }

    .verb-list {
      color: #9ca3af;
      font-size: 14px;
      margin-bottom: 12px;
    }

    .verb-list strong {
      color: #e6edf3;
    }

    .score {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 16px;
      font-weight: 600;
      color: #e6edf3;
    }

    .score-detail {
      font-size: 14px;
      font-weight: normal;
      color: #9ca3af;
    }

    .exercise-card {
      background: #1f2937;
      padding: 30px;
      border-radius: 12px;
      border: 1px solid #374151;
    }

    .sentence-display {
      font-size: 24px;
      line-height: 1.6;
      margin-bottom: 20px;
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
      color: #e6edf3;
    }

    .answer-input {
      padding: 8px 16px;
      font-size: 24px;
      border: 2px solid #374151;
      border-radius: 6px;
      background: #111827;
      color: #e6edf3;
      min-width: 150px;
      text-align: center;
      transition: all 0.2s;
    }

    .answer-input:focus {
      outline: none;
      border-color: #3b82f6;
      background: #1f2937;
    }

    .answer-input.correct {
      border-color: #10b981;
      background: #064e3b;
    }

    .answer-input.incorrect {
      border-color: #ef4444;
      background: #7f1d1d;
    }

    .answer-input:disabled {
      opacity: 0.9;
      cursor: not-allowed;
    }

    .hint-box {
      background: rgba(59, 130, 246, 0.1);
      border-left: 4px solid #3b82f6;
      padding: 12px 16px;
      border-radius: 6px;
      margin-bottom: 20px;
      color: #93c5fd;
    }

    .feedback {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 16px;
      border-radius: 8px;
      margin-bottom: 20px;
      font-size: 18px;
    }

    .feedback.correct {
      background: #064e3b;
      border: 2px solid #10b981;
      color: #10b981;
    }

    .feedback.incorrect {
      background: #7f1d1d;
      border: 2px solid #ef4444;
      color: #ef4444;
    }

    .feedback-icon {
      font-size: 32px;
      font-weight: bold;
    }

    .feedback-text strong {
      color: #e6edf3;
    }

    .translation-hint {
      margin-top: 8px;
      font-size: 14px;
      font-style: italic;
      color: #9ca3af;
    }

    .audio-playing {
      margin-top: 12px;
      font-size: 14px;
      color: #10b981;
      font-weight: 600;
    }

    .action-buttons {
      display: flex;
      gap: 12px;
      justify-content: center;
    }

    .btn {
      padding: 12px 24px;
      border: none;
      border-radius: 8px;
      font-size: 16px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s;
    }

    .btn:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    .btn-hint {
      background: #374151;
      color: white;
    }

    .btn-hint:hover:not(:disabled) {
      background: #4b5563;
    }

    .btn-primary {
      background: #3b82f6;
      color: white;
    }

    .btn-primary:hover:not(:disabled) {
      background: #2563eb;
    }

    .btn-next {
      background: #10b981;
      color: white;
    }

    .btn-next:hover {
      background: #059669;
    }

    .btn-audio {
      background: #06b6d4;
      color: white;
    }

    .btn-audio:hover:not(:disabled) {
      background: #0891b2;
    }

    .btn-audio:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }

    .btn-secondary {
      background: #6b7280;
      color: white;
    }

    .btn-secondary:hover {
      background: #4b5563;
    }

    .results-card {
      background: #1f2937;
      padding: 40px;
      border-radius: 12px;
      text-align: center;
    }

    .results-card h2 {
      font-size: 32px;
      margin: 0 0 30px 0;
      color: #e6edf3;
    }

    .results-stats {
      display: flex;
      justify-content: center;
      gap: 40px;
      margin-bottom: 30px;
    }

    .stat {
      text-align: center;
    }

    .stat-value {
      font-size: 48px;
      font-weight: bold;
      color: #3b82f6;
      margin-bottom: 8px;
    }

    .stat-label {
      font-size: 16px;
      color: #9ca3af;
    }

    .results-actions {
      display: flex;
      gap: 12px;
      justify-content: center;
    }

    .loading, .error {
      text-align: center;
      padding: 40px;
      color: #9ca3af;
      font-size: 18px;
    }

    .error {
      color: #ef4444;
    }
  `]
})
export class CorrectSentenceComponent implements OnInit {
  loading = signal(true);
  error = signal(false);
  verbs = signal<string[]>([]);
  exercises = signal<SentenceExercise[]>([]);
  currentIndex = signal(0);
  userAnswer = '';
  showFeedback = signal(false);
  showHint = signal(false);
  correctCount = signal(0);
  incorrectCount = signal(0);
  showResults = signal(false);
  isSpeaking = signal(false);
  audioEnabled = signal(true);

  constructor(
    private http: HttpClient,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit() {
    this.route.queryParamMap.subscribe((params) => {
      const setFile = params.get('set') || 'verbSetAR1.json';
      this.loadExercises(setFile);
    });
  }

  loadExercises(setFile: string) {
    if (!isSafeAssetFilename(setFile, ['.json'])) {
      this.error.set(true);
      this.loading.set(false);
      return;
    }
    this.http.get<VerbSet>(`/exercises/${setFile}`).subscribe({
      next: (data) => {
        this.verbs.set(data.verbs);
        this.exercises.set(this.shuffleArray([...data.sentences]));
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Error loading exercises:', err);
        this.error.set(true);
        this.loading.set(false);
      }
    });
  }

  shuffleArray<T>(array: T[]): T[] {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }

  currentExercise() {
    return this.exercises()[this.currentIndex()];
  }

  totalQuestions() {
    return this.exercises().length;
  }

  getSentenceParts(sentence: string): [string, string] {
    const parts = sentence.split('_____');
    return [parts[0] || '', parts[1] || ''];
  }

  toggleHint() {
    this.showHint.update(v => !v);
  }

  checkAnswer() {
    this.userAnswer = scrubUserInput(this.userAnswer);
    if (!this.userAnswer.trim()) return;

    const correct = this.isCorrect();
    
    if (correct) {
      this.correctCount.update(v => v + 1);
    } else {
      this.incorrectCount.update(v => v + 1);
    }

    this.showFeedback.set(true);

    // Play audio of the correct sentence if enabled
    if (this.audioEnabled()) {
      setTimeout(() => this.playAudio(), 500);
    }
  }

  toggleAudio() {
    // Toggle is handled by ngModel, audio state is managed by audioEnabled signal
  }

  isCorrect() {
    return scrubUserInput(this.userAnswer).trim().toLowerCase() === 
           scrubUserInput(this.currentExercise().answer).trim().toLowerCase();
  }

  nextExercise() {
    if (this.currentIndex() < this.totalQuestions() - 1) {
      this.currentIndex.update(v => v + 1);
      this.userAnswer = '';
      this.showFeedback.set(false);
      this.showHint.set(false);
    } else {
      this.showResults.set(true);
    }
  }

  getScorePercentage(): number {
    const total = this.correctCount() + this.incorrectCount();
    if (total === 0) return 0;
    return Math.round((this.correctCount() / total) * 100);
  }

  restart() {
    this.exercises.set(this.shuffleArray([...this.exercises()]));
    this.currentIndex.set(0);
    this.userAnswer = '';
    this.showFeedback.set(false);
    this.showHint.set(false);
    this.correctCount.set(0);
    this.incorrectCount.set(0);
    this.showResults.set(false);
  }

  goBack() {
    this.router.navigate(['/pick']);
  }

  playAudio() {
    const exercise = this.currentExercise();
    const fullSentence = this.getFullSentence(exercise.sentence);

    // Use Web Speech API to speak the sentence in Portuguese
    if ('speechSynthesis' in window) {
      // Cancel any ongoing speech
      speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(fullSentence);
      utterance.lang = 'pt-PT'; // European Portuguese
      utterance.rate = 0.8; // Slower speech for clarity
      utterance.pitch = 1;
      utterance.volume = 1;

      utterance.onstart = () => {
        this.isSpeaking.set(true);
      };

      utterance.onend = () => {
        this.isSpeaking.set(false);
      };

      utterance.onerror = () => {
        this.isSpeaking.set(false);
        console.error('Speech synthesis error');
      };

      speechSynthesis.speak(utterance);
    }
  }

  private getFullSentence(sentenceTemplate: string): string {
    const exercise = this.currentExercise();
    return sentenceTemplate.replace('_____', exercise.answer);
  }
}
