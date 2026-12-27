export interface InteractivePhraseSetConfig {
  id: string;
  label: string;
  description: string;
  dataFile?: string;
  enablePracticeMode?: boolean;
}

export const INTERACTIVE_PHRASE_SETS: InteractivePhraseSetConfig[] = [
  {
    id: 'set-1',
    label: 'Everyday Action Verbs',
    description: 'Type the missing Portuguese verb for each everyday sentence (case-insensitive).',
    dataFile: '/phrases/interactive-phrases-1.json',
  },
  {
    id: 'set-2',
    label: 'Connectors & Pronouns',
    description: 'Type the missing pronoun or contraction (essa, esse, pelo, pela, dele, dela). Answers are case-insensitive.',
    dataFile: '/phrases/interactive-phrases-2.json',
  },
  {
    id: 'set-3',
    label: 'Adjectives, Mais & Muito',
    description: 'Fill in the missing adjectives, quantities, and direction words (case-insensitive). Longer sentences have multiple blanks.',
    dataFile: '/phrases/interactive-phrases-3.json',
  },
  {
    id: 'set-4',
    label: 'Future Plans & Actions',
    description: 'Choose whether to practice Both, Verbs, or Pronouns for common future sentences (case-insensitive).',
    dataFile: '/phrases/interactive-phrases-4.json',
    enablePracticeMode: true,
  },
  {
    id: 'set-5',
    label: 'Garden, Kitchen & Errands',
    description: 'Practice mixed tenses (past, present, and future) across gardening, cooking lunch, shopping, and errands.',
    dataFile: '/phrases/interactive-phrases-5.json',
    enablePracticeMode: true,
  },
  {
    id: 'set-6',
    label: 'Interactive Phrases 6',
    description: 'Scaffolded set 6 — ready for content.',
  },
];
