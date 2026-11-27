import { GeneratedPuzzle, PuzzleConfig } from '../types/puzzle';
import { generateCaesarPuzzle } from './caesar';
import { generateSymbolPuzzle } from './symbol';
import { generateNumberPuzzle } from './numberCode';
import { generateMorsePuzzle } from './morse';
import { generateGridPuzzle } from './gridCoordinates';
import { generateHiddenMessagePuzzle } from './hiddenMessage';

export function generatePuzzle(config: PuzzleConfig): GeneratedPuzzle {
  switch (config.engine) {
    case 'caesar':
      return generateCaesarPuzzle(config);
    case 'symbol':
      return generateSymbolPuzzle(config);
    case 'number':
      return generateNumberPuzzle(config);
    case 'morse':
      return generateMorsePuzzle(config);
    case 'grid':
      return generateGridPuzzle(config);
    case 'hidden':
      return generateHiddenMessagePuzzle(config);
    default: {
      const exhaustive: never = config.engine;
      throw new Error(`Unsupported engine: ${exhaustive}`);
    }
  }
}

export * from './utils';
export * from './symbols';
export * from './wordBank';
export * from './caesar';
export * from './symbol';
export * from './numberCode';
export * from './morse';
export * from './gridCoordinates';
export * from './hiddenMessage';
