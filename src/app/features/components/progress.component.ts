import {CommonModule} from '@angular/common';
import { Component, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { QuizService } from '../../core/services/quiz.service';

@Component({
  standalone: true,
  selector: 'app-progress',
  imports: [CommonModule],
  template: `
    <div class="bar" *ngIf="total() > 0">
      <div class="meta">Pergunta {{ current() + 1 }} / {{ total() }}</div>
      <div class="track"><div class="fill" [style.width.%]="pct()"></div></div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: [`
    .bar { padding: 10px 20px; border-bottom: 1px solid #1f2937; }
    .meta { font-size: 12px; color: #a8b3cf; margin-bottom: 6px; }
    .track { height: 8px; background: #111827; border-radius: 999px; overflow:hidden; }
    .fill { height:100%; background: #3b82f6; }
  `]
})
export class ProgressComponent {
  current = signal(0);
  total = signal(0);
  pct = computed(() => this.total() > 0 ? ((this.current() + 1) / this.total()) * 100 : 0);

  constructor(private router: Router, private quizSvc: QuizService) {
    // total will be set once quiz is loaded
    this.updateFromUrl(this.router.url);

    this.router.events
      .pipe(filter(e => e instanceof NavigationEnd))
      .subscribe(() => this.updateFromUrl(this.router.url));
  }

  private updateFromUrl(url: string) {
    // Try to read quiz length, but don't crash if not loaded yet
    try {
      this.total.set(this.quizSvc.questionCount());
    } catch {
      this.total.set(0);
      return;
    }

    const m = url.match(/\/quiz\/q\/(\d+)/);
    this.current.set(m ? Number(m[1]) : 0);
  }
}