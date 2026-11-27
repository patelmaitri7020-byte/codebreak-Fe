import { describe, expect, it } from 'vitest';
import { generatePuzzle } from '../engines';
import { EngineId, PaperSize } from '../types/puzzle';
import { createAnswerKeyPdf, createWorksheetPdf } from './pdfGenerator';

const ENGINES: EngineId[] = ['caesar', 'symbol', 'number', 'morse', 'grid', 'hidden'];
const PAPER_SIZES: PaperSize[] = ['letter', 'a4'];

describe('Quality Control — Client-Side PDF Export & Answer Key Separation', () => {
  it('generates valid A4 and US Letter PDFs for all 6 engines without leaking answers onto worksheets', () => {
    const secret = 'MEET AT THE SECRET HARBOR';

    for (const engine of ENGINES) {
      const puzzle = generatePuzzle({
        engine,
        title: `Mission ${engine}`,
        message: secret,
        difficulty: 'MEDIUM',
        includeReference: true,
        paperSize: 'letter',
      });

      for (const paperSize of PAPER_SIZES) {
        const ws = createWorksheetPdf(puzzle, { paperSize, organizationName: 'Test School' });
        const ak = createAnswerKeyPdf(puzzle, { paperSize, organizationName: 'Test School' });

        // Output valid PDF header bytes
        const wsBytes = ws.doc.output('arraybuffer');
        const akBytes = ak.doc.output('arraybuffer');
        expect(wsBytes.byteLength).toBeGreaterThan(1500);
        expect(akBytes.byteLength).toBeGreaterThan(1500);

        const wsHeader = new TextDecoder().decode(wsBytes.slice(0, 5));
        const akHeader = new TextDecoder().decode(akBytes.slice(0, 5));
        expect(wsHeader).toBe('%PDF-');
        expect(akHeader).toBe('%PDF-');

        // Verify correct page dimensions
        const wsSize = ws.doc.internal.pageSize;
        if (paperSize === 'a4') {
          expect(Math.round(wsSize.getWidth())).toBe(210);
          expect(Math.round(wsSize.getHeight())).toBe(297);
        } else {
          expect(Math.round(wsSize.getWidth())).toBe(216);
          expect(Math.round(wsSize.getHeight())).toBe(279);
        }

        // Strict Answer Key separation check
        expect(ws.extractedTextForVerification).not.toContain(secret);
        expect(ak.extractedTextForVerification).toContain(secret);
      }
    }
  });

  it('paginates cleanly across multiple pages for long messages', () => {
    const longMessage =
      'AGENT ALPHA REPORTS THAT THE GOLDEN COMPASS IS HIDDEN BEHIND THE WATERFALL NEAR CANYON RIDGE AT SUNSET.';
    const puzzle = generatePuzzle({
      engine: 'hidden',
      title: 'Long Multi-Page Mission',
      message: longMessage,
      difficulty: 'MEDIUM',
      hiddenMode: 'clue_sequence',
      includeReference: true,
      paperSize: 'letter',
    });

    const ws = createWorksheetPdf(puzzle, { paperSize: 'letter' });
    expect(ws.pageCount).toBeGreaterThanOrEqual(2);
  });
});
