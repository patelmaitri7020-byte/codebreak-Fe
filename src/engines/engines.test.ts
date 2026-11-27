import { describe, expect, it } from 'vitest';
import {
  ALPHABET,
  decodeCaesar,
  decodeMorseTokens,
  decodeNumberTokens,
  decodeSymbolTokens,
  encodeCaesar,
  generateCaesarPuzzle,
  generateGridPuzzle,
  generateHiddenMessagePuzzle,
  generateMorsePuzzle,
  generateNumberPuzzle,
  generatePuzzle,
  generateSymbolPuzzle,
  verifyClueSequenceExtraction,
  verifyEveryNthExtraction,
  verifyGridCoordinates,
  verifyWordGroupsExtraction,
  verifyWordPositionsExtraction,
} from './index';
import { Difficulty, EngineId, HiddenPatternMode } from '../types/puzzle';

const DIFFICULTIES: Difficulty[] = ['EASY', 'MEDIUM', 'HARD'];

describe('Quality Control — All Six Deterministic Puzzle Engines', () => {
  it('rejects empty, whitespace-only, and punctuation-only inputs across all 6 engines', () => {
    const engines: EngineId[] = ['caesar', 'symbol', 'number', 'morse', 'grid', 'hidden'];
    for (const engine of engines) {
      for (const badInput of ['', '   ', '!!! ??? ---']) {
        expect(() =>
          generatePuzzle({
            engine,
            title: 'Invalid Test',
            message: badInput,
            difficulty: 'EASY',
            includeReference: true,
            paperSize: 'letter',
          })
        ).toThrow();
      }
    }
  });

  describe('Engine 01: Caesar Cipher', () => {
    it('matches the specification example exactly (shift 3)', () => {
      const p = generateCaesarPuzzle({
        engine: 'caesar',
        title: 'Bridge Mission',
        message: 'THE TREASURE IS UNDER THE BRIDGE',
        caesarShift: 3,
        difficulty: 'EASY',
        includeReference: true,
        paperSize: 'letter',
      });
      expect(p.verified).toBe(true);
      expect(p.payload.kind).toBe('caesar');
      if (p.payload.kind === 'caesar') {
        expect(p.payload.encodedText).toBe('WKH WUHDVXUH LV XQGHU WKH EULGJH');
        expect(decodeCaesar(p.payload.encodedText, 3)).toBe(p.normalizedAnswer);
      }
    });

    it('preserves spaces and punctuation and verifies all shifts 1..25', () => {
      const msg = "WAIT, AGENT-7! GO LEFT: NOW?";
      for (let shift = 1; shift <= 25; shift++) {
        const enc = encodeCaesar('WAIT, AGENT! GO LEFT: NOW?', shift);
        expect(decodeCaesar(enc, shift)).toBe('WAIT, AGENT! GO LEFT: NOW?');
      }
      const p = generateCaesarPuzzle({
        engine: 'caesar',
        title: 'Punctuation',
        message: msg,
        caesarShift: 13,
        difficulty: 'MEDIUM',
        includeReference: true,
        paperSize: 'a4',
      });
      expect(p.verified).toBe(true);
      expect(p.normalizedAnswer).toBe('WAIT, AGENT-! GO LEFT: NOW?');
    });

    it('alters complexity and hints across EASY, MEDIUM, HARD', () => {
      const results = DIFFICULTIES.map((difficulty) =>
        generateCaesarPuzzle({
          engine: 'caesar',
          title: 'Diff',
          message: 'SECRET MISSION ALPHA',
          caesarShift: 5,
          difficulty,
          includeReference: true,
          paperSize: 'letter',
        })
      );
      expect(results[0].answerBlanks.some((b) => Boolean(b.prefill))).toBe(true);
      expect(results[1].answerBlanks.some((b) => Boolean(b.prefill))).toBe(false);
      expect(results[2].instructions).not.toBe(results[0].instructions);
    });
  });

  describe('Engine 02: Symbol Substitution', () => {
    it('never assigns two different letters the same symbol and round-trips every letter A-Z', () => {
      const fullAlphabet = ALPHABET.join(' ');
      for (const difficulty of DIFFICULTIES) {
        const p = generateSymbolPuzzle({
          engine: 'symbol',
          title: 'Full Alphabet',
          message: fullAlphabet,
          difficulty,
          includeReference: true,
          paperSize: 'letter',
          symbolSeed: 9182,
        });
        expect(p.verified).toBe(true);
        if (p.payload.kind === 'symbol') {
          const ids = p.payload.keyEntries.map((k) => k.symbolId);
          expect(new Set(ids).size).toBe(26);
          expect(
            decodeSymbolTokens(
              p.payload.tokens,
              p.payload.keyEntries,
              p.payload.reversedWords
            )
          ).toBe(p.normalizedAnswer);
        }
      }
    });

    it('handles punctuation and long messages in HARD reversed-word mode', () => {
      const longMsg =
        'AGENT FOX FOUND THE HIDDEN MAP, COMPASS, AND KEY INSIDE THE OLD CLOCK TOWER!';
      const p = generateSymbolPuzzle({
        engine: 'symbol',
        title: 'Long Hard Symbol',
        message: longMsg,
        difficulty: 'HARD',
        includeReference: true,
        paperSize: 'a4',
      });
      expect(p.verified).toBe(true);
      if (p.payload.kind === 'symbol') {
        expect(p.payload.reversedWords).toBe(true);
        expect(
          decodeSymbolTokens(p.payload.tokens, p.payload.keyEntries, true)
        ).toBe(longMsg);
      }
    });
  });

  describe('Engine 03: Number Code', () => {
    it('supports standard A=1..Z=26, reversed, arithmetic, and custom unique maps', () => {
      const std = generateNumberPuzzle({
        engine: 'number',
        title: 'Standard',
        message: 'CAT!',
        difficulty: 'EASY',
        numberMode: 'standard',
        includeReference: true,
        paperSize: 'letter',
      });
      expect(std.verified).toBe(true);
      if (std.payload.kind === 'number') {
        expect(std.payload.encodedSequence).toBe('3-1-20!');
        expect(decodeNumberTokens(std.payload.tokens, std.payload.chartEntries)).toBe(
          'CAT!'
        );
      }

      const rev = generateNumberPuzzle({
        engine: 'number',
        title: 'Reversed',
        message: 'AZ',
        difficulty: 'MEDIUM',
        numberMode: 'reversed',
        includeReference: true,
        paperSize: 'letter',
      });
      if (rev.payload.kind === 'number') {
        expect(rev.payload.encodedSequence).toBe('26-1');
      }

      const arith = generateNumberPuzzle({
        engine: 'number',
        title: 'Arithmetic',
        message: 'ABC',
        difficulty: 'HARD',
        numberMode: 'arithmetic',
        numberStart: 10,
        numberStep: 5,
        includeReference: true,
        paperSize: 'letter',
      });
      if (arith.payload.kind === 'number') {
        expect(arith.payload.encodedSequence).toBe('10-15-20');
      }
    });

    it('rejects duplicate values in custom mapping', () => {
      const badCustom: Record<string, number> = {};
      ALPHABET.forEach((l, i) => {
        badCustom[l] = i + 1;
      });
      badCustom.B = 1; // duplicate with A
      expect(() =>
        generateNumberPuzzle({
          engine: 'number',
          title: 'Bad Custom',
          message: 'AB',
          difficulty: 'EASY',
          numberMode: 'custom',
          customNumberMap: badCustom,
          includeReference: true,
          paperSize: 'letter',
        })
      ).toThrow(/conflict/i);
    });
  });

  describe('Engine 04: Morse Code', () => {
    it('encodes and decodes letters, digits, spaces, and punctuation', () => {
      const p = generateMorsePuzzle({
        engine: 'morse',
        title: 'SOS Relay',
        message: 'SOS! MEET AT 9.',
        difficulty: 'EASY',
        includeReference: true,
        paperSize: 'letter',
      });
      expect(p.verified).toBe(true);
      if (p.payload.kind === 'morse') {
        expect(decodeMorseTokens(p.payload.tokens)).toBe('SOS! MEET AT 9.');
        expect(p.payload.encodedString).toContain('... --- ...');
      }
    });
  });

  describe('Engine 05: Grid Coordinates', () => {
    it('handles I/J convention and verifies every coordinate across standard, keyword, and shuffled grids', () => {
      for (const gridMode of ['standard', 'keyword', 'shuffled'] as const) {
        const p = generateGridPuzzle({
          engine: 'grid',
          title: 'Grid Test',
          message: 'JUMP IN THE JUNGLE!',
          difficulty: gridMode === 'standard' ? 'EASY' : gridMode === 'keyword' ? 'MEDIUM' : 'HARD',
          gridMode,
          gridKeyword: 'COMPASS',
          includeReference: true,
          paperSize: 'a4',
        });
        expect(p.verified).toBe(true);
        if (p.payload.kind === 'grid') {
          expect(
            verifyGridCoordinates(p.payload.grid, p.payload.tokens, p.normalizedAnswer)
          ).toBe(true);
        }
      }
    });
  });

  describe('Engine 06: Hidden Message Patterns', () => {
    it('verifies all 4 pattern modes across all 26 letters A-Z and all 3 difficulties', () => {
      const modes: HiddenPatternMode[] = [
        'every_nth',
        'word_positions',
        'clue_sequence',
        'word_group',
      ];
      const msg = 'THE QUICK BROWN FOX JUMPS OVER LAZY DOGS';

      for (const hiddenMode of modes) {
        for (const difficulty of DIFFICULTIES) {
          const p = generateHiddenMessagePuzzle({
            engine: 'hidden',
            title: `Hidden ${hiddenMode}`,
            message: msg,
            difficulty,
            hiddenMode,
            includeReference: true,
            paperSize: 'letter',
          });
          expect(p.verified).toBe(true);
          if (p.payload.kind === 'hidden') {
            const stripped = msg.replace(/[^A-Z]/g, '');
            if (p.payload.mode === 'every_nth') {
              expect(
                verifyEveryNthExtraction(
                  p.payload.streamBlocks!,
                  p.payload.nthInterval!,
                  p.payload.startOffset!,
                  stripped
                )
              ).toBe(true);
            } else if (p.payload.mode === 'word_positions') {
              expect(
                verifyWordPositionsExtraction(p.payload.wordPositionItems!, stripped)
              ).toBe(true);
            } else if (p.payload.mode === 'clue_sequence') {
              expect(
                verifyClueSequenceExtraction(p.payload.clueItems!, stripped)
              ).toBe(true);
            } else if (p.payload.mode === 'word_group') {
              expect(
                verifyWordGroupsExtraction(p.payload.wordGroups!, msg.split(' '))
              ).toBe(true);
            }
          }
        }
      }
    });
  });
});
