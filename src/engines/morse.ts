import {
  GeneratedPuzzle,
  MorsePayload,
  MorseToken,
  PuzzleConfig,
} from '../types/puzzle';
import {
  assertValidSecretMessage,
  buildAnswerBlanks,
  generateMissionCode,
  hashString,
  pickStarterHintIndices,
} from './utils';

export const MORSE_TABLE: Record<string, string> = {
  A: '.-',
  B: '-...',
  C: '-.-.',
  D: '-..',
  E: '.',
  F: '..-.',
  G: '--.',
  H: '....',
  I: '..',
  J: '.---',
  K: '-.-',
  L: '.-..',
  M: '--',
  N: '-.',
  O: '---',
  P: '.--.',
  Q: '--.-',
  R: '.-.',
  S: '...',
  T: '-',
  U: '..-',
  V: '...-',
  W: '.--',
  X: '-..-',
  Y: '-.--',
  Z: '--..',
  '0': '-----',
  '1': '.----',
  '2': '..---',
  '3': '...--',
  '4': '....-',
  '5': '.....',
  '6': '-....',
  '7': '--...',
  '8': '---..',
  '9': '----.',
};

export const REVERSE_MORSE_TABLE: Record<string, string> = Object.fromEntries(
  Object.entries(MORSE_TABLE).map(([char, pattern]) => [pattern, char])
);

export function decodeMorseTokens(tokens: MorseToken[]): string {
  return tokens
    .map((tok) => {
      if (tok.kind === 'word_sep') return ' ';
      if (tok.kind === 'punct') return tok.sourceChar;
      const decoded = tok.pattern ? REVERSE_MORSE_TABLE[tok.pattern] : undefined;
      if (!decoded) {
        throw new Error(`Invalid Morse pattern: ${tok.pattern}`);
      }
      return decoded;
    })
    .join('');
}

export function generateMorsePuzzle(config: PuzzleConfig): GeneratedPuzzle {
  const normalized = assertValidSecretMessage(config.message, { allowDigits: true });
  const seed = config.seed ?? hashString(`morse:${normalized}:${config.difficulty}`);
  const showWordSlashes = config.morseIncludeWordSlash ?? config.difficulty !== 'HARD';

  const tokens: MorseToken[] = [];
  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    if (ch === ' ') {
      tokens.push({ kind: 'word_sep', sourceChar: ' ' });
    } else if (MORSE_TABLE[ch]) {
      tokens.push({
        kind: 'morse',
        pattern: MORSE_TABLE[ch],
        sourceChar: ch,
      });
    } else {
      tokens.push({ kind: 'punct', sourceChar: ch });
    }
  }

  const encodedString = tokens
    .map((tok) => {
      if (tok.kind === 'word_sep') return showWordSlashes ? '/' : '   ';
      if (tok.kind === 'punct') return tok.sourceChar;
      return tok.pattern!;
    })
    .join(' ');

  const decodedCheck = decodeMorseTokens(tokens);
  const verified = decodedCheck === normalized;
  if (!verified) {
    throw new Error('Morse code self-verification failed.');
  }

  const chartEntries = Object.entries(MORSE_TABLE)
    .filter(([char]) => /[A-Z]/.test(char) || normalized.includes(char))
    .map(([char, pattern]) => ({ char, pattern }));

  let instructions = '';
  let hintText: string | undefined;
  let prefillIndices = new Set<number>();

  if (config.difficulty === 'EASY') {
    instructions =
      'Translate each group of dots (•) and dashes (▬) into a letter using the Morse Code Chart. Slashes ( / ) separate words.';
    prefillIndices = pickStarterHintIndices(normalized, 2, seed);
    hintText = 'Tip: E is a single dot (•) and T is a single dash (▬).';
  } else if (config.difficulty === 'MEDIUM') {
    instructions =
      'Decode the radio transmission signal from dots and dashes. Each letter box is separated by space; "/" marks a new word.';
    hintText = 'Tip: Count the total signals in each group first (1 to 4 signals).';
  } else {
    instructions = showWordSlashes
      ? 'High-Priority Intercept: Decode the International Morse Code signal below. "/" indicates spaces between words.'
      : 'High-Priority Intercept: Decode the International Morse Code signal below. Extra-wide gaps separate words.';
  }

  const payload: MorsePayload = {
    kind: 'morse',
    tokens,
    encodedString,
    chartEntries,
    showWordSlashes,
  };

  return {
    id: `puz_${seed.toString(36)}_${Date.now().toString(36)}`,
    missionCode: generateMissionCode('morse', seed),
    engine: 'morse',
    title: config.title.trim() || 'Operation Radio Signal',
    difficulty: config.difficulty,
    originalInput: config.message,
    normalizedAnswer: normalized,
    instructions,
    hintText,
    includeReference: config.includeReference,
    answerBlanks: buildAnswerBlanks(normalized, prefillIndices),
    payload,
    verified,
    verificationProof: `Decoded ${tokens.filter((t) => t.kind === 'morse').length} International Morse signals → exact match.`,
    createdAt: new Date().toISOString(),
    configSnapshot: { ...config, morseIncludeWordSlash: showWordSlashes },
  };
}
