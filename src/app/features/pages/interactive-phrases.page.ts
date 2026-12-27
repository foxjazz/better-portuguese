import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { DomSanitizer, SafeUrl } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription, retry } from 'rxjs';
import {
  INTERACTIVE_PHRASE_SETS,
  InteractivePhraseSetConfig,
} from '../data/interactive-phrases.config';
import { scrubUserInput } from '../../core/utils/input-scrubber';
import {
  LoadedMp3,
  describeMediaError,
  fetchVerifiedMp3,
  getSafeAudioFilename,
  triggerBlobDownload,
} from '../../core/utils/mp3-player';
import { ScrubInputDirective } from '../directives/scrub-input.directive';

export interface PhraseSegment {
  type: 'text' | 'blank';
  value?: string;
  key?: string;
  category?: 'verb' | 'pronoun';
  answer?: string;
  hint?: string;
  placeholder?: string;
}

export interface InteractivePhraseItem {
  id: string;
  en: string;
  beforeBlank?: string;
  afterBlank?: string;
  correctVerb?: string;
  correctAnswer?: string;
  infinitive?: string;
  tense?: string;
  hintLabel?: string;
  hintText?: string;
  connector?: string;
  placeholder?: string;
  segments?: PhraseSegment[];
  fullPt: string;
  audioUrl?: string;
}

interface PhraseViewItem {
  id: string;
  item: InteractivePhraseItem;
  segments: PhraseSegment[];
  activeBlanks: PhraseSegment[];
  isMultiBlank: boolean;
  hasBlankHints: boolean;
  hintLabel: string;
  hintPrimary: string;
  expectedText: string;
}

type CheckStatus = 'idle' | 'correct' | 'incorrect';
type PracticeMode = 'both' | 'verbs' | 'pronouns';

@Component({
  selector: 'app-interactive-phrases',
  standalone: true,
  imports: [CommonModule, FormsModule, ScrubInputDirective],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <div class="wrap">
      <h1 class="h">{{ currentSet().label }}</h1>
      <p class="s">{{ currentSet().description }}</p>

      <div class="set-nav">
        <button
          type="button"
          class="nav-chip"
          *ngFor="let item of allSets"
          [class.active]="item.id === currentSet().id"
          (click)="selectSet(item.id)"
        >
          {{ item.label }}
        </button>
      </div>

      <ng-container *ngIf="currentSet().dataFile; else placeholderView">
        <div *ngIf="loading()" class="card status-card">Loading phrases…</div>
        <div *ngIf="error() && !loading()" class="card status-card error-card">
          <p class="error-msg">Could not load this phrase set. Please try again.</p>
          <button type="button" class="action-btn retry-load-btn" (click)="retryLoad()">
            Retry
          </button>
        </div>

        <ng-container *ngIf="!loading() && !error() && items().length > 0">
          <div class="mode-bar" *ngIf="currentSet().enablePracticeMode" role="group" aria-label="Practice mode">
            <span class="mode-label">Practice:</span>
            <button
              type="button"
              class="mode-btn"
              [class.active]="practiceMode() === 'both'"
              (click)="setPracticeMode('both')"
            >
              Both (All Hidden)
            </button>
            <button
              type="button"
              class="mode-btn"
              [class.active]="practiceMode() === 'verbs'"
              (click)="setPracticeMode('verbs')"
            >
              Verbs Only
            </button>
            <button
              type="button"
              class="mode-btn"
              [class.active]="practiceMode() === 'pronouns'"
              (click)="setPracticeMode('pronouns')"
            >
              Pronouns Only
            </button>
          </div>

          <div class="toolbar">
            <div class="score-box">
              Score: <span class="score-value">{{ correctCount() }} / {{ items().length }}</span>
            </div>
            <div class="toolbar-actions">
              <button type="button" class="action-btn check-all" (click)="checkAll()">
                Check All
              </button>
              <button type="button" class="action-btn reveal-btn" (click)="toggleRevealAnswers()">
                {{ showAnswers() ? 'Hide Answers' : 'Show Answers' }}
              </button>
              <button type="button" class="action-btn reset-btn" (click)="resetAll()">
                Reset
              </button>
              <button type="button" class="action-btn help-btn" (click)="openAudioHelp()">
                Audio Help ?
              </button>
            </div>
          </div>

          <div class="accent-bar" aria-label="Portuguese accents">
            <span class="accent-label">Insert accent:</span>
            <button
              type="button"
              class="accent-btn"
              *ngFor="let ch of accentChars"
              (mousedown)="$event.preventDefault()"
              (click)="insertAccent(ch)"
            >
              {{ ch }}
            </button>
          </div>

          <div class="phrase-list">
            <div
              class="phrase-card"
              *ngFor="let v of viewItems(); let i = index; trackBy: trackByViewId"
              [class.correct]="getItemStatus(v.id) === 'correct'"
              [class.incorrect]="getItemStatus(v.id) === 'incorrect'"
            >
              <div class="phrase-top">
                <span class="phrase-num">{{ i + 1 }}</span>
                <span class="phrase-en">{{ v.item.en }}</span>
                <div class="hint-group">
                  <span class="connector-tag" *ngIf="v.item.connector">Connector: <strong>{{ v.item.connector }}</strong></span>
                  <span class="verb-hint">
                    {{ v.hintLabel }}: <strong>{{ v.hintPrimary }}</strong><ng-container *ngIf="v.item.tense"> · {{ v.item.tense }}</ng-container>
                  </span>
                </div>
              </div>

              <div class="sentence-row">
                <ng-container *ngFor="let seg of v.segments; let si = index; trackBy: trackBySeg">
                  <span class="sentence-text" *ngIf="seg.type === 'text'">{{ seg.value }}</span>
                  <span class="sentence-text revealed-word" *ngIf="seg.type === 'blank' && !isBlankActive(seg)">{{ seg.answer }}</span>
                  <input
                    *ngIf="seg.type === 'blank' && seg.key && isBlankActive(seg)"
                    type="text"
                    class="verb-input"
                    [class.input-compact]="v.isMultiBlank"
                    [class.input-correct]="getBlankStatus(v.id, seg.key) === 'correct'"
                    [class.input-incorrect]="getBlankStatus(v.id, seg.key) === 'incorrect'"
                    [ngModel]="getBlankAnswer(v.id, seg.key)"
                    (ngModelChange)="setBlankAnswer(v.id, seg.key, $event)"
                    (focus)="setFocused(v.id, seg.key)"
                    (keydown.enter)="checkOne(v)"
                    [attr.aria-label]="'Type ' + (seg.hint || seg.placeholder || 'word') + ' for: ' + v.item.en"
                    [placeholder]="seg.placeholder || 'word'"
                    autocomplete="off"
                    autocapitalize="off"
                    spellcheck="false"
                    appScrubInput
                  />
                </ng-container>
              </div>

              <div class="blank-hints" *ngIf="v.hasBlankHints">
                <span class="blank-hint-chip" *ngFor="let b of v.activeBlanks; let bi = index; trackBy: trackBySeg">
                  Blank {{ bi + 1 }}<ng-container *ngIf="currentSet().enablePracticeMode && b.category"> ({{ b.category }})</ng-container>: <strong>{{ b.hint }}</strong>
                </span>
              </div>

              <div class="row-footer">
                <button type="button" class="check-btn" (click)="checkOne(v)">
                  Check
                </button>

                <button
                  *ngIf="v.item.audioUrl"
                  type="button"
                  class="audio-btn"
                  [class.active]="openAudioId() === v.id"
                  (click)="toggleAudioPlayer(v.item)"
                  [attr.aria-label]="'Play audio for sentence ' + (i + 1)"
                >
                  {{ openAudioId() === v.id ? 'Hide Player' : '🔊 Play Audio' }}
                </button>

                <button
                  *ngIf="v.item.audioUrl"
                  type="button"
                  class="audio-link"
                  (click)="downloadAudio(v.item)"
                  [disabled]="audioDownloadingId() === v.id"
                  [attr.aria-label]="'Download MP3 for sentence ' + (i + 1)"
                >
                  {{ audioDownloadingId() === v.id ? 'Downloading…' : 'Download MP3 ↓' }}
                </button>

                <div class="feedback correct-text" *ngIf="getItemStatus(v.id) === 'correct'">
                  ✓ Correct! <span class="full-pt">{{ v.item.fullPt }}</span>
                </div>

                <div class="feedback incorrect-text" *ngIf="getItemStatus(v.id) === 'incorrect'">
                  ✗ Not quite — expected <strong>{{ v.expectedText }}</strong>
                  <span class="full-pt">({{ v.item.fullPt }})</span>
                </div>

                <div class="feedback answer-text" *ngIf="showAnswers() && getItemStatus(v.id) === 'idle'">
                  Answer: <strong>{{ v.expectedText }}</strong>
                  <span class="full-pt">({{ v.item.fullPt }})</span>
                </div>
              </div>

              <div class="audio-player-wrap" *ngIf="v.item.audioUrl && openAudioId() === v.id">
                <div class="audio-status" *ngIf="audioLoadingId() === v.id">Loading audio…</div>
                <div class="audio-error" *ngIf="audioErrors()[v.id] as err">{{ err }}</div>
                <div class="webaudio-row" *ngIf="audioFallbackIds()[v.id]">
                  <button
                    type="button"
                    class="audio-btn active"
                    (click)="playViaWebAudio(v.id)"
                  >
                    {{ webAudioPlayingId() === v.id ? '■ Stop Audio' : '🔊 Play Audio' }}
                  </button>
                </div>
                <audio
                  *ngIf="activeAudioSrc()[v.id] as src"
                  [hidden]="audioFallbackIds()[v.id]"
                  controls
                  preload="auto"
                  class="audio-player"
                  [attr.data-audio-id]="v.id"
                  [src]="src"
                  (error)="onAudioElementError(v.id, $event)"
                ></audio>
                <div class="audio-status" *ngIf="audioNotes()[v.id] as note">{{ note }}</div>
              </div>
            </div>
          </div>
        </ng-container>
      </ng-container>

      <ng-template #placeholderView>
        <div class="card placeholder">
          <div class="badge">Scaffold Ready</div>
          <h2 class="card-title">{{ currentSet().label }}</h2>
          <p class="card-text">
            This interactive phrase practice screen is ready for your content.
            Once you share the phrases or data format, they will load right here.
          </p>
        </div>
      </ng-template>
    </div>
  `,
  styles: [`
    .wrap {
      padding: 28px 22px 48px;
      max-width: 860px;
      margin: 0 auto;
      color: #e6edf3;
    }

    .h {
      font-size: 26px;
      margin: 0 0 6px;
      font-weight: 700;
      text-align: center;
    }

    .s {
      margin: 0 0 22px;
      color: #a8b3cf;
      font-size: 15px;
      text-align: center;
    }

    .set-nav {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 8px;
      margin-bottom: 24px;
    }

    .nav-chip {
      padding: 7px 14px;
      border-radius: 8px;
      border: 1px solid #1f2937;
      background: #111827;
      color: #a8b3cf;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s;
    }

    .nav-chip:hover {
      border-color: #10b981;
      color: #e6edf3;
    }

    .nav-chip.active {
      background: #10b981;
      border-color: #059669;
      color: #ffffff;
    }

    .mode-bar {
      display: flex;
      align-items: center;
      justify-content: center;
      flex-wrap: wrap;
      gap: 8px;
      padding: 12px 16px;
      margin-bottom: 12px;
      border-radius: 12px;
      border: 1px solid #1f2937;
      background: #0f1623;
    }

    .mode-label {
      font-size: 13px;
      font-weight: 600;
      color: #a8b3cf;
      margin-right: 4px;
    }

    .mode-btn {
      padding: 7px 14px;
      border-radius: 8px;
      border: 1px solid #334155;
      background: #111827;
      color: #cbd5e1;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s;
    }

    .mode-btn:hover {
      border-color: #60a5fa;
      color: #e6edf3;
    }

    .mode-btn.active {
      background: #2563eb;
      border-color: #3b82f6;
      color: #ffffff;
    }

    .revealed-word {
      color: #e6edf3;
    }

    .toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
      padding: 14px 18px;
      margin-bottom: 12px;
      border-radius: 12px;
      border: 1px solid #1f2937;
      background: #111827;
    }

    .score-box {
      font-size: 15px;
      font-weight: 600;
      color: #a8b3cf;
    }

    .score-value {
      color: #34d399;
      font-weight: 700;
    }

    .toolbar-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }

    .action-btn {
      padding: 8px 14px;
      border-radius: 8px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s;
      border: 1px solid transparent;
    }

    .check-all {
      background: #10b981;
      border-color: #059669;
      color: #ffffff;
    }

    .check-all:hover {
      background: #059669;
    }

    .reveal-btn {
      background: #1f2937;
      border-color: #334155;
      color: #60a5fa;
    }

    .reveal-btn:hover {
      border-color: #60a5fa;
    }

    .reset-btn {
      background: #1f2937;
      border-color: #334155;
      color: #e6edf3;
    }

    .reset-btn:hover {
      background: #334155;
    }

    .help-btn {
      background: #0f1623;
      border-color: #334155;
      color: #93c5fd;
    }

    .help-btn:hover {
      border-color: #60a5fa;
      color: #e6edf3;
    }

    .accent-bar {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
      margin-bottom: 18px;
      padding: 10px 14px;
      border-radius: 10px;
      border: 1px solid #1f2937;
      background: #0f1623;
    }

    .accent-label {
      font-size: 12px;
      color: #a8b3cf;
      margin-right: 4px;
    }

    .accent-btn {
      min-width: 30px;
      padding: 4px 8px;
      border-radius: 6px;
      border: 1px solid #334155;
      background: #111827;
      color: #e6edf3;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
    }

    .accent-btn:hover {
      border-color: #10b981;
      color: #34d399;
    }

    .phrase-list {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .phrase-card {
      padding: 18px 20px;
      border-radius: 14px;
      border: 1px solid #1f2937;
      background: #0f1623;
      transition: border-color 0.2s, background 0.2s;
    }

    .phrase-card.correct {
      border-color: #059669;
      background: linear-gradient(135deg, #0f1623 0%, #10261e 100%);
    }

    .phrase-card.incorrect {
      border-color: #dc2626;
      background: linear-gradient(135deg, #0f1623 0%, #261414 100%);
    }

    .phrase-top {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
      margin-bottom: 12px;
    }

    .phrase-num {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 24px;
      height: 24px;
      border-radius: 999px;
      background: #1f2937;
      color: #a8b3cf;
      font-size: 12px;
      font-weight: 700;
      flex-shrink: 0;
    }

    .phrase-en {
      font-size: 16px;
      font-weight: 600;
      color: #e6edf3;
    }

    .hint-group {
      margin-left: auto;
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
    }

    .connector-tag {
      font-size: 12px;
      color: #fbbf24;
      background: rgba(245, 158, 11, 0.12);
      border: 1px solid rgba(245, 158, 11, 0.35);
      border-radius: 6px;
      padding: 2px 8px;
    }

    .verb-hint {
      font-size: 12px;
      color: #93c5fd;
    }

    .sentence-row {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
      font-size: 19px;
      line-height: 1.5;
      color: #e6edf3;
      margin-bottom: 10px;
    }

    .verb-input {
      width: 145px;
      padding: 6px 10px;
      border-radius: 8px;
      border: 1px solid #334155;
      background: #111827;
      color: #e6edf3;
      font-size: 18px;
      font-weight: 600;
      outline: none;
      transition: border-color 0.2s;
    }

    .verb-input.input-compact {
      width: 118px;
    }

    .verb-input:focus {
      border-color: #60a5fa;
    }

    .verb-input.input-correct {
      border-color: #10b981;
      color: #34d399;
    }

    .verb-input.input-incorrect {
      border-color: #ef4444;
      color: #fca5a5;
    }

    .blank-hints {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-bottom: 14px;
    }

    .blank-hint-chip {
      font-size: 12px;
      color: #a8b3cf;
      background: #111827;
      border: 1px solid #1f2937;
      border-radius: 6px;
      padding: 3px 9px;
    }

    .blank-hint-chip strong {
      color: #e6edf3;
    }

    .row-footer {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
    }

    .check-btn {
      padding: 6px 14px;
      border-radius: 7px;
      border: 1px solid #059669;
      background: rgba(16, 185, 129, 0.16);
      color: #34d399;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s;
    }

    .check-btn:hover {
      background: #10b981;
      color: #ffffff;
    }

    .audio-btn {
      padding: 6px 12px;
      border-radius: 7px;
      border: 1px solid #334155;
      background: #111827;
      color: #93c5fd;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s;
    }

    .audio-btn:hover {
      border-color: #60a5fa;
      color: #e6edf3;
    }

    .audio-btn.active {
      background: #2563eb;
      border-color: #3b82f6;
      color: #ffffff;
    }

    .audio-link {
      padding: 6px 10px;
      border-radius: 7px;
      border: 1px solid #334155;
      background: #111827;
      color: #a8b3cf;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      transition: border-color 0.2s, color 0.2s;
    }

    .audio-link:hover:not(:disabled) {
      border-color: #60a5fa;
      color: #e6edf3;
    }

    .audio-link:disabled {
      opacity: 0.6;
      cursor: wait;
    }

    .audio-player-wrap {
      margin-top: 12px;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .audio-player {
      width: 100%;
      max-width: 420px;
      height: 36px;
    }

    .audio-status {
      font-size: 12px;
      color: #93c5fd;
    }

    .audio-error {
      font-size: 12px;
      color: #fca5a5;
    }

    .feedback {
      font-size: 13px;
      line-height: 1.4;
    }

    .correct-text {
      color: #34d399;
    }

    .incorrect-text {
      color: #fca5a5;
    }

    .answer-text {
      color: #93c5fd;
    }

    .full-pt {
      color: #a8b3cf;
      margin-left: 6px;
    }

    .card {
      padding: 36px 28px;
      border-radius: 16px;
      border: 1px solid #1f2937;
      background: linear-gradient(135deg, #0f1623 0%, #162421 100%);
      text-align: center;
    }

    .status-card {
      color: #a8b3cf;
      font-size: 15px;
    }

    .error-card {
      border-color: #7f1d1d;
      color: #fca5a5;
    }

    .error-msg {
      margin: 0 0 14px;
    }

    .retry-load-btn {
      background: #1f2937;
      border-color: #ef4444;
      color: #fca5a5;
    }

    .retry-load-btn:hover {
      background: #7f1d1d;
      color: #ffffff;
    }

    .badge {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 999px;
      border: 1px solid #059669;
      background: rgba(16, 185, 129, 0.14);
      color: #34d399;
      font-size: 12px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.6px;
      margin-bottom: 14px;
    }

    .card-title {
      margin: 0 0 10px;
      font-size: 22px;
      font-weight: 700;
      color: #e6edf3;
    }

    .card-text {
      margin: 0 auto;
      max-width: 480px;
      color: #a8b3cf;
      font-size: 15px;
      line-height: 1.6;
    }

    @media (max-width: 600px) {
      .hint-group {
        margin-left: 0;
        width: 100%;
      }

      .sentence-row {
        font-size: 17px;
      }

      .verb-input,
      .verb-input.input-compact {
        width: 112px;
        font-size: 16px;
      }
    }
  `],
})
export class InteractivePhrasesPage implements OnInit, OnDestroy {
  readonly allSets = INTERACTIVE_PHRASE_SETS;
  readonly accentChars = ['á', 'â', 'ã', 'à', 'ç', 'é', 'ê', 'í', 'ó', 'ô', 'õ', 'ú'];

  currentSet = signal<InteractivePhraseSetConfig>(INTERACTIVE_PHRASE_SETS[0]);
  items = signal<InteractivePhraseItem[]>([]);
  answers = signal<Record<string, string>>({});
  blankStatuses = signal<Record<string, CheckStatus>>({});
  itemStatuses = signal<Record<string, CheckStatus>>({});
  loading = signal(false);
  error = signal(false);
  showAnswers = signal(false);
  focusedKey = signal<string | null>(null);
  practiceMode = signal<PracticeMode>('both');
  openAudioId = signal<string | null>(null);
  audioLoadingId = signal<string | null>(null);
  audioDownloadingId = signal<string | null>(null);
  webAudioPlayingId = signal<string | null>(null);
  activeAudioSrc = signal<Record<string, SafeUrl>>({});
  audioFallbackIds = signal<Record<string, boolean>>({});
  audioErrors = signal<Record<string, string>>({});
  audioNotes = signal<Record<string, string>>({});

  correctCount = computed(() => {
    const map = this.itemStatuses();
    return this.items().filter((item) => map[item.id] === 'correct').length;
  });

  viewItems = computed<PhraseViewItem[]>(() => {
    const mode = this.practiceMode();
    const enableMode = !!this.currentSet().enablePracticeMode;
    return this.items().map((item) => {
      const segments = this.buildSegments(item);
      const activeBlanks = segments.filter((s) => {
        if (s.type !== 'blank' || !s.key) {
          return false;
        }
        if (!enableMode || mode === 'both') {
          return true;
        }
        return mode === 'verbs' ? s.category === 'verb' : s.category === 'pronoun';
      });
      return {
        id: item.id,
        item,
        segments,
        activeBlanks,
        isMultiBlank: activeBlanks.length > 1,
        hasBlankHints: activeBlanks.some((b) => !!b.hint),
        hintLabel: item.hintLabel ?? 'Verb',
        hintPrimary: item.hintText ?? item.infinitive ?? '',
        expectedText: activeBlanks.map((b) => b.answer ?? '').join(' / '),
      };
    });
  });

  private paramSub?: Subscription;
  private dataSub?: Subscription;
  private audioCache = new Map<string, LoadedMp3>();
  private audioInflight = new Map<string, Promise<LoadedMp3 | null>>();
  private audioCtx: AudioContext | null = null;
  private webAudioSource: AudioBufferSourceNode | null = null;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private http: HttpClient,
    private sanitizer: DomSanitizer
  ) {}

  ngOnInit(): void {
    this.paramSub = this.route.paramMap.subscribe((params) => {
      const id = params.get('id');
      const match =
        INTERACTIVE_PHRASE_SETS.find((item) => item.id === id) ||
        INTERACTIVE_PHRASE_SETS[0];
      this.currentSet.set(match);
      this.loadSet(match);
    });
  }

  ngOnDestroy(): void {
    this.paramSub?.unsubscribe();
    this.dataSub?.unsubscribe();
    this.clearAudioCache();
  }

  selectSet(id: string): void {
    this.router.navigate(['/interactive-phrases', id]);
  }

  openAudioHelp(): void {
    this.router.navigate(['/audio-help']);
  }

  trackByViewId(_: number, v: PhraseViewItem): string {
    return v.id;
  }

  trackBySeg(index: number, seg: PhraseSegment): string {
    return seg.key ? `blank-${seg.key}` : `text-${index}`;
  }

  private buildSegments(item: InteractivePhraseItem): PhraseSegment[] {
    if (item.segments && item.segments.length > 0) {
      return item.segments;
    }
    const segs: PhraseSegment[] = [];
    if (item.beforeBlank) {
      segs.push({ type: 'text', value: item.beforeBlank });
    }
    segs.push({
      type: 'blank',
      key: 'b1',
      answer: item.correctAnswer ?? item.correctVerb ?? '',
      placeholder: item.placeholder ?? 'verb',
    });
    if (item.afterBlank) {
      segs.push({ type: 'text', value: item.afterBlank });
    }
    return segs;
  }

  setPracticeMode(mode: PracticeMode): void {
    if (this.practiceMode() === mode) {
      return;
    }
    this.practiceMode.set(mode);
    this.blankStatuses.set({});
    this.itemStatuses.set({});
    this.focusedKey.set(null);
  }

  isBlankActive(seg: PhraseSegment): boolean {
    if (seg.type !== 'blank') {
      return false;
    }
    if (!this.currentSet().enablePracticeMode) {
      return true;
    }
    const mode = this.practiceMode();
    if (mode === 'both') {
      return true;
    }
    if (mode === 'verbs') {
      return seg.category === 'verb';
    }
    return seg.category === 'pronoun';
  }

  getBlankAnswer(itemId: string, blankKey: string): string {
    return this.answers()[this.makeKey(itemId, blankKey)] ?? '';
  }

  setBlankAnswer(itemId: string, blankKey: string, value: string): void {
    const key = this.makeKey(itemId, blankKey);
    const cleaned = scrubUserInput(value);
    this.answers.update((prev) => ({ ...prev, [key]: cleaned }));
    if (this.blankStatuses()[key] && this.blankStatuses()[key] !== 'idle') {
      this.blankStatuses.update((prev) => ({ ...prev, [key]: 'idle' }));
    }
    if (this.itemStatuses()[itemId] && this.itemStatuses()[itemId] !== 'idle') {
      this.itemStatuses.update((prev) => ({ ...prev, [itemId]: 'idle' }));
    }
  }

  getBlankStatus(itemId: string, blankKey: string): CheckStatus {
    return this.blankStatuses()[this.makeKey(itemId, blankKey)] ?? 'idle';
  }

  getItemStatus(itemId: string): CheckStatus {
    return this.itemStatuses()[itemId] ?? 'idle';
  }

  setFocused(itemId: string, blankKey: string): void {
    this.focusedKey.set(this.makeKey(itemId, blankKey));
  }

  checkOne(v: PhraseViewItem): void {
    const nextBlankStatuses = { ...this.blankStatuses() };
    let allCorrect = true;

    for (const b of v.activeBlanks) {
      const key = this.makeKey(v.id, b.key!);
      const userVal = this.normalize(this.answers()[key] ?? '');
      const expected = this.normalize(b.answer ?? '');
      const isRight = userVal === expected;
      nextBlankStatuses[key] = isRight ? 'correct' : 'incorrect';
      if (!isRight) {
        allCorrect = false;
      }
    }

    this.blankStatuses.set(nextBlankStatuses);
    this.itemStatuses.update((prev) => ({
      ...prev,
      [v.id]: allCorrect ? 'correct' : 'incorrect',
    }));
  }

  checkAll(): void {
    const nextBlankStatuses: Record<string, CheckStatus> = {};
    const nextItemStatuses: Record<string, CheckStatus> = {};

    for (const v of this.viewItems()) {
      let allCorrect = true;

      for (const b of v.activeBlanks) {
        const key = this.makeKey(v.id, b.key!);
        const userVal = this.normalize(this.answers()[key] ?? '');
        const expected = this.normalize(b.answer ?? '');
        const isRight = userVal === expected;
        nextBlankStatuses[key] = isRight ? 'correct' : 'incorrect';
        if (!isRight) {
          allCorrect = false;
        }
      }

      nextItemStatuses[v.id] = allCorrect ? 'correct' : 'incorrect';
    }

    this.blankStatuses.set(nextBlankStatuses);
    this.itemStatuses.set(nextItemStatuses);
  }

  toggleRevealAnswers(): void {
    this.showAnswers.update((v) => !v);
  }

  resetAll(): void {
    this.answers.set({});
    this.blankStatuses.set({});
    this.itemStatuses.set({});
    this.showAnswers.set(false);
  }

  insertAccent(char: string): void {
    if (!this.accentChars.includes(char)) {
      return;
    }
    let target = this.focusedKey();
    if (!target) {
      const firstView = this.viewItems()[0];
      const firstBlank = firstView?.activeBlanks[0];
      if (firstView && firstBlank?.key) {
        target = this.makeKey(firstView.id, firstBlank.key);
      }
    }
    if (!target) {
      return;
    }
    const [itemId, blankKey] = target.split('::');
    const current = this.answers()[target] ?? '';
    this.setBlankAnswer(itemId, blankKey, `${current}${char}`);
  }

  async toggleAudioPlayer(item: InteractivePhraseItem): Promise<void> {
    if (this.openAudioId() === item.id) {
      this.stopAllPlayback();
      this.openAudioId.set(null);
      return;
    }

    this.stopAllPlayback();
    // Create/unlock AudioContext synchronously during the user click so Web Audio fallback
    // is never blocked by Brave's autoplay policy.
    this.unlockAudioContext();

    this.openAudioId.set(item.id);
    this.setAudioError(item.id, '');
    this.setAudioNote(item.id, '');

    if (!item.audioUrl) {
      this.setAudioError(item.id, 'No audio file is linked for this sentence.');
      return;
    }

    const loaded = await this.ensureAudioLoaded(item.id, item.audioUrl);
    if (!loaded || this.openAudioId() !== item.id) {
      return;
    }

    if (this.audioFallbackIds()[item.id]) {
      await this.playViaWebAudio(item.id);
      return;
    }

    setTimeout(() => {
      if (this.openAudioId() !== item.id || this.audioFallbackIds()[item.id]) {
        return;
      }
      const audioEl = document.querySelector<HTMLAudioElement>(
        `audio[data-audio-id="${item.id}"]`
      );
      if (!audioEl) {
        return;
      }
      audioEl.currentTime = 0;
      audioEl.play().catch((err) => {
        if (this.audioFallbackIds()[item.id]) {
          return;
        }
        // Only show the manual-play hint if the element has not errored out.
        if (!audioEl.error && err?.name === 'NotAllowedError') {
          this.setAudioNote(item.id, 'Press play on the audio bar above to listen.');
        } else if (!audioEl.error) {
          void this.playViaWebAudio(item.id, true);
        }
      });
    }, 0);
  }

  async playViaWebAudio(itemId: string, isAutoFallback = false): Promise<void> {
    if (!isAutoFallback && this.webAudioPlayingId() === itemId) {
      this.stopWebAudio();
      return;
    }

    const loaded = this.audioCache.get(itemId);
    if (!loaded) {
      return;
    }

    this.stopWebAudio();
    this.unlockAudioContext();

    try {
      const ctx = this.audioCtx;
      if (!ctx) {
        this.setAudioError(itemId, 'Web Audio API is unavailable in this browser.');
        return;
      }
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      const decoded = await ctx.decodeAudioData(loaded.buffer.slice(0));
      const src = ctx.createBufferSource();
      src.buffer = decoded;
      src.connect(ctx.destination);
      src.onended = () => {
        if (this.webAudioPlayingId() === itemId) {
          this.webAudioPlayingId.set(null);
        }
      };
      this.webAudioSource = src;
      this.webAudioPlayingId.set(itemId);
      this.setAudioError(itemId, '');
      this.setAudioNote(itemId, isAutoFallback ? 'Playing using built-in audio decoder.' : '');
      src.start(0);
    } catch (err) {
      console.error('Web Audio playback failed:', err);
      this.webAudioPlayingId.set(null);
      this.setAudioError(
        itemId,
        `Could not decode MP3 in browser (${(err as Error)?.message || 'codec unsupported'}). Try Download MP3 ↓.`
      );
    }
  }

  async downloadAudio(item: InteractivePhraseItem): Promise<void> {
    if (!item.audioUrl) {
      return;
    }
    const filename = getSafeAudioFilename(item.audioUrl);
    if (!filename) {
      this.openAudioId.set(item.id);
      this.setAudioError(item.id, 'Invalid audio file path.');
      return;
    }

    this.audioDownloadingId.set(item.id);
    this.setAudioError(item.id, '');
    try {
      const loaded = await this.ensureAudioLoaded(item.id, item.audioUrl);
      if (!loaded) {
        this.openAudioId.set(item.id);
        return;
      }
      triggerBlobDownload(loaded.blobUrl, loaded.filename);
      this.setAudioNote(item.id, `Download requested: ${loaded.filename}`);
    } finally {
      if (this.audioDownloadingId() === item.id) {
        this.audioDownloadingId.set(null);
      }
    }
  }

  onAudioElementError(itemId: string, event: Event): void {
    const audioEl = event.target as HTMLAudioElement | null;
    const reason = describeMediaError(audioEl);
    console.warn(`HTMLAudioElement error for ${itemId}: ${reason}`);
    this.setAudioNote(itemId, '');
    this.audioFallbackIds.update((prev) => ({ ...prev, [itemId]: true }));
    void this.playViaWebAudio(itemId, true);
  }

  private async ensureAudioLoaded(itemId: string, audioUrl: string): Promise<LoadedMp3 | null> {
    const cached = this.audioCache.get(itemId);
    if (cached) {
      return cached;
    }

    const existing = this.audioInflight.get(itemId);
    if (existing) {
      return existing;
    }

    this.audioLoadingId.set(itemId);
    const task = (async () => {
      try {
        const loaded = await fetchVerifiedMp3(audioUrl);
        this.audioCache.set(itemId, loaded);
        this.activeAudioSrc.update((prev) => ({
          ...prev,
          [itemId]: this.sanitizer.bypassSecurityTrustUrl(loaded.dataUrl),
        }));
        return loaded;
      } catch (err) {
        console.error('Failed to load audio:', err);
        this.setAudioError(
          itemId,
          (err as Error)?.message || 'Could not load audio. Please try again.'
        );
        return null;
      } finally {
        this.audioInflight.delete(itemId);
        if (this.audioLoadingId() === itemId) {
          this.audioLoadingId.set(null);
        }
      }
    })();

    this.audioInflight.set(itemId, task);
    return task;
  }

  private unlockAudioContext(): void {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) {
        return;
      }
      if (!this.audioCtx) {
        this.audioCtx = new AudioCtx();
      }
      if (this.audioCtx.state === 'suspended') {
        void this.audioCtx.resume();
      }
    } catch {
      // Ignore if AudioContext cannot be created here
    }
  }

  private stopWebAudio(): void {
    if (this.webAudioSource) {
      try {
        this.webAudioSource.stop();
      } catch {
        // Ignore if already stopped
      }
      this.webAudioSource.disconnect();
      this.webAudioSource = null;
    }
    this.webAudioPlayingId.set(null);
  }

  private stopAllPlayback(): void {
    this.stopWebAudio();
    document.querySelectorAll<HTMLAudioElement>('audio.audio-player').forEach((el) => {
      el.pause();
    });
  }

  private setAudioError(itemId: string, msg: string): void {
    this.audioErrors.update((prev) => {
      if (!msg && !(itemId in prev)) {
        return prev;
      }
      const next = { ...prev };
      if (msg) {
        next[itemId] = msg;
      } else {
        delete next[itemId];
      }
      return next;
    });
  }

  private setAudioNote(itemId: string, msg: string): void {
    this.audioNotes.update((prev) => {
      if (!msg && !(itemId in prev)) {
        return prev;
      }
      const next = { ...prev };
      if (msg) {
        next[itemId] = msg;
      } else {
        delete next[itemId];
      }
      return next;
    });
  }

  private clearAudioCache(): void {
    this.stopAllPlayback();
    for (const item of this.audioCache.values()) {
      URL.revokeObjectURL(item.blobUrl);
    }
    this.audioCache.clear();
    this.audioInflight.clear();
    this.activeAudioSrc.set({});
    this.audioFallbackIds.set({});
    this.audioErrors.set({});
    this.audioNotes.set({});
    this.audioLoadingId.set(null);
    this.audioDownloadingId.set(null);
  }

  private makeKey(itemId: string, blankKey: string): string {
    return `${itemId}::${blankKey}`;
  }

  private normalize(value: string): string {
    return scrubUserInput(value).trim().toLocaleLowerCase('pt-PT');
  }

  retryLoad(): void {
    this.loadSet(this.currentSet());
  }

  private loadSet(config: InteractivePhraseSetConfig): void {
    this.dataSub?.unsubscribe();
    this.openAudioId.set(null);
    this.clearAudioCache();
    this.items.set([]);
    this.answers.set({});
    this.blankStatuses.set({});
    this.itemStatuses.set({});
    this.showAnswers.set(false);
    this.focusedKey.set(null);
    this.practiceMode.set('both');
    this.error.set(false);

    if (!config.dataFile) {
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    this.dataSub = this.http
      .get<InteractivePhraseItem[]>(config.dataFile)
      .pipe(retry({ count: 1, delay: 600 }))
      .subscribe({
        next: (data) => {
          this.items.set(Array.isArray(data) ? data : []);
          this.loading.set(false);
        },
        error: (err) => {
          console.error('Failed to load interactive phrases:', err);
          this.error.set(true);
          this.loading.set(false);
        },
      });
  }
}
