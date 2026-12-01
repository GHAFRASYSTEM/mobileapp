// app/(standalone)/frenchAI/constants.ts
//
// Static UI-only data for the French AI screen.

import type { Mode } from '@/hooks/useFrenchAI';

// 'ionicons' | 'mci' (MaterialCommunityIcons) — some concepts (drama masks,
// puzzle piece) only exist cleanly in MCI, so each entry declares its family.
export type IconSet = 'ionicons' | 'mci';

export const MODES: { key: Mode; label: string; icon: string; iconSet: IconSet }[] = [
  { key: 'conversation',  label: 'Chat',      icon: 'chatbubbles-outline', iconSet: 'ionicons' },
  { key: 'roleplay',      label: 'Roleplay',  icon: 'drama-masks',         iconSet: 'mci'       },
  { key: 'pronunciation', label: 'Pronounce', icon: 'volume-high-outline', iconSet: 'ionicons' },
  { key: 'correction',    label: 'Correct',   icon: 'create-outline',      iconSet: 'ionicons' },
];

// Standalone exercise screens, reached from the "more practice" row rather
// than the mode tabs above (different UX shape: forms + generate/check
// flows, not a chat thread).
export const PRACTICE_MODES: {
  route:       string;
  label:       string;
  description: string;
  icon:        string;
  iconSet?:    'ion' | 'mci';
  color?:      string;
}[] = [
  { route: '/(standalone)/frenchAI/chat',          label: 'Conversation',          description: 'Free chat or real-life roleplay scenes',        icon: 'chatbubbles-outline', color: '#4A7FB5' },
  { route: '/(standalone)/frenchAI/pronunciation', label: 'Pronounce',     description: 'Record & get scored',                icon: 'mic-outline', color: '#C27C54' },
  { route: '/(standalone)/frenchAI/writing',       label: 'Writing',       description: 'Write & get corrected, or fill in the blanks',     icon: 'pencil-outline', color: '#3B8C8C' },
  { route: '/(standalone)/frenchAI/dictation',     label: 'Dictation',     description: 'Listen & type what you hear',        icon: 'headset-outline', color: '#6276C2' },
  { route: '/(standalone)/frenchAI/reading',       label: 'Reading',       description: 'Stories with questions, vocabulary and audio', icon: 'book-outline', color: '#4F8F65' },
  { route: '/(standalone)/frenchAI/flashcards',    label: 'Flashcards',    description: 'Flip, learn and review vocabulary decks',      icon: 'cards-outline',      iconSet: 'mci', color: '#B5657F' },
    { route: '/(standalone)/frenchAI/vocabQuiz',     label: 'Vocab Quiz',    description: 'Test your vocabulary knowledge',      icon: 'school',      iconSet: 'mci', color: '#4F7FA8' },
];