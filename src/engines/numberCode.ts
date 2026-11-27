import {
  GeneratedPuzzle,
  NumberCodeMode,
  NumberPayload,
  NumberToken,
  PuzzleConfig,
} from '../types/puzzle';
import {
  ALPHABET,
  assertValidSecretMessage,
  buildAnswerBlanks,
  generateMissionCode,
  hashString,
  pickStarterHintIndices,
} from './utils';

export function buildNumberMap(config: PuzzleConfig): {
  mode: NumberCodeMode;
  letterToNum: Map<string, number>;
  chartEntries: Array<{ letter: string; code: number }>;
  ruleSummary: string;
} {
  const mode: NumberCodeMode =
    config.numberMode ??
    (config.difficulty === 'EASY'
      ? 'standard'
      : config.difficulty === 'MEDIUM'
      ? 'reversed'
      : 'arithmetic');

  const letterToNum = new Map<string, number>();

  if (mode === 'standard') {
    ALPHABET.forEach((l, i) => letterToNum.set(l, i + 1));
    return {
      mode,
      letterToNum,
      chartEntries: ALPHABET.map((l, i) => ({ letter: l, code: i + 1 })),
      ruleSummary: 'Standard Code: A = 1, B = 2, C = 3 ... Z = 26',
    };
  }

  if (mode === 'reversed') {
    ALPHABET.forEach((l, i) => letterToNum.set(l, 26 - i));
    return {
      mode,
      letterToNum,
      chartEntries: ALPHABET.map((l, i) => ({ letter: l, code: 26 - i })),
      ruleSummary: 'Reversed Code: A = 26, B = 25, C = 24 ... Z = 1',
    };
  }

  if (mode === 'arithmetic') {
    const start = Math.max(1, Math.min(50, Math.round(config.numberStart ?? 10)));
    const step = Math.max(1, Math.min(10, Math.round(config.numberStep ?? 2)));
    ALPHABET.forEach((l, i) => letterToNum.set(l, start + i * step));
    return {
      mode,
      letterToNum,
      chartEntries: ALPHABET.map((l, i) => ({
        letter: l,
        code: start + i * step,
      })),
      ruleSummary: `Pattern Code: A = ${start}, then add +${step} for each next letter (B = ${
        start + step
      }, C = ${start + step * 2} ...)`,
    };
  }

  // Custom mapping mode
  const custom = config.customNumberMap ?? {};
  const used = new Set<number>();
  const chartEntries: Array<{ letter: string; code: number }> = [];

  for (let i = 0; i < ALPHABET.length; i++) {
    const l = ALPHABET[i];
    const val = custom[l] ?? (i + 1) * 3;
    if (!Number.isInteger(val) || val < 0 || val > 999) {
      throw new Error(`Invalid custom code number for letter ${l}: ${val}`);
    }
    if (used.has(val)) {
      throw new Error(
        `Custom Number Code conflict: multiple letters are assigned number ${val}. Every letter must have a unique number.`
      );
    }
    used.add(val);
    letterToNum.set(l, val);
    chartEntries.push({ letter: l, code: val });
  }

  return {
    mode: 'custom',
    letterToNum,
    chartEntries,
    ruleSummary: 'Custom Agent Number Key (see Reference Chart)',
  };
}

export function decodeNumberTokens(
  tokens: NumberToken[],
  chartEntries: Array<{ letter: string; code: number }>
): string {
  const numToLetter = new Map<string, string>();
  for (const entry of chartEntries) {
    numToLetter.set(String(entry.code), entry.letter);
  }

  return tokens
    .map((tok) => {
      if (tok.kind === 'word_sep') return ' ';
      if (tok.kind === 'punct') return tok.display;
      const letter = numToLetter.get(tok.display);
      if (!letter) {
        throw new Error(`Unknown number token: ${tok.display}`);
      }
      return letter;
    })
    .join('');
}

export function generateNumberPuzzle(config: PuzzleConfig): GeneratedPuzzle {
  const normalized = assertValidSecretMessage(config.message);
  const { mode, letterToNum, chartEntries, ruleSummary } = buildNumberMap(config);
  const seed = config.seed ?? hashString(`number:${normalized}:${mode}:${config.difficulty}`);

  const tokens: NumberToken[] = [];
  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    if (ch === ' ') {
      tokens.push({ kind: 'word_sep', display: '/' });
    } else if (/[A-Z]/.test(ch)) {
      const code = letterToNum.get(ch)!;
      tokens.push({ kind: 'code', display: String(code), sourceChar: ch });
    } else {
      tokens.push({ kind: 'punct', display: ch });
    }
  }

  // Format clean readable sequence: 20-8-5 / 3-15-4-5!
  const parts: string[] = [];
  let currentWordCodes: string[] = [];
  const flushWord = () => {
    if (currentWordCodes.length > 0) {
      parts.push(currentWordCodes.join('-'));
      currentWordCodes = [];
    }
  };

  for (const tok of tokens) {
    if (tok.kind === 'code') {
      currentWordCodes.push(tok.display);
    } else if (tok.kind === 'word_sep') {
      flushWord();
      parts.push('/');
    } else {
      flushWord();
      if (parts.length > 0 && parts[parts.length - 1] !== '/') {
        parts[parts.length - 1] += tok.display;
      } else {
        parts.push(tok.display);
      }
    }
  }
  flushWord();

  const encodedSequence = parts.join(' ');
  const decodedCheck = decodeNumberTokens(tokens, chartEntries);
  const verified = decodedCheck === normalized;
  if (!verified) {
    throw new Error('Number code self-verification failed.');
  }

  const anchorHints = [
    chartEntries[0], // A
    chartEntries[4], // E
    chartEntries[12], // M
    chartEntries[25], // Z
  ];

  let instructions = '';
  let hintText: string | undefined;
  let prefillIndices = new Set<number>();

  if (config.difficulty === 'EASY') {
    instructions = `Convert each number back into a letter (${ruleSummary}). Numbers inside a word are joined by dashes (-), and "/" separates words.`;
    prefillIndices = pickStarterHintIndices(normalized, 2, seed);
  } else if (config.difficulty === 'MEDIUM') {
    instructions = `Decode the number sequence (${ruleSummary}). Dashes (-) separate letters; "/" marks spaces between words.`;
    hintText = `Anchor Clues: ${anchorHints.map((a) => `${a.letter}=${a.code}`).join('  |  ')}`;
  } else {
    instructions = `Crack the pattern and decode every number back to its letter. ${
      mode === 'custom'
        ? 'Use the custom decoder chart.'
        : 'Use the anchor clues to deduce the full alphabet numbering rule.'
    } "/" marks spaces between words.`;
    hintText = `Anchors: ${anchorHints.map((a) => `${a.letter}=${a.code}`).join('  |  ')}`;
  }

  const payload: NumberPayload = {
    kind: 'number',
    mode,
    encodedSequence,
    tokens,
    chartEntries,
    anchorHints,
    ruleSummary,
  };

  return {
    id: `puz_${seed.toString(36)}_${Date.now().toString(36)}`,
    missionCode: generateMissionCode('number', seed),
    engine: 'number',
    title: config.title.trim() || 'Operation Numeric Vault',
    difficulty: config.difficulty,
    originalInput: config.message,
    normalizedAnswer: normalized,
    instructions,
    hintText,
    includeReference: config.includeReference,
    answerBlanks: buildAnswerBlanks(normalized, prefillIndices),
    payload,
    verified,
    verificationProof: `Encoded ${tokens.filter((t) => t.kind === 'code').length} letters (${mode}); inverse number lookup matches original.`,
    createdAt: new Date().toISOString(),
    configSnapshot: { ...config, numberMode: mode },
  };
}
