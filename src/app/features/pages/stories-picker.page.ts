import { Component, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, forkJoin, map, of, switchMap } from 'rxjs';

type StoryListItem = {
  filename: string;
  title: string;
};

@Component({
  selector: 'app-stories-picker',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="stories-container">
      <div class="stories-header">
        <h2>📖 Stories</h2>
        <p>Select a story to read</p>
      </div>

      <div class="stories-list">
        @if (stories().length > 0) {
          @for (story of stories(); track story.filename) {
            <button
              class="story-btn"
              (click)="selectStory(story.filename)"
              [attr.aria-label]="'Read ' + story.title"
            >
              {{ story.title }}
            </button>
          }
        } @else {
          <p class="no-stories">No stories available</p>
        }
      </div>

      <button class="back-btn" (click)="goBack()">← Back</button>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: [`
    .stories-container {
      padding: 20px;
      max-width: 600px;
      margin: 0 auto;
    }

    .stories-header {
      text-align: center;
      margin-bottom: 30px;
    }

    .stories-header h2 {
      font-size: 28px;
      margin: 0 0 8px 0;
      color: #1f2937;
    }

    .stories-header p {
      color: #6b7280;
      margin: 0;
    }

    .stories-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
      margin-bottom: 20px;
    }

    .story-btn {
      padding: 12px 16px;
      background-color: #3b82f6;
      color: white;
      border: none;
      border-radius: 6px;
      font-size: 16px;
      font-weight: 500;
      cursor: pointer;
      transition: background-color 0.2s;
      text-align: left;
    }

    .story-btn:hover {
      background-color: #2563eb;
    }

    .story-btn:active {
      background-color: #1d4ed8;
    }

    .no-stories {
      text-align: center;
      color: #9ca3af;
      padding: 20px;
    }

    .back-btn {
      width: 100%;
      padding: 10px;
      background-color: #6b7280;
      color: white;
      border: none;
      border-radius: 6px;
      font-size: 14px;
      cursor: pointer;
      transition: background-color 0.2s;
    }

    .back-btn:hover {
      background-color: #4b5563;
    }
  `]
})
export class StoriesPickerPage implements OnInit {
  stories = signal<StoryListItem[]>([]);

  constructor(private http: HttpClient, private router: Router) {}

  ngOnInit() {
    this.loadStories();
  }

  loadStories() {
    // Load the list of story files from the stories directory
    this.http.get<string[]>('/stories/index.json').pipe(
      map(files => files.filter(file => file.endsWith('.html'))),
      switchMap(files => this.loadStoryTitles(files))
    ).subscribe((stories) => {
      this.stories.set(stories);
    });
  }

  formatStoryName(filename: string): string {
    return filename
      .replace('.html', '')
      .split('-')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  }

  private loadStoryTitles(files: string[]) {
    if (files.length === 0) {
      return of([] as StoryListItem[]);
    }

    const requests: Observable<StoryListItem>[] = files.map((filename) => {
      const url = `/stories/${filename}`;
      return this.http.get(url, { responseType: 'text' }).pipe(
        map((content) => ({
          filename,
          title: this.extractTitle(filename, content)
        })),
        catchError(() => of({
          filename,
          title: this.formatStoryName(filename)
        }))
      );
    });

    return forkJoin(requests).pipe(
      map((items: StoryListItem[]) => items
        .filter((item: StoryListItem) => item.title.trim().length > 0)
        .sort((a: StoryListItem, b: StoryListItem) => a.title.localeCompare(b.title))
      )
    );
  }

  private extractTitle(filename: string, content: string): string {
    try {
      const doc = new DOMParser().parseFromString(content, 'text/html');
      const titleText = doc.querySelector('head > title')?.textContent?.trim();
      if (titleText) return titleText;
      const h1Text = doc.querySelector('h1')?.textContent?.trim();
      if (h1Text) return h1Text;
    } catch {
      // no-op
    }

    return this.formatStoryName(filename);
  }

  selectStory(filename: string) {
    this.router.navigate(['/stories-display', filename]);
  }

  goBack() {
    this.router.navigate(['/quiz-picker']);
  }
}
