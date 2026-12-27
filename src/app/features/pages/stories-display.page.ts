import { Component, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { isSafeAssetFilename } from '../../core/utils/input-scrubber';

@Component({
  selector: 'app-stories-display',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="story-container">
      <div class="story-header">
        <button class="back-btn" (click)="goBack()">← Back to Stories</button>
        <h1>{{ storyTitle() }}</h1>
        <div class="word-hover-display" id="hoverDisplay">Hover over a word to see its translation</div>
      </div>

      <div class="audio-player-bar">
        <button class="audio-btn" (click)="playStory()" [disabled]="isAudioPlaying() || isAudioPaused()">🔊 Play</button>
        <button class="audio-btn secondary" (click)="togglePauseResume()" [disabled]="!isAudioPlaying() && !isAudioPaused()">
          @if (isAudioPaused()) {
            ▶ Resume
          } @else {
            ⏸ Pause
          }
        </button>
        <button class="audio-btn secondary" (click)="stopStory()" [disabled]="!isAudioPlaying() && !isAudioPaused()">⏹ Stop</button>
        <div class="progress-bar">
          <div class="progress-fill" [style.width.%]="audioProgress()"></div>
        </div>
        <div class="audio-status">
          @if (isAudioPlaying()) {
            <span class="playing-indicator">▶ Playing...</span>
          } @else if (isAudioPaused()) {
            <span class="paused-indicator">⏸ Paused</span>
          }
        </div>
      </div>

      @if (storyContent(); as content) {
        <div class="story-content" [innerHTML]="content"></div>
      } @else {
        <p class="loading">Loading story...</p>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: [`
    .story-container {
      padding: 20px;
      max-width: 800px;
      margin: 0 auto;
      position: relative;
    }

    .story-header {
      margin-bottom: 30px;
    }

    .back-btn {
      padding: 8px 12px;
      background-color: #6b7280;
      color: white;
      border: none;
      border-radius: 4px;
      font-size: 14px;
      cursor: pointer;
      margin-bottom: 16px;
      transition: background-color 0.2s;
    }

    .back-btn:hover {
      background-color: #4b5563;
    }

    .audio-player-bar {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 16px;
      background-color: #1f2937;
      border: 1px solid #374151;
      border-radius: 8px;
      margin-bottom: 20px;
    }

    .audio-btn {
      padding: 8px 16px;
      background-color: #3b82f6;
      color: white;
      border: none;
      border-radius: 6px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s;
      white-space: nowrap;
    }

    .audio-btn:hover:not(:disabled) {
      background-color: #2563eb;
    }

    .audio-btn:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    .audio-btn.secondary {
      background-color: #6b7280;
      font-size: 13px;
      padding: 6px 12px;
    }

    .audio-btn.secondary:hover:not(:disabled) {
      background-color: #4b5563;
    }

    .progress-bar {
      flex: 1;
      height: 4px;
      background-color: #374151;
      border-radius: 2px;
      overflow: hidden;
      min-width: 100px;
    }

    .progress-fill {
      height: 100%;
      background-color: #3b82f6;
      transition: width 0.1s linear;
    }

    .audio-status {
      margin-left: auto;
      color: #9ca3af;
      font-size: 13px;
      min-width: 100px;
      text-align: right;
    }

    .playing-indicator {
      color: #10b981;
      font-weight: 600;
      animation: pulse 1s infinite;
    }

    .paused-indicator {
      color: #f59e0b;
      font-weight: 600;
    }

    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.7; }
    }

    .story-header h1 {
      font-size: 32px;
      color: #1f2937;
      margin: 0;
    }

    .word-hover-display {
      margin-top: 16px;
      padding: 12px 16px;
      background-color: rgba(59, 130, 246, 0.1);
      border-left: 4px solid #3b82f6;
      border-radius: 4px;
      font-size: 18px;
      font-weight: 600;
      color: #3b82f6;
      min-height: 28px;
      transition: all 0.2s ease;
    }

    .story-content {
      line-height: 1.8;
      color: #e5e7eb;
      font-size: 16px;
      position: relative;
      z-index: 1;
    }

    .story-content h1,
    .story-content h2,
    .story-content h3 {
      color: #1f2937;
      margin-top: 24px;
      margin-bottom: 12px;
    }

    .story-content p {
      margin-bottom: 16px;
    }

    .story-content ul,
    .story-content ol {
      margin: 16px 0;
      padding-left: 24px;
    }

    .word-hover {
      position: relative;
      cursor: help;
      border-bottom: 2px dotted #3b82f6;
      transition: background-color 0.2s;
      display: inline;
    }

    .word-hover:hover {
      background-color: rgba(59, 130, 246, 0.15);
    }

    /* Custom tooltip styling */
    .word-hover[title]:hover::after {
      content: attr(title);
      position: absolute;
      bottom: calc(100% + 12px);
      left: 50%;
      transform: translateX(-50%);
      background-color: #1f2937;
      color: #e5e7eb;
      padding: 14px 18px;
      border-radius: 8px;
      white-space: nowrap;
      font-size: 22px;
      font-weight: 600;
      z-index: 1000;
      border: 2px solid #3b82f6;
      box-shadow: 0 6px 16px rgba(0, 0, 0, 0.5);
      pointer-events: none;
      letter-spacing: 0.5px;
    }

    .loading {
      text-align: center;
      color: #9ca3af;
      padding: 40px;
    }
  `]
})
export class StoriesDisplayPage implements OnInit {
  storyTitle = signal('');
  storyContent = signal<SafeHtml>('');
  private filename = '';
  isAudioPlaying = signal(false);
  isAudioPaused = signal(false);
  audioProgress = signal(0);
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private audioStartTime = 0;
  private progressInterval: any = null;

  constructor(
    private route: ActivatedRoute,
    private http: HttpClient,
    private router: Router,
    private sanitizer: DomSanitizer
  ) {}

  ngOnInit() {
    this.route.params.subscribe(params => {
      this.filename = params['filename'];
      this.loadStory();
    });
  }

  attachTooltips() {
    // Attach tooltips to all word-hover spans after content is rendered
    const wordHovers = document.querySelectorAll('.story-content .word-hover');
    const hoverDisplay = document.getElementById('hoverDisplay');
    console.log('Found word-hover elements:', wordHovers.length);
    
    wordHovers.forEach((span: any) => {
      const translation = span.getAttribute('data-translation');
      const word = span.textContent;
      
      if (translation) {
        span.setAttribute('title', translation);
        console.log('Added title:', translation);
        
        // Add hover listeners to update the display with translation
        span.addEventListener('mouseenter', () => {
          if (hoverDisplay) {
            hoverDisplay.textContent = translation;
          }
        });
        
        span.addEventListener('mouseleave', () => {
          if (hoverDisplay) {
            hoverDisplay.textContent = 'Hover over a word to see its translation';
          }
        });
      }
    });
  }

  loadStory() {
    if (!isSafeAssetFilename(this.filename, ['.html', '.md', '.txt'])) {
      this.storyContent.set(this.sanitizer.bypassSecurityTrustHtml('<p>Invalid story file.</p>'));
      return;
    }
    const url = `/stories/${this.filename}`;
    this.http.get(url, { responseType: 'text' }).subscribe({
      next: (content) => {
        this.storyTitle.set(
          this.filename
            .replace(/\.(md|html)$/, '')
            .split('-')
            .map(word => word.charAt(0).toUpperCase() + word.slice(1))
            .join(' ')
        );
        // Check if it's HTML or markdown
        let htmlContent = content;
        if (this.filename.endsWith('.md')) {
          htmlContent = this.markdownToHtml(content);
        }
        // For HTML files, just use as-is since they already have the spans
        this.storyContent.set(this.sanitizer.bypassSecurityTrustHtml(htmlContent));
        // Attach tooltips after content is rendered - use multiple delays to ensure DOM is updated
        setTimeout(() => this.attachTooltips(), 100);
      },
      error: (err) => {
        console.error('Error loading story:', err);
        this.storyContent.set(this.sanitizer.bypassSecurityTrustHtml('<p>Error loading story. Please try again.</p>'));
      }
    });
  }

  markdownToHtml(markdown: string): string {
    let html = markdown;

    // Handle h1
    html = html.replace(/^# (.*?)$/gm, '<h1>$1</h1>');

    // Handle h2
    html = html.replace(/^## (.*?)$/gm, '<h2>$1</h2>');

    // Handle h3
    html = html.replace(/^### (.*?)$/gm, '<h3>$1</h3>');

    // Handle bold
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

    // Handle italic
    html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');

    // Split by double newlines to create paragraphs, but preserve existing HTML
    const paragraphs = html.split('\n\n');
    html = paragraphs.map(paragraph => {
      const trimmed = paragraph.trim();
      // Skip if already a heading, list, or contains word-hover spans
      if (trimmed.startsWith('<h') || 
          trimmed.startsWith('<ul') || 
          trimmed.startsWith('<ol') ||
          trimmed.includes('<span class="word-hover"')) {
        return trimmed;
      }
      // Wrap plain text in paragraph tags
      return trimmed ? `<p>${trimmed}</p>` : '';
    }).filter(p => p).join('');

    // Handle unordered lists
    html = html.replace(/^\* (.*?)$/gm, '<li>$1</li>');
    html = html.replace(/(<li>.*?<\/li>)/s, '<ul>$1</ul>');

    // Handle ordered lists
    html = html.replace(/^\d+\. (.*?)$/gm, '<li>$1</li>');

    return html;
  }

  goBack() {
    this.router.navigate(['/stories-picker']);
  }

  playStory() {
    const storyText = this.extractPlainText();
    if (!storyText) return;

    this.speakText(storyText);
  }

  togglePauseResume() {
    if ('speechSynthesis' in window) {
      // Check actual pause state from Web Speech API
      if (speechSynthesis.paused) {
        // Resume playback
        speechSynthesis.resume();
        this.isAudioPaused.set(false);
        this.isAudioPlaying.set(true);
        this.audioStartTime = Date.now() - (this.audioProgress() / 100) * 10000; // Adjust for progress
      } else if (this.isAudioPlaying()) {
        // Pause playback
        speechSynthesis.pause();
        this.isAudioPaused.set(true);
        this.isAudioPlaying.set(false);
      }
    }
  }

  stopStory() {
    if ('speechSynthesis' in window) {
      speechSynthesis.cancel();
      this.isAudioPlaying.set(false);
      this.isAudioPaused.set(false);
      this.audioProgress.set(0);
      if (this.progressInterval) {
        clearInterval(this.progressInterval);
        this.progressInterval = null;
      }
    }
  }

  private speakText(text: string) {
    if ('speechSynthesis' in window) {
      // Cancel any ongoing speech
      speechSynthesis.cancel();
      this.isAudioPaused.set(false);

      // Split text into sentences (handles periods, question marks, exclamation marks)
      const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
      const cleanSentences = sentences.map(s => s.trim()).filter(s => s.length > 0);

      this.audioStartTime = Date.now();
      this.startProgressTracking(text);
      this.isAudioPlaying.set(true);

      // Speak sentences with pauses between them
      this.speakSentences(cleanSentences, 0);
    }
  }

  private speakSentences(sentences: string[], index: number) {
    if (index >= sentences.length) {
      this.isAudioPlaying.set(false);
      this.isAudioPaused.set(false);
      this.audioProgress.set(0);
      if (this.progressInterval) {
        clearInterval(this.progressInterval);
        this.progressInterval = null;
      }
      return;
    }

    const sentence = sentences[index];
    const utterance = new SpeechSynthesisUtterance(sentence);
    utterance.lang = 'pt-PT'; // European Portuguese
    utterance.rate = 0.7; // Slower speed for clarity
    utterance.pitch = 1;
    utterance.volume = 1;

    this.currentUtterance = utterance;

    utterance.onend = () => {
      // Add a longer pause (1.5 seconds) before next sentence
      setTimeout(() => {
        if (!this.isAudioPaused()) {
          this.speakSentences(sentences, index + 1);
        }
      }, 1500);
    };

    utterance.onerror = () => {
      this.isAudioPlaying.set(false);
      this.isAudioPaused.set(false);
      if (this.progressInterval) {
        clearInterval(this.progressInterval);
        this.progressInterval = null;
      }
      console.error('Speech synthesis error');
    };

    speechSynthesis.speak(utterance);
  }

  private startProgressTracking(text: string) {
    // Estimate duration based on text length and speech rate
    const estimatedDurationMs = (text.length / 10) * (1 / 0.7) * 1000;
    
    if (this.progressInterval) {
      clearInterval(this.progressInterval);
    }

    this.progressInterval = setInterval(() => {
      if (this.isAudioPlaying()) {
        const elapsed = Date.now() - this.audioStartTime;
        const progress = Math.min((elapsed / estimatedDurationMs) * 100, 100);
        this.audioProgress.set(progress);
      }
    }, 100);
  }

  private extractPlainText(): string {
    // Create a temporary element to extract plain text from HTML
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = document.querySelector('.story-content')?.innerHTML || '';
    
    // Remove all span tags but keep their content
    const spans = tempDiv.querySelectorAll('.word-hover');
    spans.forEach(span => {
      const parent = span.parentNode;
      while (span.firstChild) {
        parent?.insertBefore(span.firstChild, span);
      }
      parent?.removeChild(span);
    });

    return tempDiv.textContent || '';
  }
}
