import { Routes } from '@angular/router';
import { quizRoutes } from './features/quiz.routes';

export const routes: Routes = [
  { path: '', redirectTo: 'pick', pathMatch: 'full' },
  ...quizRoutes,
  { path: '**', redirectTo: 'pick' },
];
