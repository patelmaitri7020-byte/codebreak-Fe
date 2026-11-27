import { GeneratedPuzzle, PaperSize, SavedCreation } from '../types/puzzle';

const CREATIONS_KEY = 'codebreak_lab_creations_v1';

/**
 * Storage abstraction so localStorage persistence can be swapped cleanly
 * for an authenticated cloud backend (e.g. REST API / PostgreSQL) without
 * modifying puzzle engines or UI components.
 */
export interface PuzzleRepository {
  list(): SavedCreation[];
  getById(id: string): SavedCreation | undefined;
  save(puzzle: GeneratedPuzzle, paperSize: PaperSize): SavedCreation;
  rename(id: string, newTitle: string): SavedCreation | null;
  remove(id: string): boolean;
  replaceAll(items: SavedCreation[]): void;
}

function getStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export class LocalStoragePuzzleRepository implements PuzzleRepository {
  private memoryFallback: SavedCreation[] = [];

  list(): SavedCreation[] {
    const store = getStorage();
    if (!store) return [...this.memoryFallback];
    try {
      const raw = store.getItem(CREATIONS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  getById(id: string): SavedCreation | undefined {
    return this.list().find((item) => item.id === id);
  }

  save(puzzle: GeneratedPuzzle, paperSize: PaperSize): SavedCreation {
    const now = new Date().toISOString();
    const items = this.list();
    const existingIdx = items.findIndex((item) => item.id === puzzle.id);

    const record: SavedCreation = {
      id: puzzle.id,
      title: puzzle.title,
      missionCode: puzzle.missionCode,
      engine: puzzle.engine,
      difficulty: puzzle.difficulty,
      paperSize,
      createdAt: existingIdx >= 0 ? items[existingIdx].createdAt : puzzle.createdAt || now,
      updatedAt: now,
      puzzle,
    };

    const next =
      existingIdx >= 0
        ? items.map((item, idx) => (idx === existingIdx ? record : item))
        : [record, ...items];

    this.persist(next);
    return record;
  }

  rename(id: string, newTitle: string): SavedCreation | null {
    const trimmed = newTitle.trim();
    if (!trimmed) return null;
    const items = this.list();
    let updated: SavedCreation | null = null;
    const next = items.map((item) => {
      if (item.id !== id) return item;
      updated = {
        ...item,
        title: trimmed,
        updatedAt: new Date().toISOString(),
        puzzle: {
          ...item.puzzle,
          title: trimmed,
        },
      };
      return updated;
    });
    if (updated) {
      this.persist(next);
    }
    return updated;
  }

  remove(id: string): boolean {
    const items = this.list();
    const next = items.filter((item) => item.id !== id);
    if (next.length === items.length) return false;
    this.persist(next);
    return true;
  }

  replaceAll(items: SavedCreation[]): void {
    this.persist(items);
  }

  private persist(items: SavedCreation[]): void {
    const store = getStorage();
    if (!store) {
      this.memoryFallback = items;
      return;
    }
    store.setItem(CREATIONS_KEY, JSON.stringify(items));
  }
}

export const puzzleRepository: PuzzleRepository = new LocalStoragePuzzleRepository();
