import type { jsPDF } from 'jspdf';
import { PdfSymbolShape } from '../engines/symbols';

function drawPolygon(
  doc: jsPDF,
  points: Array<[number, number]>,
  style: 'S' | 'F' | 'FD' = 'S'
): void {
  if (points.length < 2) return;
  const segments: Array<[number, number]> = [];
  for (let i = 1; i < points.length; i++) {
    segments.push([points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]]);
  }
  doc.lines(segments, points[0][0], points[0][1], [1, 1], style, true);
}

function getStarPoints(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number
): Array<[number, number]> {
  const pts: Array<[number, number]> = [];
  for (let i = 0; i < 10; i++) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? outerR : innerR;
    pts.push([cx + Math.cos(angle) * r, cy + Math.sin(angle) * r]);
  }
  return pts;
}

/**
 * Draws one of the 26 geometric symbols centered at (cx, cy) within `size` mm.
 * Uses pure vector primitives in monochrome black for crisp B&W printing.
 */
export function drawPdfSymbol(
  doc: jsPDF,
  shape: PdfSymbolShape | string,
  cx: number,
  cy: number,
  size: number
): void {
  const r = size * 0.38;
  doc.saveGraphicsState();
  doc.setDrawColor(15, 23, 42);
  doc.setFillColor(15, 23, 42);
  doc.setLineWidth(0.36);

  switch (shape as PdfSymbolShape) {
    case 'solid-circle':
      doc.circle(cx, cy, r, 'F');
      break;
    case 'hollow-circle':
      doc.circle(cx, cy, r, 'S');
      break;
    case 'bullseye':
      doc.circle(cx, cy, r, 'S');
      doc.circle(cx, cy, r * 0.45, 'F');
      break;
    case 'solid-up-tri':
      drawPolygon(
        doc,
        [
          [cx, cy - r],
          [cx + r * 0.95, cy + r * 0.85],
          [cx - r * 0.95, cy + r * 0.85],
        ],
        'F'
      );
      break;
    case 'hollow-up-tri':
      drawPolygon(
        doc,
        [
          [cx, cy - r],
          [cx + r * 0.95, cy + r * 0.85],
          [cx - r * 0.95, cy + r * 0.85],
        ],
        'S'
      );
      break;
    case 'solid-down-tri':
      drawPolygon(
        doc,
        [
          [cx - r * 0.95, cy - r * 0.85],
          [cx + r * 0.95, cy - r * 0.85],
          [cx, cy + r],
        ],
        'F'
      );
      break;
    case 'hollow-down-tri':
      drawPolygon(
        doc,
        [
          [cx - r * 0.95, cy - r * 0.85],
          [cx + r * 0.95, cy - r * 0.85],
          [cx, cy + r],
        ],
        'S'
      );
      break;
    case 'solid-square':
      doc.rect(cx - r * 0.85, cy - r * 0.85, r * 1.7, r * 1.7, 'F');
      break;
    case 'hollow-square':
      doc.rect(cx - r * 0.85, cy - r * 0.85, r * 1.7, r * 1.7, 'S');
      break;
    case 'solid-diamond':
      drawPolygon(
        doc,
        [
          [cx, cy - r],
          [cx + r, cy],
          [cx, cy + r],
          [cx - r, cy],
        ],
        'F'
      );
      break;
    case 'hollow-diamond':
      drawPolygon(
        doc,
        [
          [cx, cy - r],
          [cx + r, cy],
          [cx, cy + r],
          [cx - r, cy],
        ],
        'S'
      );
      break;
    case 'solid-star':
      drawPolygon(doc, getStarPoints(cx, cy, r, r * 0.42), 'F');
      break;
    case 'hollow-star':
      drawPolygon(doc, getStarPoints(cx, cy, r, r * 0.42), 'S');
      break;
    case 'plus':
      doc.setLineWidth(0.55);
      doc.line(cx - r, cy, cx + r, cy);
      doc.line(cx, cy - r, cx, cy + r);
      break;
    case 'cross-x':
      doc.setLineWidth(0.55);
      doc.line(cx - r * 0.8, cy - r * 0.8, cx + r * 0.8, cy + r * 0.8);
      doc.line(cx + r * 0.8, cy - r * 0.8, cx - r * 0.8, cy + r * 0.8);
      break;
    case 'hexagon': {
      const pts: Array<[number, number]> = [];
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
      }
      drawPolygon(doc, pts, 'S');
      break;
    }
    case 'pentagon':
      drawPolygon(
        doc,
        [
          [cx - r * 0.85, cy - r * 0.85],
          [cx + r * 0.85, cy - r * 0.85],
          [cx + r * 0.85, cy + r * 0.1],
          [cx, cy + r],
          [cx - r * 0.85, cy + r * 0.1],
        ],
        'S'
      );
      break;
    case 'arrow-right':
      doc.setLineWidth(0.45);
      doc.line(cx - r, cy, cx + r * 0.8, cy);
      doc.line(cx + r * 0.25, cy - r * 0.55, cx + r * 0.85, cy);
      doc.line(cx + r * 0.25, cy + r * 0.55, cx + r * 0.85, cy);
      break;
    case 'arrow-left':
      doc.setLineWidth(0.45);
      doc.line(cx + r, cy, cx - r * 0.8, cy);
      doc.line(cx - r * 0.25, cy - r * 0.55, cx - r * 0.85, cy);
      doc.line(cx - r * 0.25, cy + r * 0.55, cx - r * 0.85, cy);
      break;
    case 'arrow-up':
      doc.setLineWidth(0.45);
      doc.line(cx, cy + r, cx, cy - r * 0.8);
      doc.line(cx - r * 0.55, cy - r * 0.25, cx, cy - r * 0.85);
      doc.line(cx + r * 0.55, cy - r * 0.25, cx, cy - r * 0.85);
      break;
    case 'arrow-down':
      doc.setLineWidth(0.45);
      doc.line(cx, cy - r, cx, cy + r * 0.8);
      doc.line(cx - r * 0.55, cy + r * 0.25, cx, cy + r * 0.85);
      doc.line(cx + r * 0.55, cy + r * 0.25, cx, cy + r * 0.85);
      break;
    case 'lightning':
      drawPolygon(
        doc,
        [
          [cx + r * 0.2, cy - r],
          [cx - r * 0.55, cy + r * 0.05],
          [cx + r * 0.05, cy + r * 0.05],
          [cx - r * 0.2, cy + r],
          [cx + r * 0.55, cy - r * 0.05],
          [cx - r * 0.05, cy - r * 0.05],
        ],
        'F'
      );
      break;
    case 'crescent':
      doc.circle(cx, cy, r * 0.9, 'F');
      doc.setFillColor(255, 255, 255);
      doc.circle(cx + r * 0.38, cy - r * 0.15, r * 0.72, 'F');
      break;
    case 'asterisk':
      doc.setLineWidth(0.42);
      doc.line(cx - r, cy, cx + r, cy);
      doc.line(cx, cy - r, cx, cy + r);
      doc.line(cx - r * 0.7, cy - r * 0.7, cx + r * 0.7, cy + r * 0.7);
      doc.line(cx + r * 0.7, cy - r * 0.7, cx - r * 0.7, cy + r * 0.7);
      break;
    case 'flag':
      doc.setLineWidth(0.42);
      doc.line(cx - r * 0.65, cy - r, cx - r * 0.65, cy + r);
      drawPolygon(
        doc,
        [
          [cx - r * 0.65, cy - r],
          [cx + r * 0.85, cy - r * 0.45],
          [cx - r * 0.65, cy + r * 0.1],
        ],
        'F'
      );
      break;
    case 'hourglass':
    default:
      drawPolygon(
        doc,
        [
          [cx - r * 0.8, cy - r * 0.9],
          [cx + r * 0.8, cy - r * 0.9],
          [cx - r * 0.8, cy + r * 0.9],
          [cx + r * 0.8, cy + r * 0.9],
        ],
        'S'
      );
      break;
  }

  doc.restoreGraphicsState();
}

export function measureMorsePatternWidth(pattern: string): number {
  let width = 0;
  for (let i = 0; i < pattern.length; i++) {
    width += pattern[i] === '.' ? 1.5 : 3.6;
    if (i < pattern.length - 1) width += 1.0;
  }
  return width;
}

export function drawPdfMorsePattern(
  doc: jsPDF,
  pattern: string,
  x: number,
  cy: number
): number {
  doc.saveGraphicsState();
  doc.setFillColor(15, 23, 42);
  let cursor = x;
  for (let i = 0; i < pattern.length; i++) {
    if (pattern[i] === '.') {
      doc.circle(cursor + 0.75, cy, 0.75, 'F');
      cursor += 1.5;
    } else {
      doc.roundedRect(cursor, cy - 0.6, 3.6, 1.2, 0.4, 0.4, 'F');
      cursor += 3.6;
    }
    if (i < pattern.length - 1) {
      cursor += 1.0;
    }
  }
  doc.restoreGraphicsState();
  return cursor - x;
}
