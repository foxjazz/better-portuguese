export interface InteractivePhraseSetConfig {
  id: string;
  label: string;
  description: string;
  dataFile?: string;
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
    label: 'Interactive Phrases 4',
    description: 'Scaffolded set 4 — ready for content.',
  },
  {
    id: 'set-5',
    label: 'Interactive Phrases 5',
    description: 'Scaffolded set 5 — ready for content.',
  },
  {
    id: 'set-6',
    label: 'Interactive Phrases 6',
    description: 'Scaffolded set 6 — ready for content.',
  },
];
