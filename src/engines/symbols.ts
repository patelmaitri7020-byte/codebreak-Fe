export type PdfSymbolShape =
  | 'solid-circle'
  | 'hollow-circle'
  | 'bullseye'
  | 'solid-up-tri'
  | 'hollow-up-tri'
  | 'solid-down-tri'
  | 'hollow-down-tri'
  | 'solid-square'
  | 'hollow-square'
  | 'solid-diamond'
  | 'hollow-diamond'
  | 'solid-star'
  | 'hollow-star'
  | 'plus'
  | 'cross-x'
  | 'hexagon'
  | 'pentagon'
  | 'arrow-right'
  | 'arrow-left'
  | 'arrow-up'
  | 'arrow-down'
  | 'lightning'
  | 'crescent'
  | 'asterisk'
  | 'flag'
  | 'hourglass';

export interface SymbolGlyph {
  id: PdfSymbolShape;
  name: string;
  fallbackChar: string;
}

/**
 * 26 guaranteed-unique geometric vector symbols designed for sharp
 * black-and-white laser/inkjet printing and PDF vector rendering.
 */
export const SYMBOL_GLYPHS: readonly SymbolGlyph[] = [
  { id: 'solid-circle', name: 'Solid Circle', fallbackChar: '●' },
  { id: 'hollow-circle', name: 'Ring', fallbackChar: '○' },
  { id: 'bullseye', name: 'Target', fallbackChar: '◉' },
  { id: 'solid-up-tri', name: 'Delta', fallbackChar: '▲' },
  { id: 'hollow-up-tri', name: 'Peak', fallbackChar: '△' },
  { id: 'solid-down-tri', name: 'Drop', fallbackChar: '▼' },
  { id: 'hollow-down-tri', name: 'Prism', fallbackChar: '▽' },
  { id: 'solid-square', name: 'Block', fallbackChar: '■' },
  { id: 'hollow-square', name: 'Frame', fallbackChar: '□' },
  { id: 'solid-diamond', name: 'Gem', fallbackChar: '◆' },
  { id: 'hollow-diamond', name: 'Kite', fallbackChar: '◇' },
  { id: 'solid-star', name: 'Star', fallbackChar: '★' },
  { id: 'hollow-star', name: 'Spark', fallbackChar: '☆' },
  { id: 'plus', name: 'Plus', fallbackChar: '+' },
  { id: 'cross-x', name: 'Cross', fallbackChar: 'X' },
  { id: 'hexagon', name: 'Hex', fallbackChar: 'H' },
  { id: 'pentagon', name: 'Shield', fallbackChar: 'P' },
  { id: 'arrow-right', name: 'East', fallbackChar: '>' },
  { id: 'arrow-left', name: 'West', fallbackChar: '<' },
  { id: 'arrow-up', name: 'North', fallbackChar: '^' },
  { id: 'arrow-down', name: 'South', fallbackChar: 'v' },
  { id: 'lightning', name: 'Bolt', fallbackChar: 'Z' },
  { id: 'crescent', name: 'Moon', fallbackChar: 'C' },
  { id: 'asterisk', name: 'Beacon', fallbackChar: '*' },
  { id: 'flag', name: 'Banner', fallbackChar: 'F' },
  { id: 'hourglass', name: 'Timer', fallbackChar: 'T' },
] as const;

export const SYMBOL_BY_ID: Record<string, SymbolGlyph> = Object.fromEntries(
  SYMBOL_GLYPHS.map((g) => [g.id, g])
);
