import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output, ChangeDetectionStrategy } from '@angular/core';
import { Quiz } from '../../core/models/quiz.models';

@Component({
  standalone: true,
  selector: 'app-quiz-picker',
  imports: [CommonModule],
  templateUrl: './quiz-picker.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./quiz-picker.component.css'],
})
export class QuizPickerComponent {
  @Input() quizzes: Quiz[] = [];
  @Input() loading = true;
  @Input() error = false;

  @Output() selectQuiz = new EventEmitter<Quiz>();

  trackByQuizId = (_: number, q: Quiz) => q.id;
}
