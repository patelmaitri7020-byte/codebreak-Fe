import { jsPDF } from 'jspdf';
import {
  AnswerBlankCell,
  GeneratedPuzzle,
  PaperSize,
  SymbolToken,
} from '../types/puzzle';
import { drawPdfMorsePattern, drawPdfSymbol, measureMorsePatternWidth } from './pdfSymbols';

export interface PdfExportOptions {
  paperSize: PaperSize;
  organizationName?: string;
  includeMissionHeader?: boolean;
}

export interface PdfGenerationResult {
  doc: jsPDF;
  filename: string;
  pageCount: number;
  extractedTextForVerification: string;
}

const PAPER_DIMS: Record<PaperSize, { width: number; height: number; label: string }> = {
  letter: { width: 215.9, height: 279.4, label: 'US Letter' },
  a4: { width: 210, height: 297, label: 'A4' },
};

const MARGIN = 16;

interface LayoutCtx {
  doc: jsPDF;
  pageW: number;
  pageH: number;
  contentW: number;
  y: number;
  textLog: string[];
  puzzle: GeneratedPuzzle;
  options: PdfExportOptions;
  isAnswerKey: boolean;
}

function logText(ctx: LayoutCtx, text: string): void {
  ctx.textLog.push(text);
}

function drawFooter(ctx: LayoutCtx, pageNum: number): void {
  const { doc, pageW, pageH, puzzle, options, isAnswerKey } = ctx;
  doc.saveGraphicsState();
  doc.setDrawColor(180, 188, 200);
  doc.setLineWidth(0.25);
  doc.line(MARGIN, pageH - 12, pageW - MARGIN, pageH - 12);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(90, 98, 112);
  const org = options.organizationName?.trim()
    ? `${options.organizationName.trim()}  •  `
    : '';
  const tag = isAnswerKey ? 'ANSWER KEY' : 'STUDENT WORKSHEET';
  doc.text(`${org}CODEBREAK LAB  •  ${puzzle.missionCode}  •  ${tag}`, MARGIN, pageH - 7.5);
  doc.text(`Page ${pageNum}`, pageW - MARGIN, pageH - 7.5, { align: 'right' });
  doc.restoreGraphicsState();
}

function ensureSpace(ctx: LayoutCtx, neededMm: number): void {
  if (ctx.y + neededMm <= ctx.pageH - 18) return;
  ctx.doc.addPage();
  ctx.y = MARGIN + 2;
  drawMiniHeader(ctx);
}

function drawMiniHeader(ctx: LayoutCtx): void {
  const { doc, contentW, puzzle, isAnswerKey } = ctx;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(55, 65, 81);
  doc.text(
    `${puzzle.title.toUpperCase()} — ${isAnswerKey ? 'ANSWER KEY' : 'WORKSHEET'} (${puzzle.missionCode})`,
    MARGIN,
    ctx.y
  );
  doc.setDrawColor(180, 188, 200);
  doc.setLineWidth(0.25);
  doc.line(MARGIN, ctx.y + 2, MARGIN + contentW, ctx.y + 2);
  ctx.y += 7;
}

function drawHeader(ctx: LayoutCtx): void {
  const { doc, contentW, puzzle, options, isAnswerKey } = ctx;

  // Printer-friendly crisp monochrome header bar
  doc.setFillColor(243, 244, 246);
  doc.setDrawColor(17, 24, 39);
  doc.setLineWidth(0.45);
  doc.rect(MARGIN, ctx.y, contentW, 11, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(17, 24, 39);
  const headerLeft = isAnswerKey
    ? `CODEBREAK LAB  |  OFFICIAL ANSWER KEY`
    : `CODEBREAK LAB  |  SECRET AGENT WORKSHEET`;
  doc.text(headerLeft, MARGIN + 3.5, ctx.y + 7);
  logText(ctx, headerLeft);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  const rightMeta = `${puzzle.missionCode}  •  ${puzzle.difficulty}`;
  doc.text(rightMeta, MARGIN + contentW - 3.5, ctx.y + 7, { align: 'right' });
  logText(ctx, rightMeta);

  ctx.y += 16;

  // Student Name / Date line on worksheets when enabled
  if (!isAnswerKey && (options.includeMissionHeader ?? true)) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(31, 41, 55);
    doc.text('Agent Name: ____________________________________', MARGIN, ctx.y);
    doc.text('Date: ___________________', MARGIN + contentW - 48, ctx.y);
    ctx.y += 8;
  }

  // Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.setTextColor(15, 23, 42);
  const titleLines = doc.splitTextToSize(puzzle.title, contentW);
  doc.text(titleLines, MARGIN, ctx.y);
  logText(ctx, puzzle.title);
  ctx.y += titleLines.length * 6.8 + 2;

  if (options.organizationName?.trim()) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(75, 85, 99);
    doc.text(`Prepared by: ${options.organizationName.trim()}`, MARGIN, ctx.y);
    ctx.y += 5.5;
  }

  // Instructions Box
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  const instrLines = doc.splitTextToSize(puzzle.instructions, contentW - 8);
  const hintLines = puzzle.hintText
    ? doc.splitTextToSize(puzzle.hintText, contentW - 8)
    : [];
  const boxH =
    6 +
    instrLines.length * 4.6 +
    (hintLines.length > 0 ? 3 + hintLines.length * 4.4 : 0) +
    3;

  ensureSpace(ctx, boxH + 4);
  doc.setFillColor(249, 250, 251);
  doc.setDrawColor(107, 114, 128);
  doc.setLineWidth(0.35);
  doc.rect(MARGIN, ctx.y, contentW, boxH, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(17, 24, 39);
  doc.text('MISSION BRIEFING:', MARGIN + 4, ctx.y + 5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.8);
  doc.setTextColor(31, 41, 55);
  doc.text(instrLines, MARGIN + 4, ctx.y + 10);
  logText(ctx, puzzle.instructions);

  if (hintLines.length > 0) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9);
    doc.setTextColor(55, 65, 81);
    doc.text(hintLines, MARGIN + 4, ctx.y + 10 + instrLines.length * 4.6 + 2);
    logText(ctx, puzzle.hintText!);
  }

  ctx.y += boxH + 7;
}

function drawSectionLabel(ctx: LayoutCtx, label: string): void {
  ensureSpace(ctx, 12);
  ctx.doc.setFont('helvetica', 'bold');
  ctx.doc.setFontSize(10);
  ctx.doc.setTextColor(17, 24, 39);
  ctx.doc.text(label, MARGIN, ctx.y);
  ctx.doc.setDrawColor(17, 24, 39);
  ctx.doc.setLineWidth(0.35);
  ctx.doc.line(MARGIN, ctx.y + 1.5, MARGIN + ctx.contentW, ctx.y + 1.5);
  ctx.y += 7;
}

function renderEncodedPuzzle(ctx: LayoutCtx): void {
  const { doc, contentW, puzzle } = ctx;
  drawSectionLabel(ctx, 'ENCRYPTED TRANSMISSION');

  switch (puzzle.payload.kind) {
    case 'caesar': {
      doc.setFont('courier', 'bold');
      doc.setFontSize(12.5);
      const lines = doc.splitTextToSize(puzzle.payload.encodedText, contentW - 10);
      const boxH = lines.length * 6.5 + 8;
      ensureSpace(ctx, boxH + 4);
      doc.setDrawColor(31, 41, 55);
      doc.setLineWidth(0.4);
      doc.rect(MARGIN, ctx.y, contentW, boxH, 'S');
      doc.setTextColor(15, 23, 42);
      doc.text(lines, MARGIN + 5, ctx.y + 7);
      logText(ctx, puzzle.payload.encodedText);
      ctx.y += boxH + 7;
      break;
    }

    case 'symbol': {
      // Group tokens by word so words stay intact on lines
      const words: SymbolToken[][] = [];
      let current: SymbolToken[] = [];
      for (const tok of puzzle.payload.tokens) {
        if (tok.kind === 'space') {
          if (current.length > 0) {
            words.push(current);
            current = [];
          }
        } else {
          current.push(tok);
        }
      }
      if (current.length > 0) words.push(current);

      const cellSize = 8.2;
      const cellGap = 1.4;
      const wordGap = 5.5;
      let x = MARGIN + 4;
      const rowH = 12;

      ensureSpace(ctx, rowH + 6);
      const startBoxY = ctx.y;
      ctx.y += 4;

      for (const word of words) {
        const wordW = word.reduce(
          (acc, t) => acc + (t.kind === 'symbol' ? cellSize + cellGap : 4),
          0
        );
        if (x + wordW > MARGIN + contentW - 4 && x > MARGIN + 4) {
          x = MARGIN + 4;
          ctx.y += rowH;
          ensureSpace(ctx, rowH + 6);
        }

        for (const tok of word) {
          if (tok.kind === 'symbol' && tok.symbolId) {
            doc.setDrawColor(200, 206, 216);
            doc.setLineWidth(0.2);
            doc.rect(x, ctx.y, cellSize, cellSize, 'S');
            drawPdfSymbol(
              doc,
              tok.symbolId,
              x + cellSize / 2,
              ctx.y + cellSize / 2,
              cellSize * 0.85
            );
            x += cellSize + cellGap;
          } else {
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(12);
            doc.setTextColor(15, 23, 42);
            doc.text(tok.text, x + 1, ctx.y + cellSize * 0.7);
            x += 4;
          }
        }
        x += wordGap;
      }

      if (ctx.y >= startBoxY) {
        ctx.y += rowH + 3;
      }
      break;
    }

    case 'number': {
      doc.setFont('courier', 'bold');
      doc.setFontSize(11.5);
      const lines = doc.splitTextToSize(puzzle.payload.encodedSequence, contentW - 10);
      const boxH = lines.length * 6 + 8;
      ensureSpace(ctx, boxH + 4);
      doc.setDrawColor(31, 41, 55);
      doc.setLineWidth(0.4);
      doc.rect(MARGIN, ctx.y, contentW, boxH, 'S');
      doc.setTextColor(15, 23, 42);
      doc.text(lines, MARGIN + 5, ctx.y + 6.5);
      logText(ctx, puzzle.payload.encodedSequence);
      ctx.y += boxH + 7;
      break;
    }

    case 'morse': {
      let x = MARGIN + 4;
      const rowH = 10;
      ensureSpace(ctx, rowH + 6);
      ctx.y += 2;

      for (const tok of puzzle.payload.tokens) {
        if (tok.kind === 'word_sep') {
          const sepW = puzzle.payload.showWordSlashes ? 7 : 8;
          if (x + sepW > MARGIN + contentW - 4) {
            x = MARGIN + 4;
            ctx.y += rowH;
            ensureSpace(ctx, rowH + 6);
          }
          if (puzzle.payload.showWordSlashes) {
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(11);
            doc.setTextColor(75, 85, 99);
            doc.text('/', x + 2, ctx.y + 4.5);
          }
          x += sepW;
        } else if (tok.kind === 'punct') {
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(11);
          doc.setTextColor(15, 23, 42);
          doc.text(tok.sourceChar, x + 0.5, ctx.y + 4.5);
          x += 4.5;
        } else if (tok.pattern) {
          const w = measureMorsePatternWidth(tok.pattern) + 4;
          if (x + w > MARGIN + contentW - 4 && x > MARGIN + 4) {
            x = MARGIN + 4;
            ctx.y += rowH;
            ensureSpace(ctx, rowH + 6);
          }
          doc.setDrawColor(209, 213, 219);
          doc.setLineWidth(0.2);
          doc.roundedRect(x, ctx.y, w - 1.5, 7, 1, 1, 'S');
          drawPdfMorsePattern(doc, tok.pattern, x + 1.3, ctx.y + 3.5);
          x += w + 1;
        }
      }
      ctx.y += rowH + 4;
      break;
    }

    case 'grid': {
      doc.setFont('courier', 'bold');
      doc.setFontSize(11.5);
      const lines = doc.splitTextToSize(puzzle.payload.encodedString, contentW - 10);
      const boxH = lines.length * 6 + 8;
      ensureSpace(ctx, boxH + 4);
      doc.setDrawColor(31, 41, 55);
      doc.setLineWidth(0.4);
      doc.rect(MARGIN, ctx.y, contentW, boxH, 'S');
      doc.setTextColor(15, 23, 42);
      doc.text(lines, MARGIN + 5, ctx.y + 6.5);
      logText(ctx, puzzle.payload.encodedString);
      ctx.y += boxH + 7;
      break;
    }

    case 'hidden': {
      const p = puzzle.payload;
      if (p.mode === 'every_nth' && p.streamBlocks) {
        doc.setFont('courier', 'bold');
        doc.setFontSize(12);
        const text = p.streamBlocks.join('   ');
        const lines = doc.splitTextToSize(text, contentW - 10);
        const boxH = lines.length * 6.5 + 8;
        ensureSpace(ctx, boxH + 4);
        doc.setDrawColor(31, 41, 55);
        doc.setLineWidth(0.4);
        doc.rect(MARGIN, ctx.y, contentW, boxH, 'S');
        doc.setTextColor(15, 23, 42);
        doc.text(lines, MARGIN + 5, ctx.y + 7);
        logText(ctx, text);
        ctx.y += boxH + 7;
      } else if (p.mode === 'word_positions' && p.wordPositionItems) {
        const cols = 3;
        const colW = contentW / cols;
        const rowH = 7;
        for (let i = 0; i < p.wordPositionItems.length; i += cols) {
          ensureSpace(ctx, rowH + 2);
          for (let c = 0; c < cols; c++) {
            const item = p.wordPositionItems[i + c];
            if (!item) continue;
            const x = MARGIN + c * colW;
            doc.setFont('courier', 'bold');
            doc.setFontSize(10);
            doc.setTextColor(15, 23, 42);
            const label =
              puzzle.difficulty === 'HARD'
                ? `${i + c + 1}. ${item.word}  [${item.position}]`
                : `${i + c + 1}. ${item.word}`;
            doc.text(label, x + 2, ctx.y + 4.5);
            logText(ctx, label);
          }
          ctx.y += rowH;
        }
        ctx.y += 4;
      } else if (p.mode === 'clue_sequence' && p.clueItems) {
        for (const clue of p.clueItems) {
          ensureSpace(ctx, 7);
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(9.8);
          doc.setTextColor(15, 23, 42);
          const line = `Clue #${clue.clueNumber}: Take letter #${clue.position} from "${clue.sourceWord}"   →   [ ___ ]`;
          doc.text(line, MARGIN + 2, ctx.y + 4);
          logText(ctx, line);
          ctx.y += 6.2;
          if (clue.wordBreakAfter) {
            doc.setDrawColor(200, 206, 216);
            doc.setLineWidth(0.25);
            doc.line(MARGIN + 2, ctx.y, MARGIN + 75, ctx.y);
            ctx.y += 2.5;
          }
        }
        ctx.y += 4;
      } else if (p.mode === 'word_group' && p.wordGroups) {
        for (const group of p.wordGroups) {
          const line = `Word ${group.groupIndex} (take letter #${group.position}):   ${group.words.join('  •  ')}`;
          const wrapped = doc.splitTextToSize(line, contentW - 6);
          ensureSpace(ctx, wrapped.length * 5.2 + 4);
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(9.8);
          doc.setTextColor(15, 23, 42);
          doc.text(wrapped, MARGIN + 2, ctx.y + 4.5);
          logText(ctx, line);
          ctx.y += wrapped.length * 5.2 + 3;
        }
        ctx.y += 3;
      }
      break;
    }
  }
}

function renderStudentAnswerBoxes(ctx: LayoutCtx): void {
  const { doc, contentW, puzzle } = ctx;
  drawSectionLabel(ctx, 'DECODED MESSAGE (WRITE YOUR ANSWER)');

  // Split blanks into word chunks so words never break awkwardly mid-word
  const words: AnswerBlankCell[][] = [];
  let cur: AnswerBlankCell[] = [];
  for (const cell of puzzle.answerBlanks) {
    if (cell.kind === 'space') {
      if (cur.length > 0) {
        words.push(cur);
        cur = [];
      }
    } else {
      cur.push(cell);
    }
  }
  if (cur.length > 0) words.push(cur);

  const boxW = 7.2;
  const boxH = 8.4;
  const gap = 1.2;
  const wordGap = 5.2;
  const rowH = boxH + 4;

  let x = MARGIN;
  ensureSpace(ctx, rowH + 4);

  for (const word of words) {
    const wordW = word.reduce(
      (sum, c) => sum + (c.kind === 'letter' ? boxW + gap : 4),
      0
    );
    if (x + wordW > MARGIN + contentW && x > MARGIN) {
      x = MARGIN;
      ctx.y += rowH;
      ensureSpace(ctx, rowH + 4);
    }

    for (const cell of word) {
      if (cell.kind === 'letter') {
        doc.setDrawColor(55, 65, 81);
        doc.setLineWidth(0.35);
        doc.rect(x, ctx.y, boxW, boxH, 'S');
        if (cell.prefill) {
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(11);
          doc.setTextColor(75, 85, 99);
          doc.text(cell.prefill, x + boxW / 2, ctx.y + boxH * 0.68, {
            align: 'center',
          });
          logText(ctx, cell.prefill);
        }
        x += boxW + gap;
      } else {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.setTextColor(15, 23, 42);
        doc.text(cell.value, x + 0.8, ctx.y + boxH * 0.7);
        x += 4;
      }
    }
    x += wordGap;
  }

  ctx.y += rowH + 5;
}

function renderReferenceChart(ctx: LayoutCtx): void {
  const { doc, contentW, puzzle } = ctx;
  if (!puzzle.includeReference) return;

  switch (puzzle.payload.kind) {
    case 'caesar': {
      drawSectionLabel(ctx, `DECODER REFERENCE — SHIFT +${puzzle.payload.shift}`);
      const half = 13;
      const cellW = contentW / half;
      const rowH = 12;
      ensureSpace(ctx, rowH * 2 + 8);

      for (let block = 0; block < 2; block++) {
        const slice = puzzle.payload.alphabetMap.slice(block * half, (block + 1) * half);
        slice.forEach((pair, idx) => {
          const x = MARGIN + idx * cellW;
          doc.setDrawColor(107, 114, 128);
          doc.setLineWidth(0.25);
          doc.setFillColor(243, 244, 246);
          doc.rect(x, ctx.y, cellW, 5.5, 'FD');
          doc.rect(x, ctx.y + 5.5, cellW, 5.5, 'S');

          doc.setFont('helvetica', 'bold');
          doc.setFontSize(8.5);
          doc.setTextColor(15, 23, 42);
          doc.text(pair.cipher, x + cellW / 2, ctx.y + 4, { align: 'center' });
          doc.setFont('helvetica', 'normal');
          doc.text(pair.plain, x + cellW / 2, ctx.y + 9.4, { align: 'center' });
        });
        ctx.y += rowH + 2;
      }
      ctx.doc.setFont('helvetica', 'italic');
      ctx.doc.setFontSize(8);
      ctx.doc.setTextColor(75, 85, 99);
      ctx.doc.text('Top row = Cipher Letter  |  Bottom row = Plain Letter', MARGIN, ctx.y + 1);
      ctx.y += 7;
      break;
    }

    case 'symbol': {
      drawSectionLabel(ctx, 'SYMBOL DECODER KEY');
      const cols = 6;
      const cellW = contentW / cols;
      const rowH = 9.5;
      const entries = puzzle.payload.keyEntries;

      for (let i = 0; i < entries.length; i += cols) {
        ensureSpace(ctx, rowH + 2);
        for (let c = 0; c < cols; c++) {
          const entry = entries[i + c];
          if (!entry) continue;
          const x = MARGIN + c * cellW;
          doc.setDrawColor(156, 163, 175);
          doc.setLineWidth(0.25);
          doc.rect(x, ctx.y, cellW, rowH, 'S');
          drawPdfSymbol(doc, entry.symbolId, x + 6, ctx.y + rowH / 2, 6);
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(10);
          doc.setTextColor(15, 23, 42);
          doc.text(`=  ${entry.letter}`, x + 13, ctx.y + 6.2);
        }
        ctx.y += rowH;
      }
      ctx.y += 5;
      break;
    }

    case 'number': {
      drawSectionLabel(ctx, 'NUMBER CODE REFERENCE CHART');
      const cols = 7;
      const cellW = contentW / cols;
      const rowH = 7.5;
      const entries = puzzle.payload.chartEntries;

      for (let i = 0; i < entries.length; i += cols) {
        ensureSpace(ctx, rowH + 2);
        for (let c = 0; c < cols; c++) {
          const entry = entries[i + c];
          if (!entry) continue;
          const x = MARGIN + c * cellW;
          doc.setDrawColor(156, 163, 175);
          doc.setLineWidth(0.25);
          doc.rect(x, ctx.y, cellW, rowH, 'S');
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(9);
          doc.setTextColor(15, 23, 42);
          doc.text(`${entry.letter} = ${entry.code}`, x + cellW / 2, ctx.y + 5, {
            align: 'center',
          });
        }
        ctx.y += rowH;
      }
      ctx.y += 5;
      break;
    }

    case 'morse': {
      drawSectionLabel(ctx, 'INTERNATIONAL MORSE CODE CHART');
      const cols = 3;
      const colW = contentW / cols;
      const rowH = 7.2;
      const entries = puzzle.payload.chartEntries;
      const rowsNeeded = Math.ceil(entries.length / cols);

      for (let r = 0; r < rowsNeeded; r++) {
        ensureSpace(ctx, rowH + 2);
        for (let c = 0; c < cols; c++) {
          const entry = entries[c * rowsNeeded + r];
          if (!entry) continue;
          const x = MARGIN + c * colW;
          doc.setDrawColor(209, 213, 219);
          doc.setLineWidth(0.2);
          doc.rect(x, ctx.y, colW - 2, rowH, 'S');
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(9.5);
          doc.setTextColor(15, 23, 42);
          doc.text(entry.char, x + 3.5, ctx.y + 4.8);
          drawPdfMorsePattern(doc, entry.pattern, x + 12, ctx.y + 3.6);
        }
        ctx.y += rowH;
      }
      ctx.y += 5;
      break;
    }

    case 'grid': {
      drawSectionLabel(ctx, '5×5 CIPHER GRID (ROW × COLUMN)');
      const cellSize = 12;
      const totalGridW = cellSize * 6;
      const startX = MARGIN + (contentW - totalGridW) / 2;
      ensureSpace(ctx, cellSize * 6 + 12);

      // Column headers
      for (let c = 0; c < 5; c++) {
        const x = startX + (c + 1) * cellSize;
        doc.setFillColor(243, 244, 246);
        doc.setDrawColor(55, 65, 81);
        doc.rect(x, ctx.y, cellSize, cellSize * 0.75, 'FD');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(15, 23, 42);
        doc.text(`C${c + 1}`, x + cellSize / 2, ctx.y + 6, { align: 'center' });
      }
      ctx.y += cellSize * 0.75;

      for (let r = 0; r < 5; r++) {
        // Row header
        doc.setFillColor(243, 244, 246);
        doc.setDrawColor(55, 65, 81);
        doc.rect(startX, ctx.y, cellSize, cellSize, 'FD');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.text(`R${r + 1}`, startX + cellSize / 2, ctx.y + 7.2, { align: 'center' });

        for (let c = 0; c < 5; c++) {
          const x = startX + (c + 1) * cellSize;
          doc.setDrawColor(55, 65, 81);
          doc.rect(x, ctx.y, cellSize, cellSize, 'S');
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(10.5);
          doc.text(puzzle.payload.grid[r][c], x + cellSize / 2, ctx.y + 7.5, {
            align: 'center',
          });
        }
        ctx.y += cellSize;
      }

      ctx.y += 4;
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(8.5);
      doc.setTextColor(75, 85, 99);
      doc.text(puzzle.payload.ijNote, MARGIN, ctx.y);
      ctx.y += 7;
      break;
    }

    case 'hidden': {
      drawSectionLabel(ctx, 'AGENT PATTERN CHECKLIST');
      ensureSpace(ctx, 14);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(55, 65, 81);
      const checklist =
        '1. Circle or underline each target letter carefully.   2. Double-check word spacing.   3. Read your decoded phrase aloud to confirm!';
      const lines = doc.splitTextToSize(checklist, contentW);
      doc.text(lines, MARGIN, ctx.y);
      ctx.y += lines.length * 4.5 + 4;
      break;
    }
  }
}

function renderAnswerKeyBody(ctx: LayoutCtx): void {
  const { doc, contentW, puzzle } = ctx;
  drawSectionLabel(ctx, 'VERIFIED SOLUTION');

  doc.setFont('courier', 'bold');
  doc.setFontSize(14);
  const ansLines = doc.splitTextToSize(puzzle.normalizedAnswer, contentW - 10);
  const boxH = ansLines.length * 7 + 10;
  ensureSpace(ctx, boxH + 6);

  doc.setFillColor(243, 244, 246);
  doc.setDrawColor(17, 24, 39);
  doc.setLineWidth(0.5);
  doc.rect(MARGIN, ctx.y, contentW, boxH, 'FD');
  doc.setTextColor(15, 23, 42);
  doc.text(ansLines, MARGIN + 5, ctx.y + 8.5);
  logText(ctx, puzzle.normalizedAnswer);
  ctx.y += boxH + 7;

  // Verification proof
  drawSectionLabel(ctx, 'ENGINE VERIFICATION & DECODING PROOF');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  const proofLines = doc.splitTextToSize(puzzle.verificationProof, contentW);
  ensureSpace(ctx, proofLines.length * 5 + 6);
  doc.setTextColor(31, 41, 55);
  doc.text(proofLines, MARGIN, ctx.y);
  logText(ctx, puzzle.verificationProof);
  ctx.y += proofLines.length * 5 + 6;

  // Include encoded puzzle & reference for instructor checking
  renderEncodedPuzzle(ctx);

  if (puzzle.payload.kind === 'hidden' && puzzle.payload.mode === 'clue_sequence' && puzzle.payload.clueItems) {
    drawSectionLabel(ctx, 'CLUE-BY-CLUE BREAKDOWN');
    for (const item of puzzle.payload.clueItems) {
      ensureSpace(ctx, 6);
      const line = `Clue #${item.clueNumber}: "${item.sourceWord}" [pos ${item.position}] = ${item.extractedChar}`;
      doc.setFont('courier', 'normal');
      doc.setFontSize(9.5);
      doc.text(line, MARGIN + 2, ctx.y + 4);
      logText(ctx, line);
      ctx.y += 5.5;
    }
    ctx.y += 4;
  } else {
    // Also include reference key on answer key PDF for teacher convenience
    const prevRef = puzzle.includeReference;
    puzzle.includeReference = true;
    renderReferenceChart(ctx);
    puzzle.includeReference = prevRef;
  }
}

function buildPdf(
  puzzle: GeneratedPuzzle,
  options: PdfExportOptions,
  isAnswerKey: boolean
): PdfGenerationResult {
  const dims = PAPER_DIMS[options.paperSize];
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: [dims.width, dims.height],
  });

  const ctx: LayoutCtx = {
    doc,
    pageW: dims.width,
    pageH: dims.height,
    contentW: dims.width - MARGIN * 2,
    y: MARGIN,
    textLog: [],
    puzzle,
    options,
    isAnswerKey,
  };

  drawHeader(ctx);

  if (isAnswerKey) {
    renderAnswerKeyBody(ctx);
  } else {
    renderEncodedPuzzle(ctx);
    renderStudentAnswerBoxes(ctx);
    renderReferenceChart(ctx);
  }

  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    drawFooter(ctx, p);
  }

  const slug = puzzle.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40) || 'codebreak-puzzle';
  const suffix = isAnswerKey ? 'answer-key' : 'worksheet';
  const filename = `${slug}-${puzzle.missionCode.toLowerCase()}-${suffix}-${options.paperSize}.pdf`;

  return {
    doc,
    filename,
    pageCount: totalPages,
    extractedTextForVerification: ctx.textLog.join('\n'),
  };
}

export function createWorksheetPdf(
  puzzle: GeneratedPuzzle,
  options: PdfExportOptions
): PdfGenerationResult {
  return buildPdf(puzzle, options, false);
}

export function createAnswerKeyPdf(
  puzzle: GeneratedPuzzle,
  options: PdfExportOptions
): PdfGenerationResult {
  return buildPdf(puzzle, options, true);
}

export function triggerPdfDownload(result: PdfGenerationResult): void {
  result.doc.save(result.filename);
}
