import { Injectable } from '@angular/core';
import { Quiz, Question } from '../models/quiz.models';

export type Answer =
  | { type: 'mcq'; choiceId: string; isCorrect?: boolean; userChoice?: string; correctChoice?: string; examples?: string[]; errorCount?: number }
  | { type: 'match'; pairs: Record<string, string>; errorCount?: number }
  | { type: 'spell'; answer: string; correctAnswer?: string; isCorrect?: boolean; wasIncorrect?: boolean; errorCount?: number };

@Injectable({ providedIn: 'root' })
export class QuizService {
  private quiz: Quiz | null = null;
  private answers = new Map<string, Answer>(); // questionId -> answer

  loadQuiz(q: Quiz) {
    this.quiz = q;
    this.answers.clear();
  }
  hasQuiz(): boolean {
    return this.quiz !== null;
  }

  getQuiz(): Quiz {
    if (!this.quiz) throw new Error('Quiz not loaded');
    return this.quiz;
  }

  getQuestion(index: number): Question {
    return this.getQuiz().questions[index];
  }

  questionCount(): number {
    return this.getQuiz().questions.length;
  }

  setAnswer(questionId: string, answer: Answer) {
    this.answers.set(questionId, answer);
  }

  getAnswer(questionId: string): Answer | undefined {
    return this.answers.get(questionId);
  }

  computeScore(): { correct: number; total: number } {
    const quiz = this.getQuiz();
    let correct = 0;

    for (const q of quiz.questions) {
      const a = this.answers.get(q.id);
      if (!a) continue;

      if (q.type === 'mcq' && a.type === 'mcq') {
        if (a.choiceId === q.correctChoiceId) correct++;
      }

      if (q.type === 'match' && a.type === 'match') {
        const pairs = a.pairs;
        const ok =
          Object.keys(q.correctPairs).length === Object.keys(pairs).length &&
          Object.entries(q.correctPairs).every(([l, r]) => pairs[l] === r);
        if (ok) correct++;
      }

      if (q.type === 'spell' && a.type === 'spell') {
        const normalized = this.normalizeSpellAnswer(a.answer);
        const correctNormalized = this.normalizeSpellAnswer(q.answer);
        const isCorrect = normalized === correctNormalized;
        const gotRightFirstTry = isCorrect && (a.errorCount === 0 || a.errorCount === undefined);
        console.log(`[computeScore] Q: ${q.id}, User: "${a.answer}", Expected: "${q.answer}", Match: ${isCorrect}, ErrorCount: ${a.errorCount}, Counts as correct: ${gotRightFirstTry}`);
        if (gotRightFirstTry) correct++;
      }
    }

    console.log(`[computeScore] Final: ${correct}/${quiz.questions.length}`);
    return { correct, total: quiz.questions.length };
  }

  computeErrors(): number {
    let totalErrors = 0;
    
    for (const answer of this.answers.values()) {
      if (answer.errorCount) {
        totalErrors += answer.errorCount;
      }
    }
    
    return totalErrors;
  }

  clearAnswers(): void {
    this.answers.clear();
  }

  getIncorrectSpellAnswers(): Array<{ prompt: string; userAnswer: string; correctAnswer: string }> {
    const quiz = this.getQuiz();
    const incorrect: Array<{ prompt: string; userAnswer: string; correctAnswer: string }> = [];

    for (const q of quiz.questions) {
      if (q.type !== 'spell') continue;
      
      const a = this.answers.get(q.id);
      if (!a || a.type !== 'spell') continue;
      
      if (a.wasIncorrect === true) {
        incorrect.push({
          prompt: q.prompt,
          userAnswer: a.answer,
          correctAnswer: a.correctAnswer || q.answer
        });
      }
    }

    return incorrect;
  }

  getIncorrectMcqAnswers(): Array<{ prompt: string; userChoice: string; correctChoice: string }> {
    const quiz = this.getQuiz();
    const incorrect: Array<{ prompt: string; userChoice: string; correctChoice: string }> = [];

    for (const q of quiz.questions) {
      if (q.type !== 'mcq') continue;
      
      const a = this.answers.get(q.id);
      if (!a || a.type !== 'mcq') continue;
      
      if (a.isCorrect === false && a.userChoice && a.correctChoice) {
        incorrect.push({
          prompt: q.prompt,
          userChoice: a.userChoice,
          correctChoice: a.correctChoice
        });
      }
    }

    return incorrect;
  }

  getIncorrectAnswers(): Array<{ prompt: string; userAnswer: string; correctAnswer: string; examples?: string[]; exampleLookup?: string | null }> {
    const quiz = this.getQuiz();
    const incorrect: Array<{ prompt: string; userAnswer: string; correctAnswer: string; examples?: string[]; exampleLookup?: string | null }> = [];

    // Add incorrect MCQ answers
    for (const q of quiz.questions) {
      if (q.type !== 'mcq') continue;
      
      const a = this.answers.get(q.id);
      if (!a || a.type !== 'mcq') continue;
      
      if (a.isCorrect === false && a.userChoice && a.correctChoice) {
        incorrect.push({
          prompt: q.prompt,
          userAnswer: a.userChoice,
          correctAnswer: a.correctChoice,
          examples: a.examples,
          exampleLookup: a.examples?.[0] ?? ''
        });
      }
    }

    // Add incorrect match answers (pair-level)
    for (const q of quiz.questions) {
      if (q.type !== 'match') continue;

      const a = this.answers.get(q.id);
      if (!a || a.type !== 'match') continue;

      const leftLookup = new Map(q.left.map((item) => [item.id, item.text ?? item.id]));
      const rightLookup = new Map(q.right.map((item) => [item.id, item.text ?? item.id]));

      for (const [leftId, correctRightId] of Object.entries(q.correctPairs)) {
        const userRightId = a.pairs[leftId];
        if (!userRightId || userRightId === correctRightId) continue;

        const leftText = leftLookup.get(leftId) ?? leftId;
        const userRightText = rightLookup.get(userRightId) ?? userRightId;
        const correctRightText = rightLookup.get(correctRightId) ?? correctRightId;

        incorrect.push({
          prompt: `${q.prompt} — ${leftText}`,
          userAnswer: userRightText,
          correctAnswer: correctRightText,
          exampleLookup: ''
        });
      }
    }

    // Add incorrect spell answers
    for (const q of quiz.questions) {
      if (q.type !== 'spell') continue;
      
      const a = this.answers.get(q.id);
      if (!a || a.type !== 'spell') continue;
      
      // Only show as incorrect if the final answer is wrong
      const normalized = this.normalizeSpellAnswer(a.answer);
      const correctNormalized = this.normalizeSpellAnswer(q.answer);
      const isCorrect = normalized === correctNormalized;
      
      if (!isCorrect) {
        incorrect.push({
          prompt: q.prompt,
          userAnswer: a.answer,
          correctAnswer: a.correctAnswer || q.answer,
          exampleLookup: ''
        });
      }
    }

    return incorrect;
  }

  private normalizeSpellAnswer(input: string): string {
    const trimmed = input.trim().toLowerCase();
    const pronouns = [
      'eu',
      'tu',
      'ele',
      'ela',
      'você',
      'voce',
      'nós',
      'nos',
      'a gente',
      'vocês',
      'voces',
      'eles',
      'elas'
    ];
    const pattern = new RegExp(`^(${pronouns.join('|')})[\s,]+`, 'i');
    const withoutPronoun = trimmed.replace(pattern, '').trim();
    const firstToken = withoutPronoun.split(/\s+/)[0] || '';
    return firstToken.replace(/[.,;:!?]+$/g, '').trim();
  }
}
