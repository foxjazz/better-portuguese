import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NavigationEnd, Router } from '@angular/router';
import { Subscription, filter } from 'rxjs';
import { INTERACTIVE_PHRASE_SETS } from '../data/interactive-phrases.config';

const ROUTE_TITLES: Record<string, string> = {
  pick: 'Better Portuguese',
  'flash-cards': 'Flash Cards — Phrases',
  'flash-cards-reflexive': 'Flash Reflexives',
  'interactive-phrases': 'Interactive Phrases',
  'audio-help': 'Audio Help',
  'spell-nouns': 'Spell Nouns',
  'spell-it': 'Verb Conjugations',
  'spell-verb-endings': 'Verb Endings',
  'spell-irregular-verbs': 'Irregular Verbs',
  'spell-adjectives': 'Spell Adjectives',
  'spell-positional-words': 'Spell Positional Words',
  'spell-sets': 'Spelling Sets',
  'nouns-mcq': 'Nouns (Multiple Choice)',
  'adjectives-mcq': 'Adjectives (Multiple Choice)',
  'adverbs-mcq': 'Adverbs (Multiple Choice)',
  'verb-sets': 'Verb Sets',
  'ar-verb-meanings': 'AR Verb Meanings',
  'er-verb-meanings': 'ER Verb Meanings',
  'ir-verb-meanings': 'IR Verb Meanings',
  'positional-mcq': 'Positional Words',
  'match-nouns': 'Match Nouns',
  'match-adjectives': 'Match Adjectives',
  'match-verbs': 'Match Verbs Sets',
  'mix-verbs': 'Match Verbs Mixed',
  'match-positional': 'Match Positional Words',
  'stories-picker': 'Reading Practice — Stories',
  'stories-display': 'Story Reader',
  'correct-sentence': 'Complete the Sentence',
  quiz: 'Quiz',
};

@Component({
  standalone: true,
  selector: 'app-page-header',
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <header class="page-header">
      <button type="button" class="back-top-btn" (click)="goBackToTop()">
        ← Back to Top
      </button>
      <div class="page-title">{{ pageTitle() }}</div>
      <div class="spacer" aria-hidden="true"></div>
    </header>
  `,
  styles: [`
    .page-header {
      position: sticky;
      top: 0;
      z-index: 100;
      display: grid;
      grid-template-columns: 1fr auto 1fr;
      align-items: center;
      gap: 12px;
      padding: 12px 20px;
      background: rgba(15, 22, 35, 0.96);
      border-bottom: 1px solid #1f2937;
      backdrop-filter: blur(8px);
    }

    .back-top-btn {
      justify-self: start;
      padding: 7px 14px;
      border-radius: 8px;
      border: 1px solid #334155;
      background: #111827;
      color: #60a5fa;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.2s, border-color 0.2s, color 0.2s;
      white-space: nowrap;
    }

    .back-top-btn:hover {
      background: #1f2937;
      border-color: #60a5fa;
      color: #e6edf3;
    }

    .page-title {
      justify-self: center;
      font-size: 15px;
      font-weight: 700;
      color: #e6edf3;
      text-align: center;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 55vw;
    }

    .spacer {
      justify-self: end;
    }

    @media (max-width: 600px) {
      .page-header {
        grid-template-columns: auto 1fr;
        padding: 10px 14px;
      }

      .page-title {
        justify-self: end;
        max-width: 52vw;
        font-size: 13px;
      }

      .spacer {
        display: none;
      }
    }
  `],
})
export class PageHeaderComponent implements OnInit, OnDestroy {
  pageTitle = signal('Better Portuguese');
  private navSub?: Subscription;

  constructor(private router: Router) {}

  ngOnInit(): void {
    this.updateTitle(this.router.url);
    this.navSub = this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => {
        this.updateTitle(event.urlAfterRedirects || event.url);
      });
  }

  ngOnDestroy(): void {
    this.navSub?.unsubscribe();
  }

  goBackToTop(): void {
    const path = this.cleanPath(this.router.url);
    if (path === '/pick' || path === '/') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    this.router.navigateByUrl('/pick').then(() => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  private cleanPath(url: string): string {
    return url.split('?')[0].split('#')[0];
  }

  private updateTitle(url: string): void {
    const segments = this.cleanPath(url).split('/').filter(Boolean);
    const primary = segments[0] || 'pick';

    if (primary === 'interactive-phrases' && segments[1]) {
      const found = INTERACTIVE_PHRASE_SETS.find((s) => s.id === segments[1]);
      if (found) {
        this.pageTitle.set(found.label);
        return;
      }
    }

    if (primary === 'stories-display' && segments[1]) {
      const formatted = decodeURIComponent(segments[1])
        .replace(/\.(md|html)$/, '')
        .split('-')
        .map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1) : ''))
        .join(' ');
      this.pageTitle.set(formatted || 'Story Reader');
      return;
    }

    this.pageTitle.set(ROUTE_TITLES[primary] || 'Better Portuguese');
  }
}
