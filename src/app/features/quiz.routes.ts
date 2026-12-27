import { Routes } from '@angular/router';
import { QuizShellPage } from './pages/quiz-shell.page';
import { QuestionPage } from './pages/question.page';
import { ResultsPage } from './pages/results.page';
import { QuizPickerPage } from './pages/quiz-picker.page';
import { MatchVerbPickerPage } from './pages/match-verb-picker.page';
import { MatchAdjectivePickerComponent } from './pages/match-adjective-picker.page';
import { MatchNounsPickerPage } from './pages/match-nouns-picker.page';
import { MixVerbPickerPage } from './pages/mix-verb-picker.page';
import { VerbSetsPickerPage } from './pages/verb-sets-picker.page';
import { SpellSetsPickerPage } from './pages/spell-sets-picker.page';
import { SpellItPage } from './pages/spell-it.page';
import { SpellNounsComponent } from './components/spell-nouns.component';
import { SpellAdjectivesComponent } from './components/spell-adjectives.component';
import { SpellIrregularVerbsComponent } from './components/spell-irregular-verbs.component';
import { SpellPositionalWordsComponent } from './components/spell-positional-words.component';
import { SpellVerbEndingsPage } from './pages/spell-verb-endings.page';
import { ArVerbMeaningsPickerPage } from './pages/ar-verb-meanings-picker.page';
import { IrVerbMeaningsPickerPage } from './pages/ir-verb-meanings-picker.page';
import { ErVerbMeaningsPickerPage } from './pages/er-verb-meanings-picker.page';
import { PositionalMcqPickerPage } from './pages/positional-mcq-picker.page';
import { PositionalMatchPickerPage } from './pages/positional-match-picker.page';
import { NounsMcqPickerPage } from './pages/nouns-mcq-picker.page';
import { AdjectivesMcqPickerPage } from './pages/adjectives-mcq-picker.page';
import { AdverbsMcqPickerPage } from './pages/adverbs-mcq-picker.page';
import { FlashCardsPage } from './pages/flash-cards.page';
import { FlashCardsReflexivePage } from './pages/flash-cards-reflexive.page';
import { InteractivePhrasesPage } from './pages/interactive-phrases.page';
import { AudioHelpPage } from './pages/audio-help.page';
import { StoriesPickerPage } from './pages/stories-picker.page';
import { StoriesDisplayPage } from './pages/stories-display.page';
import { CorrectSentenceComponent } from './components/correct-sentence.component';

export const quizRoutes: Routes = [
  { path: 'pick', component: QuizPickerPage },
  { path: 'match-verbs', component: MatchVerbPickerPage },
  { path: 'match-adjectives', component: MatchAdjectivePickerComponent },
  { path: 'match-nouns', component: MatchNounsPickerPage },
  { path: 'match-positional', component: PositionalMatchPickerPage },
  { path: 'spell-nouns', component: SpellNounsComponent },
  { path: 'spell-adjectives', component: SpellAdjectivesComponent },
  { path: 'spell-positional-words', component: SpellPositionalWordsComponent },
  { path: 'mix-verbs', component: MixVerbPickerPage },
  { path: 'verb-sets', component: VerbSetsPickerPage },
  { path: 'ar-verb-meanings', component: ArVerbMeaningsPickerPage },
  { path: 'er-verb-meanings', component: ErVerbMeaningsPickerPage },
  { path: 'ir-verb-meanings', component: IrVerbMeaningsPickerPage },
  { path: 'positional-mcq', component: PositionalMcqPickerPage },
  { path: 'nouns-mcq', component: NounsMcqPickerPage },
  { path: 'adjectives-mcq', component: AdjectivesMcqPickerPage },
  { path: 'adverbs-mcq', component: AdverbsMcqPickerPage },
  { path: 'flash-cards', component: FlashCardsPage },
  { path: 'flash-cards-reflexive', component: FlashCardsReflexivePage },
  { path: 'interactive-phrases', redirectTo: 'interactive-phrases/set-1', pathMatch: 'full' },
  { path: 'interactive-phrases/:id', component: InteractivePhrasesPage },
  { path: 'audio-help', component: AudioHelpPage },
  { path: 'stories-picker', component: StoriesPickerPage },
  { path: 'stories-display/:filename', component: StoriesDisplayPage },
  { path: 'spell-sets', component: SpellSetsPickerPage },
  { path: 'spell-irregular-verbs', component: SpellIrregularVerbsComponent },
  { path: 'spell-it', component: SpellItPage },
  { path: 'spell-verb-endings', component: SpellVerbEndingsPage },
  { path: 'correct-sentence', component: CorrectSentenceComponent },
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
