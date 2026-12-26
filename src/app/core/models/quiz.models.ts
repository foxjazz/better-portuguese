export type QuestionType = 'mcq' | 'match' | 'spell';

export interface Quiz {
  id: string;
  title: string;
  questions: Question[];
}

export type Question = McqQuestion | MatchQuestion | SpellQuestion;

export interface QuestionBase {
  id: string;
  type: QuestionType;
  prompt: string;
}

export interface McqQuestion extends QuestionBase {
  type: 'mcq';
  choices: { id: string; text: string }[];
  correctChoiceId: string;
  examples?: string[];
}

export interface MatchQuestion extends QuestionBase {
  type: 'match';
  left: MatchItem[];   // words
  right: MatchItem[];  // words or images
  correctPairs: Record<string, string>; // leftId -> rightId
}

export interface MatchItem {
  id: string;
  text?: string;
  imageUrl?: string;  // for picture matching
}

export interface SpellQuestion extends QuestionBase {
  type: 'spell';
  answer: string;  // the correct spelling
  verb?: string;   // the verb being conjugated (for hint)
  example?: string; // optional example sentence
  examples?: Record<string, Record<string, string>>; // optional examples by pronoun/tense
  imageUrl?: string; // optional picture for noun spelling
}