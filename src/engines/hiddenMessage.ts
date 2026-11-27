import {
  GeneratedPuzzle,
  HiddenClueItem,
  HiddenPayload,
  HiddenPatternMode,
  HiddenWordGroup,
  HiddenWordPositionItem,
  PuzzleConfig,
} from '../types/puzzle';
import {
  ALPHABET,
  assertValidSecretMessage,
  buildAnswerBlanks,
  createSeededRng,
  generateMissionCode,
  hashString,
  pickStarterHintIndices,
} from './utils';
import { findWordsWithLetterAt } from './wordBank';

/**
 * Extracts only A-Z words/letters cleanly for logic pattern puzzles.
 */
function extractLettersOnly(normalized: string): string {
  return normalized.replace(/[^A-Z]/g, '');
}

function extractWordsOnly(normalized: string): string[] {
  return normalized
    .split(' ')
    .map((w) => w.replace(/[^A-Z]/g, ''))
    .filter((w) => w.length > 0);
}

export function verifyEveryNthExtraction(
  streamBlocks: string[],
  interval: number,
  startOffset: number,
  expectedLetters: string
): boolean {
  const flat = streamBlocks.join('').replace(/[^A-Z]/g, '');
  let extracted = '';
  for (let i = startOffset - 1; i < flat.length; i += interval) {
    extracted += flat[i];
  }
  return extracted === expectedLetters;
}

export function verifyWordPositionsExtraction(
  items: HiddenWordPositionItem[],
  expectedLetters: string
): boolean {
  const extracted = items
    .map((item) => item.word[item.position - 1] ?? '')
    .join('');
  return extracted === expectedLetters;
}

export function verifyClueSequenceExtraction(
  clues: HiddenClueItem[],
  expectedLetters: string
): boolean {
  const extracted = clues
    .map((c) => c.sourceWord[c.position - 1] ?? '')
    .join('');
  return extracted === expectedLetters;
}

export function verifyWordGroupsExtraction(
  groups: HiddenWordGroup[],
  expectedWords: string[]
): boolean {
  if (groups.length !== expectedWords.length) return false;
  for (let i = 0; i < groups.length; i++) {
    const group = groups[i];
    const extracted = group.words.map((w) => w[group.position - 1] ?? '').join('');
    if (extracted !== expectedWords[i]) return false;
  }
  return true;
}

export function generateHiddenMessagePuzzle(config: PuzzleConfig): GeneratedPuzzle {
  const normalized = assertValidSecretMessage(config.message, { maxLength: 140 });
  const mode: HiddenPatternMode = config.hiddenMode ?? 'every_nth';
  const seed =
    config.seed ?? hashString(`hidden:${normalized}:${mode}:${config.difficulty}`);
  const rng = createSeededRng(seed);

  const lettersOnly = extractLettersOnly(normalized);
  const wordsOnly = extractWordsOnly(normalized);

  if (lettersOnly.length === 0 || wordsOnly.length === 0) {
    throw new Error('Please provide at least one English word (A–Z).');
  }

  let payload: HiddenPayload;
  let instructions = '';
  let hintText: string | undefined;
  let verified = false;
  let verificationProof = '';
  let prefillIndices = new Set<number>();

  // Helper to format blanks matching the exact hidden letters/words output
  const targetForBlanks =
    mode === 'every_nth' || mode === 'word_positions'
      ? wordsOnly.join(' ')
      : wordsOnly.join(' ');

  if (mode === 'every_nth') {
    const interval =
      config.difficulty === 'EASY' ? 2 : config.difficulty === 'MEDIUM' ? 3 : 4;
    const startOffset = config.difficulty === 'HARD' ? 3 : interval;

    // Build flat decoy + secret character stream
    // Secret letters land strictly at 1-based positions: startOffset, startOffset + interval, ...
    const totalLength = startOffset + (lettersOnly.length - 1) * interval + (interval - 1);
    const chars: string[] = [];
    let secretIdx = 0;

    for (let pos1 = 1; pos1 <= totalLength; pos1++) {
      const isTarget =
        pos1 >= startOffset &&
        (pos1 - startOffset) % interval === 0 &&
        secretIdx < lettersOnly.length;

      if (isTarget) {
        chars.push(lettersOnly[secretIdx++]);
      } else {
        chars.push(ALPHABET[Math.floor(rng() * 26)]);
      }
    }

    // Group into clean 6-letter blocks for print readability
    const streamBlocks: string[] = [];
    for (let i = 0; i < chars.length; i += 6) {
      streamBlocks.push(chars.slice(i, i + 6).join(''));
    }

    verified = verifyEveryNthExtraction(
      streamBlocks,
      interval,
      startOffset,
      lettersOnly
    );
    if (!verified) {
      throw new Error('Every-Nth extraction verification failed.');
    }

    const ordinal = (n: number) =>
      n === 1 ? '1st' : n === 2 ? '2nd' : n === 3 ? '3rd' : `${n}th`;

    const ruleSummary =
      startOffset === interval
        ? `Ignore spaces between blocks. Circle every ${ordinal(interval)} letter (positions ${interval}, ${interval * 2}, ${interval * 3}...) from start to finish.`
        : `Ignore spaces between blocks. Start at the ${ordinal(startOffset)} letter, then take every ${ordinal(interval)} letter after that (positions ${startOffset}, ${startOffset + interval}, ${startOffset + interval * 2}...).`;

    instructions = `${ruleSummary} Write the circled letters into the answer boxes below.`;
    hintText = `Word lengths in secret message: ${wordsOnly.map((w) => w.length).join(' - ')} letters.`;
    verificationProof = `Extracted every ${interval}th letter starting at #${startOffset} across ${streamBlocks.length} blocks → "${lettersOnly}".`;

    payload = {
      kind: 'hidden',
      mode,
      ruleSummary,
      streamBlocks,
      nthInterval: interval,
      startOffset,
    };
  } else if (mode === 'word_positions') {
    const wordPositionItems: HiddenWordPositionItem[] = [];
    for (let i = 0; i < lettersOnly.length; i++) {
      const ch = lettersOnly[i];
      const pos =
        config.difficulty === 'EASY'
          ? 1
          : config.difficulty === 'MEDIUM'
          ? 2
          : (i % 3) + 1;

      const candidates = findWordsWithLetterAt(ch, pos);
      const chosen = candidates[Math.floor(rng() * candidates.length)];
      wordPositionItems.push({
        word: chosen,
        position: pos,
        extractedChar: ch,
      });
    }

    verified = verifyWordPositionsExtraction(wordPositionItems, lettersOnly);
    if (!verified) {
      throw new Error('Word position extraction verification failed.');
    }

    const ruleSummary =
      config.difficulty === 'EASY'
        ? 'Acrostic Rule: Take the 1st letter of each spy word in order.'
        : config.difficulty === 'MEDIUM'
        ? 'Second-Letter Rule: Take the 2nd letter of each word in order.'
        : 'Shifting Index Rule: For each word, count to the numbered letter position shown in brackets [1], [2], or [3].';

    instructions = `${ruleSummary} Combine all extracted letters to reveal the hidden message.`;
    hintText = `Word breaks: ${wordsOnly.map((w) => w.length).join(' - ')} letters per secret word.`;
    verificationProof = `Verified ${wordPositionItems.length} source words at specified indices → "${lettersOnly}".`;

    payload = {
      kind: 'hidden',
      mode,
      ruleSummary,
      wordPositionItems,
    };
  } else if (mode === 'clue_sequence') {
    const clueItems: HiddenClueItem[] = [];
    let globalIdx = 0;

    wordsOnly.forEach((word, wIdx) => {
      for (let cIdx = 0; cIdx < word.length; cIdx++) {
        const ch = word[cIdx];
        const pos =
          config.difficulty === 'EASY'
            ? (globalIdx % 2) + 1
            : config.difficulty === 'MEDIUM'
            ? (globalIdx % 3) + 1
            : (globalIdx % 4) + 1;

        const candidates = findWordsWithLetterAt(ch, pos);
        const chosen = candidates[Math.floor(rng() * candidates.length)];

        clueItems.push({
          clueNumber: globalIdx + 1,
          sourceWord: chosen,
          position: pos,
          wordBreakAfter: cIdx === word.length - 1 && wIdx < wordsOnly.length - 1,
          extractedChar: ch,
        });
        globalIdx++;
      }
    });

    verified = verifyClueSequenceExtraction(clueItems, lettersOnly);
    if (!verified) {
      throw new Error('Clue sequence extraction verification failed.');
    }

    const ruleSummary =
      'Follow each numbered detective clue in order. Each clue tells you which letter position to copy from its target word. A divider marks the end of each secret word.';
    instructions = ruleSummary;
    verificationProof = `Verified all ${clueItems.length} sequential clues → "${lettersOnly}".`;

    payload = {
      kind: 'hidden',
      mode,
      ruleSummary,
      clueItems,
    };
  } else {
    // word_group
    const wordGroups: HiddenWordGroup[] = wordsOnly.map((secretWord, gIdx) => {
      const pos =
        config.difficulty === 'EASY'
          ? 1
          : config.difficulty === 'MEDIUM'
          ? 2
          : (gIdx % 3) + 1;

      const words = secretWord.split('').map((ch) => {
        const candidates = findWordsWithLetterAt(ch, pos);
        return candidates[Math.floor(rng() * candidates.length)];
      });

      return {
        groupIndex: gIdx + 1,
        position: pos,
        words,
        extractedWord: secretWord,
      };
    });

    verified = verifyWordGroupsExtraction(wordGroups, wordsOnly);
    if (!verified) {
      throw new Error('Word group extraction verification failed.');
    }

    const ruleSummary =
      config.difficulty === 'EASY'
        ? 'Each group builds one secret word. Take the 1st letter of every word in the group.'
        : config.difficulty === 'MEDIUM'
        ? 'Each group builds one secret word. Take the 2nd letter of every word in each group.'
        : 'Each group builds one secret word using its own target position (shown in each group header).';

    instructions = ruleSummary;
    verificationProof = `Verified ${wordGroups.length} word groups → "${wordsOnly.join(' ')}".`;

    payload = {
      kind: 'hidden',
      mode,
      ruleSummary,
      wordGroups,
    };
  }

  if (config.difficulty === 'EASY') {
    prefillIndices = pickStarterHintIndices(targetForBlanks, 2, seed);
  }

  return {
    id: `puz_${seed.toString(36)}_${Date.now().toString(36)}`,
    missionCode: generateMissionCode('hidden', seed),
    engine: 'hidden',
    title: config.title.trim() || 'Operation Hidden Signal',
    difficulty: config.difficulty,
    originalInput: config.message,
    normalizedAnswer: targetForBlanks,
    instructions,
    hintText,
    includeReference: config.includeReference,
    answerBlanks: buildAnswerBlanks(targetForBlanks, prefillIndices),
    payload,
    verified,
    verificationProof,
    createdAt: new Date().toISOString(),
    configSnapshot: { ...config, hiddenMode: mode },
  };
}
