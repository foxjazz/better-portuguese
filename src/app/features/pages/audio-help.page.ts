import { ChangeDetectionStrategy, Component, OnDestroy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DomSanitizer, SafeUrl } from '@angular/platform-browser';
import { Router } from '@angular/router';
import {
  LoadedMp3,
  describeMediaError,
  fetchVerifiedMp3,
  triggerBlobDownload,
} from '../../core/utils/mp3-player';

@Component({
  selector: 'app-audio-help',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <div class="wrap">
      <h1 class="h">Audio Playback Help (Brave &amp; Other Browsers)</h1>
      <p class="s">
        Good news: <strong>no browser extension is needed</strong>. Brave, Chrome, Edge,
        Safari, and Firefox all play MP3 files natively.
      </p>

      <section class="card test-card">
        <h2 class="card-title">1. Quick Sound Test</h2>
        <p class="card-text">
          Test whether Brave can load and play a sample European Portuguese clip right here:
        </p>
        <div class="test-actions">
          <button type="button" class="btn primary" (click)="runSoundTest()" [disabled]="testing()">
            {{ testing() ? 'Testing…' : '🔊 Test Sample MP3' }}
          </button>
          <button type="button" class="btn secondary" (click)="downloadSample()" [disabled]="downloading()">
            {{ downloading() ? 'Downloading…' : 'Download Sample MP3 ↓' }}
          </button>
        </div>
        <div class="status ok" *ngIf="testMessage()">{{ testMessage() }}</div>
        <div class="status err" *ngIf="testError()">{{ testError() }}</div>
        <audio
          *ngIf="testSrc() as src"
          [hidden]="useFallback()"
          controls
          preload="auto"
          class="audio-player"
          data-audio-id="help-test"
          [src]="src"
          (error)="onSampleError($event)"
        ></audio>
      </section>

      <section class="card">
        <h2 class="card-title">2. Fixes for Brave Browser</h2>
        <ol class="steps">
          <li>
            <strong>Allow Sound &amp; Autoplay for this site:</strong>
            Click the lock or tune icon on the left side of Brave's address bar →
            <strong>Site settings</strong> → set <strong>Sound</strong> to <em>Allow</em>,
            and set <strong>Autoplay</strong> to <em>Allow</em> (or open
            <code>brave://settings/content/autoplay</code>).
          </li>
          <li>
            <strong>Check if the tab is muted:</strong>
            Right-click the browser tab and make sure it says <em>Mute site</em>
            (not <em>Unmute site</em>).
          </li>
          <li>
            <strong>Try Brave Shields toggled down temporarily:</strong>
            Click the orange lion icon in Brave's address bar and toggle Shields off for
            this site while testing inside the preview frame.
          </li>
          <li>
            <strong>Press the Play triangle directly:</strong>
            If Brave blocks automatic playback, click the play button inside the gray audio
            bar directly after clicking <em>Play Audio</em>.
          </li>
          <li>
            <strong>Check your device audio output:</strong>
            Confirm system volume isn't muted and the right speakers or headphones are selected.
          </li>
          <li>
            <strong>Try outside the preview frame:</strong>
            Embedded preview frames sometimes restrict downloads or autoplay. Opening the
            live app URL directly in its own Brave tab usually resolves both playback and
            downloads.
          </li>
        </ol>
      </section>

      <section class="card">
        <h2 class="card-title">3. Should I install an MP3 extension?</h2>
        <p class="card-text">
          You don't need one—and avoiding unnecessary audio extensions keeps your browser
          faster and safer. If <strong>Download Sample MP3 ↓</strong> saves the file and it
          plays in your computer's built-in media player (Windows Media Player, QuickTime,
          or VLC), the audio file itself is fine and one of the Brave settings above is
          blocking browser playback.
        </p>
      </section>

      <div class="footer-actions">
        <button type="button" class="btn secondary" (click)="goBackToPhrases()">
          ← Back to Interactive Phrases
        </button>
      </div>
    </div>
  `,
  styles: [`
    .wrap {
      padding: 28px 22px 52px;
      max-width: 760px;
      margin: 0 auto;
      color: #e6edf3;
    }

    .h {
      font-size: 26px;
      margin: 0 0 8px;
      font-weight: 700;
      text-align: center;
    }

    .s {
      margin: 0 0 24px;
      color: #a8b3cf;
      font-size: 15px;
      text-align: center;
      line-height: 1.5;
    }

    .card {
      padding: 22px 24px;
      margin-bottom: 16px;
      border-radius: 14px;
      border: 1px solid #1f2937;
      background: #0f1623;
    }

    .test-card {
      border-color: #1e3a5f;
      background: linear-gradient(135deg, #0f1623 0%, #101f33 100%);
    }

    .card-title {
      margin: 0 0 10px;
      font-size: 18px;
      font-weight: 700;
      color: #e6edf3;
    }

    .card-text {
      margin: 0 0 14px;
      color: #cbd5e1;
      font-size: 14px;
      line-height: 1.6;
    }

    .steps {
      margin: 0;
      padding-left: 20px;
      color: #cbd5e1;
      font-size: 14px;
      line-height: 1.65;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .steps code {
      background: #111827;
      border: 1px solid #334155;
      border-radius: 4px;
      padding: 1px 6px;
      font-size: 12px;
      color: #93c5fd;
    }

    .test-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin-bottom: 12px;
    }

    .btn {
      padding: 9px 16px;
      border-radius: 8px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      border: 1px solid transparent;
      transition: background 0.2s, border-color 0.2s;
    }

    .btn:disabled {
      opacity: 0.6;
      cursor: wait;
    }

    .primary {
      background: #2563eb;
      border-color: #3b82f6;
      color: #ffffff;
    }

    .primary:hover:not(:disabled) {
      background: #1d4ed8;
    }

    .secondary {
      background: #1f2937;
      border-color: #334155;
      color: #e6edf3;
    }

    .secondary:hover:not(:disabled) {
      border-color: #60a5fa;
    }

    .status {
      font-size: 13px;
      margin: 6px 0 10px;
      line-height: 1.4;
    }

    .ok {
      color: #34d399;
    }

    .err {
      color: #fca5a5;
    }

    .audio-player {
      width: 100%;
      max-width: 420px;
      height: 36px;
      margin-top: 4px;
    }

    .footer-actions {
      display: flex;
      justify-content: center;
      margin-top: 22px;
    }
  `],
})
export class AudioHelpPage implements OnDestroy {
  private readonly sampleUrl = '/phrases/audio/ip1-1.mp3';
  private loaded: LoadedMp3 | null = null;
  private audioCtx: AudioContext | null = null;
  private activeSrc: AudioBufferSourceNode | null = null;

  testing = signal(false);
  downloading = signal(false);
  useFallback = signal(false);
  testSrc = signal<SafeUrl | null>(null);
  testMessage = signal('');
  testError = signal('');

  constructor(
    private router: Router,
    private sanitizer: DomSanitizer
  ) {}

  ngOnDestroy(): void {
    this.activeSrc?.stop();
    if (this.loaded) {
      URL.revokeObjectURL(this.loaded.blobUrl);
      this.loaded = null;
    }
  }

  async runSoundTest(): Promise<void> {
    this.testing.set(true);
    this.testMessage.set('');
    this.testError.set('');
    this.unlockAudioContext();
    try {
      const loaded = await this.ensureSample();
      if (!loaded) {
        return;
      }
      if (this.useFallback()) {
        await this.playViaWebAudio(loaded);
        return;
      }
      setTimeout(() => {
        const audio = document.querySelector<HTMLAudioElement>('audio[data-audio-id="help-test"]');
        if (!audio || this.useFallback()) {
          return;
        }
        audio.currentTime = 0;
        audio
          .play()
          .then(() => {
            this.testMessage.set('Sample MP3 loaded and playing ("Eu paguei por isso.").');
          })
          .catch((err) => {
            if (!audio.error && err?.name === 'NotAllowedError') {
              this.testMessage.set(
                'Sample MP3 loaded. Your browser blocked autoplay—click the play triangle below.'
              );
            } else if (!audio.error) {
              void this.playViaWebAudio(loaded);
            }
          });
      }, 0);
    } finally {
      this.testing.set(false);
    }
  }

  onSampleError(event: Event): void {
    const reason = describeMediaError(event.target as HTMLAudioElement | null);
    console.warn(`Audio help sample error: ${reason}`);
    this.useFallback.set(true);
    if (this.loaded) {
      void this.playViaWebAudio(this.loaded);
    } else {
      this.testError.set(`HTML5 audio failed (${reason}).`);
    }
  }

  async downloadSample(): Promise<void> {
    this.downloading.set(true);
    this.testError.set('');
    try {
      const loaded = await this.ensureSample();
      if (!loaded) {
        return;
      }
      triggerBlobDownload(loaded.blobUrl, loaded.filename);
      this.testMessage.set(`Download requested for ${loaded.filename}.`);
    } finally {
      this.downloading.set(false);
    }
  }

  goBackToPhrases(): void {
    this.router.navigate(['/interactive-phrases', 'set-1']);
  }

  private async ensureSample(): Promise<LoadedMp3 | null> {
    if (this.loaded) {
      return this.loaded;
    }
    try {
      const loaded = await fetchVerifiedMp3(this.sampleUrl);
      this.loaded = loaded;
      this.testSrc.set(this.sanitizer.bypassSecurityTrustUrl(loaded.dataUrl));
      return loaded;
    } catch (err) {
      console.error('Sound test failed:', err);
      this.testError.set((err as Error)?.message || 'Could not load sample MP3.');
      return null;
    }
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
      // Ignore
    }
  }

  private async playViaWebAudio(loaded: LoadedMp3): Promise<void> {
    try {
      if (!this.audioCtx) {
        this.unlockAudioContext();
      }
      const ctx = this.audioCtx;
      if (!ctx) {
        this.testError.set('Web Audio API is unavailable in this browser.');
        return;
      }
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      this.activeSrc?.stop();
      const decoded = await ctx.decodeAudioData(loaded.buffer.slice(0));
      const src = ctx.createBufferSource();
      src.buffer = decoded;
      src.connect(ctx.destination);
      this.activeSrc = src;
      this.testError.set('');
      this.testMessage.set('Playing sample MP3 via built-in audio decoder ("Eu paguei por isso.").');
      src.start(0);
    } catch (err) {
      this.testError.set(
        `Could not decode MP3 (${(err as Error)?.message || 'codec unsupported'}). Try Download Sample MP3 ↓.`
      );
    }
  }
}
