export type EngineId =
  | 'caesar'
  | 'symbol'
  | 'number'
  | 'morse'
  | 'grid'
  | 'hidden';

export type Difficulty = 'EASY' | 'MEDIUM' | 'HARD';

export type PaperSize = 'letter' | 'a4';

export type NavSection =
  | 'dashboard'
  | 'lab'
  | 'creations'
  | 'downloads'
  | 'settings'
  | 'profile';

export type NumberCodeMode = 'standard' | 'reversed' | 'arithmetic' | 'custom';
export type GridMode = 'standard' | 'keyword' | 'shuffled';
export type HiddenPatternMode =
  | 'every_nth'
  | 'word_positions'
  | 'clue_sequence'
  | 'word_group';

export interface EngineMetadata {
  id: EngineId;
  code: string;
  name: string;
  shortDesc: string;
  ageNote: string;
}

export interface PuzzleConfig {
  engine: EngineId;
  title: string;
  message: string;
  difficulty: Difficulty;
  includeReference: boolean;
  paperSize: PaperSize;
  seed?: number;
  // Engine 01: Caesar
  caesarShift?: number; // 1..25
  // Engine 02: Symbol Substitution
  symbolSeed?: number;
  // Engine 03: Number Code
  numberMode?: NumberCodeMode;
  numberStart?: number;
  numberStep?: number;
  customNumberMap?: Record<string, number>;
  // Engine 04: Morse Code
  morseIncludeWordSlash?: boolean;
  // Engine 05: Grid Coordinates
  gridMode?: GridMode;
  gridKeyword?: string;
  // Engine 06: Hidden Message Patterns
  hiddenMode?: HiddenPatternMode;
}

export interface AnswerBlankCell {
  kind: 'letter' | 'space' | 'punct';
  value: string; // expected letter/punct or space
  prefill?: string; // starter hint on Easy
}

export interface CaesarPayload {
  kind: 'caesar';
  shift: number;
  encodedText: string;
  alphabetMap: Array<{ plain: string; cipher: string }>;
}

export interface SymbolItem {
  letter: string;
  symbolId: string;
  symbolName: string;
}

export interface SymbolToken {
  kind: 'symbol' | 'space' | 'punct';
  symbolId?: string;
  text: string; // original char or punctuation
}

export interface SymbolPayload {
  kind: 'symbol';
  reversedWords: boolean;
  tokens: SymbolToken[];
  keyEntries: SymbolItem[]; // ordered per difficulty (A-Z on Easy, shuffled on Med/Hard)
  seed: number;
}

export interface NumberToken {
  kind: 'code' | 'word_sep' | 'punct';
  display: string; // e.g. "20" or "/" or "!"
  sourceChar?: string;
}

export interface NumberPayload {
  kind: 'number';
  mode: NumberCodeMode;
  encodedSequence: string;
  tokens: NumberToken[];
  chartEntries: Array<{ letter: string; code: number }>;
  anchorHints: Array<{ letter: string; code: number }>;
  ruleSummary: string;
}

export interface MorseToken {
  kind: 'morse' | 'word_sep' | 'punct';
  pattern?: string; // e.g. ".-"
  sourceChar: string;
}

export interface MorsePayload {
  kind: 'morse';
  tokens: MorseToken[];
  encodedString: string;
  chartEntries: Array<{ char: string; pattern: string }>;
  showWordSlashes: boolean;
}

export interface GridCoordToken {
  kind: 'coord' | 'word_sep' | 'punct';
  row?: number; // 1..5
  col?: number; // 1..5
  display: string; // "(1,3)" or "1-3" or "/" or "!"
  sourceChar: string;
}

export interface GridPayload {
  kind: 'grid';
  grid: string[][]; // 5x5 cells, e.g. 'I/J'
  tokens: GridCoordToken[];
  encodedString: string;
  ijNote: string;
  mode: GridMode;
}

export interface HiddenWordPositionItem {
  word: string;
  position: number; // 1-based index
  extractedChar: string;
}

export interface HiddenClueItem {
  clueNumber: number;
  sourceWord: string;
  position: number;
  wordBreakAfter?: boolean;
  extractedChar: string;
}

export interface HiddenWordGroup {
  groupIndex: number;
  position: number; // 1-based index in each word
  words: string[];
  extractedWord: string;
}

export interface HiddenPayload {
  kind: 'hidden';
  mode: HiddenPatternMode;
  ruleSummary: string;
  // Mode 1: every_nth
  streamBlocks?: string[];
  nthInterval?: number;
  startOffset?: number; // 1-based index of first real letter
  // Mode 2: word_positions
  wordPositionItems?: HiddenWordPositionItem[];
  // Mode 3: clue_sequence
  clueItems?: HiddenClueItem[];
  // Mode 4: word_group
  wordGroups?: HiddenWordGroup[];
}

export type EnginePayload =
  | CaesarPayload
  | SymbolPayload
  | NumberPayload
  | MorsePayload
  | GridPayload
  | HiddenPayload;

export interface GeneratedPuzzle {
  id: string;
  missionCode: string;
  engine: EngineId;
  title: string;
  difficulty: Difficulty;
  originalInput: string;
  normalizedAnswer: string;
  instructions: string;
  hintText?: string;
  includeReference: boolean;
  answerBlanks: AnswerBlankCell[];
  payload: EnginePayload;
  verified: boolean;
  verificationProof: string;
  createdAt: string;
  configSnapshot: PuzzleConfig;
}

export interface SavedCreation {
  id: string;
  title: string;
  missionCode: string;
  engine: EngineId;
  difficulty: Difficulty;
  paperSize: PaperSize;
  createdAt: string;
  updatedAt: string;
  puzzle: GeneratedPuzzle;
}

export interface DownloadRecord {
  id: string;
  puzzleId: string;
  title: string;
  missionCode: string;
  engine: EngineId;
  exportType: 'worksheet' | 'answer_key';
  paperSize: PaperSize;
  downloadedAt: string;
}

export interface AppSettings {
  defaultPaperSize: PaperSize;
  defaultDifficulty: Difficulty;
  organizationName: string;
  includeMissionHeader: boolean;
}
