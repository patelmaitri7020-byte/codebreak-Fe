import { beforeEach, describe, expect, it } from 'vitest';
import { generatePuzzle } from '../engines';
import { LocalStoragePuzzleRepository } from './repository';
import {
  canExportPdf,
  getDownloadHistory,
  getMonthlyUsageState,
  recordSuccessfulExport,
  resetLocalUsagePrototype,
  STARTER_MONTHLY_PDF_LIMIT,
} from './usageTracker';

describe('Quality Control — Saved Creations & Monthly Download Tracking', () => {
  beforeEach(() => {
    resetLocalUsagePrototype();
  });

  it('saves, lists, renames, and deletes creations cleanly', () => {
    const repo = new LocalStoragePuzzleRepository();
    const puzzle = generatePuzzle({
      engine: 'caesar',
      title: 'Initial Title',
      message: 'HELLO WORLD',
      difficulty: 'EASY',
      includeReference: true,
      paperSize: 'letter',
    });

    repo.save(puzzle, 'letter');
    expect(repo.list()).toHaveLength(1);
    expect(repo.list()[0].title).toBe('Initial Title');

    const renamed = repo.rename(puzzle.id, 'Updated Title');
    expect(renamed?.title).toBe('Updated Title');
    expect(repo.getById(puzzle.id)?.puzzle.title).toBe('Updated Title');

    expect(repo.remove(puzzle.id)).toBe(true);
    expect(repo.list()).toHaveLength(0);
  });

  it('tracks monthly exports, triggers warning near limit, enforces 30/month cap, and resets on new month', () => {
    const now = new Date('2026-11-15T10:00:00Z');
    let state = getMonthlyUsageState(now);
    expect(state.count).toBe(0);
    expect(state.remaining).toBe(STARTER_MONTHLY_PDF_LIMIT);
    expect(canExportPdf(now)).toBe(true);

    for (let i = 1; i <= 25; i++) {
      state = recordSuccessfulExport(
        {
          puzzleId: `p_${i}`,
          title: `Mission ${i}`,
          missionCode: `CB-01-${100 + i}`,
          engine: 'caesar',
          exportType: 'worksheet',
          paperSize: 'letter',
        },
        now
      );
    }
    expect(state.remaining).toBe(5);
    expect(state.isApproachingLimit).toBe(true);
    expect(state.isLimitReached).toBe(false);

    for (let i = 26; i <= 30; i++) {
      state = recordSuccessfulExport(
        {
          puzzleId: `p_${i}`,
          title: `Mission ${i}`,
          missionCode: `CB-01-${100 + i}`,
          engine: 'caesar',
          exportType: 'answer_key',
          paperSize: 'a4',
        },
        now
      );
    }
    expect(state.count).toBe(30);
    expect(state.remaining).toBe(0);
    expect(state.isLimitReached).toBe(true);
    expect(canExportPdf(now)).toBe(false);
    expect(getDownloadHistory()).toHaveLength(30);

    // Month rollover resets count
    const nextMonth = new Date('2026-12-01T10:00:00Z');
    const rolled = getMonthlyUsageState(nextMonth);
    expect(rolled.count).toBe(0);
    expect(rolled.remaining).toBe(30);
    expect(canExportPdf(nextMonth)).toBe(true);
  });
});
