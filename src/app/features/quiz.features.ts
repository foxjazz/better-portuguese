import { Routes } from '@angular/router';
import { QuizShellPage } from './pages/quiz-shell.page';
import { QuestionPage } from './pages/question.page';
import { ResultsPage } from './pages/results.page';
import { QuizPickerPage } from './pages/quiz-picker.page';

export const quizRoutes: Routes = [
  { path: 'pick', component: QuizPickerPage },
  {
    path: 'quiz',
    component: QuizShellPage,
    children: [
      { path: '', redirectTo: 'q/0', pathMatch: 'full' },
      { path: 'q/:index', component: QuestionPage },
      { path: 'results', component: ResultsPage },
    ],
  },
];
