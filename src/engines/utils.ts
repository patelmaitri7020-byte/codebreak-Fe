import { AnswerBlankCell, EngineId, EngineMetadata } from '../types/puzzle';

export const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export const ENGINE_CATALOG: EngineMetadata[] = [
  {
    id: 'caesar',
    code: 'ENGINE 01',
    name: 'Caesar Cipher',
    shortDesc: 'Shift alphabet letters forward by 1–25 places with verified decoder strips.',
    ageNote: 'Classic shift decoding',
  },
  {
    id: 'symbol',
    code: 'ENGINE 02',
    name: 'Symbol Substitution',
    shortDesc: 'Encrypt messages with 26 unique geometric vector symbols and printable key charts.',
    ageNote: 'Visual pattern matching',
  },
  {
    id: 'number',
    code: 'ENGINE 03',
    name: 'Number Code',
    shortDesc: 'Convert letters into standard, reversed, arithmetic, or custom number sequences.',
    ageNote: 'Numerical mapping',
  },
  {
    id: 'morse',
    code: 'ENGINE 04',
    name: 'Morse Code',
    shortDesc: 'Translate messages into crisp printable dots and dashes with clear word spacing.',
    ageNote: 'Signal transmission',
  },
  {
    id: 'grid',
    code: 'ENGINE 05',
    name: 'Grid Coordinates',
    shortDesc: 'Encode words using a 5×5 Polybius cipher grid with clear I/J convention rules.',
    ageNote: 'Row & column coordinates',
  },
  {
    id: 'hidden',
    code: 'ENGINE 06',
    name: 'Hidden Message Patterns',
    shortDesc: 'Hide secret phrases inside decoy streams, word positions, clues, and word groups.',
    ageNote: 'Logic & extraction',
  },
];

export function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function createSeededRng(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffleWithRng<T>(items: readonly T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Normalizes a secret message into clean uppercase ASCII text while preserving
 * single word spaces and standard printable punctuation.
 */
export function normalizeMessage(raw: string, allowDigits = false): string {
  const stripped = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const allowedPattern = allowDigits
    ? /[^A-Z0-9 .,'!?:;-]/g
    : /[^A-Z .,'!?:;-]/g;

  return stripped.replace(allowedPattern, '').replace(/\s+/g, ' ').trim();
}

export function assertValidSecretMessage(
  raw: string,
  options: { allowDigits?: boolean; maxLength?: number } = {}
): string {
  const normalized = normalizeMessage(raw, options.allowDigits ?? false);
  const letterCount = (normalized.match(/[A-Z]/g) || []).length;
  if (!normalized || letterCount === 0) {
    throw new Error(
      'Please enter a secret message containing at least one English letter (A–Z).'
    );
  }
  const maxLen = options.maxLength ?? 220;
  if (normalized.length > maxLen) {
    throw new Error(
      `Secret message is ${normalized.length} characters. Please keep messages under ${maxLen} characters for clean worksheet printing.`
    );
  }
  return normalized;
}

export function generateMissionCode(engine: EngineId, seed: number): string {
  const prefixMap: Record<EngineId, string> = {
    caesar: 'CB-01',
    symbol: 'CB-02',
    number: 'CB-03',
    morse: 'CB-04',
    grid: 'CB-05',
    hidden: 'CB-06',
  };
  const num = ((seed >>> 0) % 900) + 100;
  return `${prefixMap[engine]}-${num}`;
}

export function buildAnswerBlanks(
  normalized: string,
  prefillIndices: Set<number> = new Set()
): AnswerBlankCell[] {
  const cells: AnswerBlankCell[] = [];
  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    if (ch === ' ') {
      cells.push({ kind: 'space', value: ' ' });
    } else if (/[A-Z0-9]/.test(ch)) {
      cells.push({
        kind: 'letter',
        value: ch,
        prefill: prefillIndices.has(i) ? ch : undefined,
      });
    } else {
      cells.push({ kind: 'punct', value: ch });
    }
  }
  return cells;
}

export function pickStarterHintIndices(
  normalized: string,
  count: number,
  seed: number
): Set<number> {
  if (count <= 0) return new Set();
  const letterIndices: number[] = [];
  for (let i = 0; i < normalized.length; i++) {
    if (/[A-Z]/.test(normalized[i])) {
      letterIndices.push(i);
    }
  }
  if (letterIndices.length <= 2) return new Set();
  const rng = createSeededRng(seed);
  const shuffled = shuffleWithRng(letterIndices, rng);
  return new Set(shuffled.slice(0, Math.min(count, Math.max(1, Math.floor(letterIndices.length / 4)))));
}
