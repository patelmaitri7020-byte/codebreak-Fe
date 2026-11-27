import { CaesarPayload, GeneratedPuzzle, PuzzleConfig } from '../types/puzzle';
import {
  ALPHABET,
  assertValidSecretMessage,
  buildAnswerBlanks,
  generateMissionCode,
  hashString,
  pickStarterHintIndices,
} from './utils';

export function encodeCaesar(text: string, shift: number): string {
  const s = ((shift % 26) + 26) % 26;
  return text
    .split('')
    .map((ch) => {
      const code = ch.charCodeAt(0);
      if (code >= 65 && code <= 90) {
        return String.fromCharCode(((code - 65 + s) % 26) + 65);
      }
      return ch;
    })
    .join('');
}

export function decodeCaesar(encoded: string, shift: number): string {
  return encodeCaesar(encoded, 26 - (((shift % 26) + 26) % 26));
}

export function generateCaesarPuzzle(config: PuzzleConfig): GeneratedPuzzle {
  const normalized = assertValidSecretMessage(config.message);
  const rawShift = config.caesarShift ?? 3;
  const shift = Math.max(1, Math.min(25, Math.round(rawShift)));
  const seed = config.seed ?? hashString(`caesar:${normalized}:${shift}:${config.difficulty}`);

  const encodedText = encodeCaesar(normalized, shift);
  const decodedCheck = decodeCaesar(encodedText, shift);
  const verified = decodedCheck === normalized;

  if (!verified) {
    throw new Error('Caesar cipher self-verification failed.');
  }

  const alphabetMap = ALPHABET.map((plain) => ({
    plain,
    cipher: encodeCaesar(plain, shift),
  }));

  let instructions = '';
  let hintText: string | undefined;
  let prefillIndices = new Set<number>();

  if (config.difficulty === 'EASY') {
    instructions = `Shift each encrypted letter BACKWARD by ${shift} ${
      shift === 1 ? 'place' : 'places'
    } in the alphabet (for example, ${encodeCaesar('A', shift)} becomes A). Keep spaces and punctuation the same.`;
    prefillIndices = pickStarterHintIndices(normalized, 2, seed);
    hintText = `Starter Tip: ${encodeCaesar('A', shift)} → A, ${encodeCaesar('E', shift)} → E.`;
  } else if (config.difficulty === 'MEDIUM') {
    instructions = `Decode the transmission using a Caesar shift of +${shift}: count backward ${shift} ${
      shift === 1 ? 'step' : 'steps'
    } from each cipher letter to uncover the original letter.`;
    hintText = `Anchor Check: Plain A was shifted to ${encodeCaesar('A', shift)}.`;
  } else {
    const reverseShift = 26 - shift;
    instructions = `Intercepted Cipher: Every letter was shifted forward in the alphabet so that A became ${encodeCaesar(
      'A',
      shift
    )}. Determine the exact shift (+${shift}, or wrap forward +${reverseShift}) to decode the full message.`;
  }

  const payload: CaesarPayload = {
    kind: 'caesar',
    shift,
    encodedText,
    alphabetMap,
  };

  return {
    id: `puz_${seed.toString(36)}_${Date.now().toString(36)}`,
    missionCode: generateMissionCode('caesar', seed),
    engine: 'caesar',
    title: config.title.trim() || 'Operation Caesar Intercept',
    difficulty: config.difficulty,
    originalInput: config.message,
    normalizedAnswer: normalized,
    instructions,
    hintText,
    includeReference: config.includeReference,
    answerBlanks: buildAnswerBlanks(normalized, prefillIndices),
    payload,
    verified,
    verificationProof: `Decoded "${encodedText}" with reverse shift -${shift} → exact match (${normalized.length} chars).`,
    createdAt: new Date().toISOString(),
    configSnapshot: { ...config, caesarShift: shift },
  };
}
