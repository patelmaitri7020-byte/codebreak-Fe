import {
  GeneratedPuzzle,
  PuzzleConfig,
  SymbolItem,
  SymbolPayload,
  SymbolToken,
} from '../types/puzzle';
import { SYMBOL_GLYPHS } from './symbols';
import {
  ALPHABET,
  assertValidSecretMessage,
  buildAnswerBlanks,
  createSeededRng,
  generateMissionCode,
  hashString,
  pickStarterHintIndices,
  shuffleWithRng,
} from './utils';

export function buildSymbolBijection(seed: number): Map<string, SymbolItem> {
  const rng = createSeededRng(seed);
  const shuffledGlyphs = shuffleWithRng(SYMBOL_GLYPHS, rng);
  const map = new Map<string, SymbolItem>();
  ALPHABET.forEach((letter, idx) => {
    const glyph = shuffledGlyphs[idx];
    map.set(letter, {
      letter,
      symbolId: glyph.id,
      symbolName: glyph.name,
    });
  });
  return map;
}

export function decodeSymbolTokens(
  tokens: SymbolToken[],
  keyEntries: SymbolItem[],
  reversedWords: boolean
): string {
  const symbolToLetter = new Map<string, string>();
  for (const entry of keyEntries) {
    if (symbolToLetter.has(entry.symbolId)) {
      throw new Error(`Duplicate symbol detected in key: ${entry.symbolId}`);
    }
    symbolToLetter.set(entry.symbolId, entry.letter);
  }

  const rawDecoded = tokens
    .map((tok) => {
      if (tok.kind === 'symbol') {
        const letter = tok.symbolId ? symbolToLetter.get(tok.symbolId) : undefined;
        if (!letter) {
          throw new Error(`Unmapped symbol token: ${tok.symbolId}`);
        }
        return letter;
      }
      return tok.text;
    })
    .join('');

  if (!reversedWords) return rawDecoded;

  // Reverse each alpha word back while preserving punctuation positions attached to words
  return rawDecoded
    .split(' ')
    .map((word) => {
      const lettersOnly = word.replace(/[^A-Z]/g, '');
      if (!lettersOnly) return word;
      const rev = lettersOnly.split('').reverse().join('');
      let li = 0;
      return word
        .split('')
        .map((ch) => (/[A-Z]/.test(ch) ? rev[li++] : ch))
        .join('');
    })
    .join(' ');
}

export function generateSymbolPuzzle(config: PuzzleConfig): GeneratedPuzzle {
  const normalized = assertValidSecretMessage(config.message);
  const seed =
    config.symbolSeed ??
    config.seed ??
    hashString(`symbol:${normalized}:${config.difficulty}`);

  const bijection = buildSymbolBijection(seed);

  // Verify strict 1-to-1 bijection across all 26 letters
  const uniqueSymbolIds = new Set(
    Array.from(bijection.values()).map((item) => item.symbolId)
  );
  if (uniqueSymbolIds.size !== 26) {
    throw new Error('Symbol substitution bijection invariant violated.');
  }

  const reversedWords = config.difficulty === 'HARD';

  // Transform text for encoding if Hard reverses each word's letters
  const textToEncode = reversedWords
    ? normalized
        .split(' ')
        .map((word) => {
          const letters = word.replace(/[^A-Z]/g, '').split('').reverse();
          let li = 0;
          return word
            .split('')
            .map((ch) => (/[A-Z]/.test(ch) ? letters[li++] : ch))
            .join('');
        })
        .join(' ')
    : normalized;

  const tokens: SymbolToken[] = textToEncode.split('').map((ch) => {
    if (ch === ' ') {
      return { kind: 'space', text: ' ' };
    }
    if (/[A-Z]/.test(ch)) {
      const item = bijection.get(ch)!;
      return {
        kind: 'symbol',
        symbolId: item.symbolId,
        text: item.letter,
      };
    }
    return { kind: 'punct', text: ch };
  });

  const orderedEntries = ALPHABET.map((letter) => bijection.get(letter)!);
  const keyEntries =
    config.difficulty === 'EASY'
      ? orderedEntries
      : shuffleWithRng(orderedEntries, createSeededRng(seed ^ 0x9e3779b9));

  const decodedCheck = decodeSymbolTokens(tokens, keyEntries, reversedWords);
  const verified = decodedCheck === normalized;
  if (!verified) {
    throw new Error('Symbol substitution self-verification failed.');
  }

  let instructions = '';
  let hintText: string | undefined;
  let prefillIndices = new Set<number>();

  if (config.difficulty === 'EASY') {
    instructions =
      'Match each secret symbol below using the A–Z Symbol Key and write the matching letter on the line.';
    prefillIndices = pickStarterHintIndices(normalized, 2, seed);
    hintText = 'Two starter letters are already filled in to help launch your investigation.';
  } else if (config.difficulty === 'MEDIUM') {
    instructions =
      'Scan the scrambled Symbol Key to translate every icon back into its matching letter.';
  } else {
    instructions =
      'Double-Layer Cipher: First translate every symbol using the Symbol Key, then REVERSE the letters inside each word to reveal the true message.';
    hintText = 'Remember Step 2: Read each decoded word backwards!';
  }

  const payload: SymbolPayload = {
    kind: 'symbol',
    reversedWords,
    tokens,
    keyEntries,
    seed,
  };

  return {
    id: `puz_${seed.toString(36)}_${Date.now().toString(36)}`,
    missionCode: generateMissionCode('symbol', seed),
    engine: 'symbol',
    title: config.title.trim() || 'Operation Phantom Glyph',
    difficulty: config.difficulty,
    originalInput: config.message,
    normalizedAnswer: normalized,
    instructions,
    hintText,
    includeReference: config.includeReference,
    answerBlanks: buildAnswerBlanks(normalized, prefillIndices),
    payload,
    verified,
    verificationProof: `Bijective 26-symbol map verified (${uniqueSymbolIds.size}/26 unique symbols); round-trip decode matches.`,
    createdAt: new Date().toISOString(),
    configSnapshot: { ...config, symbolSeed: seed },
  };
}
