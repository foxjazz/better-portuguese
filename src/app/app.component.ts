import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { PageHeaderComponent } from './features/components/page-header.component';

@Component({
  standalone: true,
  selector: 'app-root',
  imports: [RouterOutlet, PageHeaderComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <app-page-header />
    <router-outlet />
  `,
})
export class AppComponent {}
