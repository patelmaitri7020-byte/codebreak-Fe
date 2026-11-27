import {
  GeneratedPuzzle,
  GridCoordToken,
  GridMode,
  GridPayload,
  PuzzleConfig,
} from '../types/puzzle';
import {
  assertValidSecretMessage,
  buildAnswerBlanks,
  createSeededRng,
  generateMissionCode,
  hashString,
  pickStarterHintIndices,
  shuffleWithRng,
} from './utils';

const GRID_CELLS_25 = [
  'A', 'B', 'C', 'D', 'E',
  'F', 'G', 'H', 'I/J', 'K',
  'L', 'M', 'N', 'O', 'P',
  'Q', 'R', 'S', 'T', 'U',
  'V', 'W', 'X', 'Y', 'Z',
] as const;

export function buildPolybiusGrid(
  mode: GridMode,
  keywordRaw: string | undefined,
  seed: number
): string[][] {
  let cells: string[] = [...GRID_CELLS_25];

  if (mode === 'keyword' && keywordRaw && keywordRaw.trim().length > 0) {
    const cleanKw = keywordRaw
      .toUpperCase()
      .replace(/[^A-Z]/g, '')
      .replace(/J/g, 'I');
    const seen = new Set<string>();
    const ordered: string[] = [];

    for (const ch of cleanKw) {
      const cell = ch === 'I' ? 'I/J' : ch;
      if (!seen.has(cell)) {
        seen.add(cell);
        ordered.push(cell);
      }
    }
    for (const cell of GRID_CELLS_25) {
      if (!seen.has(cell)) {
        seen.add(cell);
        ordered.push(cell);
      }
    }
    cells = ordered;
  } else if (mode === 'keyword' || mode === 'shuffled') {
    cells = shuffleWithRng(GRID_CELLS_25, createSeededRng(seed));
  }

  const grid: string[][] = [];
  for (let r = 0; r < 5; r++) {
    grid.push(cells.slice(r * 5, r * 5 + 5));
  }
  return grid;
}

export function findLetterInGrid(
  grid: string[][],
  letter: string
): { row: number; col: number; cell: string } {
  const upper = letter.toUpperCase();
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      const cell = grid[r][c];
      if (cell === upper || (cell === 'I/J' && (upper === 'I' || upper === 'J'))) {
        return { row: r + 1, col: c + 1, cell };
      }
    }
  }
  throw new Error(`Letter ${letter} not found in 5x5 grid.`);
}

export function verifyGridCoordinates(
  grid: string[][],
  tokens: GridCoordToken[],
  normalizedOriginal: string
): boolean {
  let reconstructed = '';
  for (const tok of tokens) {
    if (tok.kind === 'word_sep') {
      reconstructed += ' ';
    } else if (tok.kind === 'punct') {
      reconstructed += tok.sourceChar;
    } else if (tok.row && tok.col) {
      const cell = grid[tok.row - 1]?.[tok.col - 1];
      if (!cell) return false;
      if (cell === 'I/J') {
        if (tok.sourceChar !== 'I' && tok.sourceChar !== 'J') return false;
        reconstructed += tok.sourceChar;
      } else {
        if (cell !== tok.sourceChar) return false;
        reconstructed += cell;
      }
    }
  }
  return reconstructed === normalizedOriginal;
}

export function generateGridPuzzle(config: PuzzleConfig): GeneratedPuzzle {
  const normalized = assertValidSecretMessage(config.message);
  const mode: GridMode =
    config.gridMode ??
    (config.difficulty === 'EASY'
      ? 'standard'
      : config.difficulty === 'MEDIUM'
      ? 'keyword'
      : 'shuffled');

  const seed =
    config.seed ??
    hashString(`grid:${normalized}:${mode}:${config.gridKeyword ?? ''}:${config.difficulty}`);

  const grid = buildPolybiusGrid(
    mode,
    config.gridKeyword || (mode === 'keyword' ? 'AGENT' : undefined),
    seed
  );

  const compactFormat = config.difficulty !== 'EASY';
  const tokens: GridCoordToken[] = [];

  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    if (ch === ' ') {
      tokens.push({ kind: 'word_sep', display: '/', sourceChar: ' ' });
    } else if (/[A-Z]/.test(ch)) {
      const { row, col } = findLetterInGrid(grid, ch);
      const display = compactFormat ? `${row}-${col}` : `(${row},${col})`;
      tokens.push({
        kind: 'coord',
        row,
        col,
        display,
        sourceChar: ch,
      });
    } else {
      tokens.push({ kind: 'punct', display: ch, sourceChar: ch });
    }
  }

  const verified = verifyGridCoordinates(grid, tokens, normalized);
  if (!verified) {
    throw new Error('Grid coordinate verification failed.');
  }

  const encodedString = tokens.map((t) => t.display).join(' ');
  const ijNote =
    'I/J Rule: The letters I and J share one square (I/J) in the 5×5 grid. Choose the letter that completes a real word.';

  let instructions = '';
  let hintText: string | undefined;
  let prefillIndices = new Set<number>();

  const exampleLoc = findLetterInGrid(grid, normalized.match(/[A-Z]/)?.[0] ?? 'A');
  const exampleLetter = normalized.match(/[A-Z]/)?.[0] ?? 'A';

  if (config.difficulty === 'EASY') {
    instructions = `Each pair (Row, Column) points to one square in the 5×5 Grid. Find the Row on the left first, then move across to the Column on top. "/" separates words.`;
    prefillIndices = pickStarterHintIndices(normalized, 2, seed);
    hintText = `Example: (${exampleLoc.row},${exampleLoc.col}) = Row ${exampleLoc.row}, Column ${exampleLoc.col} → ${exampleLetter}.`;
  } else if (config.difficulty === 'MEDIUM') {
    instructions = `Decode each Row-Column coordinate (example: ${exampleLoc.row}-${exampleLoc.col} = ${exampleLetter}) using the 5×5 cipher grid. "/" marks spaces between words.`;
    hintText = ijNote;
  } else {
    instructions = `Scrambled 5×5 Grid: Locate each Row-Column pair (first digit = Row, second digit = Column) in the randomized grid below. "/" separates words.`;
    hintText = ijNote;
  }

  const payload: GridPayload = {
    kind: 'grid',
    grid,
    tokens,
    encodedString,
    ijNote,
    mode,
  };

  return {
    id: `puz_${seed.toString(36)}_${Date.now().toString(36)}`,
    missionCode: generateMissionCode('grid', seed),
    engine: 'grid',
    title: config.title.trim() || 'Operation Grid Matrix',
    difficulty: config.difficulty,
    originalInput: config.message,
    normalizedAnswer: normalized,
    instructions,
    hintText,
    includeReference: config.includeReference,
    answerBlanks: buildAnswerBlanks(normalized, prefillIndices),
    payload,
    verified,
    verificationProof: `All ${tokens.filter((t) => t.kind === 'coord').length} coordinates verified against 5×5 grid cells (I/J shared cell handled).`,
    createdAt: new Date().toISOString(),
    configSnapshot: { ...config, gridMode: mode },
  };
}
