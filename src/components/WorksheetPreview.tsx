import React from 'react';
import { CheckCircle2, FileKey, ShieldCheck } from 'lucide-react';
import { AnswerBlankCell, GeneratedPuzzle, PaperSize } from '../types/puzzle';
import { MorsePatternView } from './MorsePatternView';
import { SymbolSvg } from './SymbolSvg';

interface WorksheetPreviewProps {
  puzzle: GeneratedPuzzle;
  mode: 'worksheet' | 'answer_key';
  paperSize: PaperSize;
  organizationName?: string;
  includeMissionHeader?: boolean;
}

function groupBlanksByWord(blanks: AnswerBlankCell[]): AnswerBlankCell[][] {
  const words: AnswerBlankCell[][] = [];
  let cur: AnswerBlankCell[] = [];
  for (const b of blanks) {
    if (b.kind === 'space') {
      if (cur.length > 0) {
        words.push(cur);
        cur = [];
      }
    } else {
      cur.push(b);
    }
  }
  if (cur.length > 0) words.push(cur);
  return words;
}

export const WorksheetPreview: React.FC<WorksheetPreviewProps> = ({
  puzzle,
  mode,
  paperSize,
  organizationName,
  includeMissionHeader = true,
}) => {
  const isAnswerKey = mode === 'answer_key';
  const blankWords = groupBlanksByWord(puzzle.answerBlanks);

  const renderEncodedContent = () => {
    const p = puzzle.payload;
    switch (p.kind) {
      case 'caesar':
        return (
          <div className="rounded-lg border-2 border-slate-800 bg-white p-4 font-mono text-base sm:text-lg font-bold tracking-wider text-slate-900 break-words leading-relaxed">
            {p.encodedText}
          </div>
        );

      case 'symbol': {
        const wordGroups: typeof p.tokens[] = [];
        let cur: typeof p.tokens = [];
        for (const tok of p.tokens) {
          if (tok.kind === 'space') {
            if (cur.length > 0) {
              wordGroups.push(cur);
              cur = [];
            }
          } else {
            cur.push(tok);
          }
        }
        if (cur.length > 0) wordGroups.push(cur);

        return (
          <div className="rounded-lg border-2 border-slate-800 bg-white p-4 flex flex-wrap gap-x-5 gap-y-3 items-center">
            {wordGroups.map((word, wIdx) => (
              <div key={wIdx} className="inline-flex flex-wrap items-center gap-1.5">
                {word.map((tok, tIdx) =>
                  tok.kind === 'symbol' && tok.symbolId ? (
                    <span
                      key={tIdx}
                      className="inline-flex items-center justify-center w-8 h-8 rounded border border-slate-300 bg-slate-50 text-slate-900"
                      title="Encrypted symbol"
                    >
                      <SymbolSvg symbolId={tok.symbolId} className="w-5 h-5" />
                    </span>
                  ) : (
                    <span key={tIdx} className="font-bold text-lg text-slate-900 px-0.5">
                      {tok.text}
                    </span>
                  )
                )}
              </div>
            ))}
          </div>
        );
      }

      case 'number':
        return (
          <div className="rounded-lg border-2 border-slate-800 bg-white p-4 font-mono text-sm sm:text-base font-bold tracking-wide text-slate-900 leading-relaxed break-words">
            {p.encodedSequence}
          </div>
        );

      case 'morse':
        return (
          <div className="rounded-lg border-2 border-slate-800 bg-white p-4 flex flex-wrap items-center gap-2">
            {p.tokens.map((tok, idx) => {
              if (tok.kind === 'word_sep') {
                return (
                  <span
                    key={idx}
                    className="px-2 font-mono font-bold text-slate-500 text-base select-none"
                  >
                    {p.showWordSlashes ? '/' : '   '}
                  </span>
                );
              }
              if (tok.kind === 'punct') {
                return (
                  <span key={idx} className="font-bold text-base text-slate-900 px-1">
                    {tok.sourceChar}
                  </span>
                );
              }
              return (
                <span
                  key={idx}
                  className="inline-flex items-center justify-center px-2 py-1.5 rounded border border-slate-300 bg-slate-50"
                >
                  <MorsePatternView pattern={tok.pattern || ''} />
                </span>
              );
            })}
          </div>
        );

      case 'grid':
        return (
          <div className="rounded-lg border-2 border-slate-800 bg-white p-4 font-mono text-sm sm:text-base font-bold tracking-wide text-slate-900 leading-relaxed break-words">
            {p.encodedString}
          </div>
        );

      case 'hidden':
        if (p.mode === 'every_nth' && p.streamBlocks) {
          return (
            <div className="rounded-lg border-2 border-slate-800 bg-white p-4 font-mono text-sm sm:text-base font-bold tracking-widest text-slate-900 flex flex-wrap gap-3">
              {p.streamBlocks.map((block, idx) => (
                <span
                  key={idx}
                  className="px-2 py-1 rounded bg-slate-50 border border-slate-200"
                >
                  {block}
                </span>
              ))}
            </div>
          );
        }
        if (p.mode === 'word_positions' && p.wordPositionItems) {
          return (
            <div className="rounded-lg border-2 border-slate-800 bg-white p-4 grid grid-cols-2 sm:grid-cols-3 gap-2.5 font-mono text-sm">
              {p.wordPositionItems.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between px-2.5 py-1.5 rounded border border-slate-200 bg-slate-50"
                >
                  <span className="font-bold text-slate-900">
                    {idx + 1}. {item.word}
                  </span>
                  {puzzle.difficulty === 'HARD' && (
                    <span className="text-xs font-bold text-electric-700 bg-electric-500/10 px-1.5 py-0.5 rounded">
                      [{item.position}]
                    </span>
                  )}
                </div>
              ))}
            </div>
          );
        }
        if (p.mode === 'clue_sequence' && p.clueItems) {
          return (
            <div className="rounded-lg border-2 border-slate-800 bg-white p-4 space-y-2 text-sm">
              {p.clueItems.map((clue) => (
                <React.Fragment key={clue.clueNumber}>
                  <div className="flex items-center justify-between gap-3 py-1 border-b border-slate-100 last:border-b-0">
                    <span className="text-slate-800">
                      <span className="font-mono font-bold mr-1.5">#{clue.clueNumber}</span>
                      Take letter <strong>#{clue.position}</strong> from{' '}
                      <span className="font-mono font-bold">"{clue.sourceWord}"</span>
                    </span>
                    <span className="font-mono text-slate-500 shrink-0">[ ___ ]</span>
                  </div>
                  {clue.wordBreakAfter && (
                    <div className="text-[11px] font-mono uppercase tracking-widest text-slate-400 py-0.5">
                      — End of Word —
                    </div>
                  )}
                </React.Fragment>
              ))}
            </div>
          );
        }
        if (p.mode === 'word_group' && p.wordGroups) {
          return (
            <div className="rounded-lg border-2 border-slate-800 bg-white p-4 space-y-3 text-sm">
              {p.wordGroups.map((group) => (
                <div
                  key={group.groupIndex}
                  className="rounded border border-slate-200 bg-slate-50 p-3"
                >
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    Word {group.groupIndex} • Take letter #{group.position} from each word
                  </div>
                  <div className="flex flex-wrap gap-2 font-mono font-bold text-slate-900">
                    {group.words.map((w, wIdx) => (
                      <span
                        key={wIdx}
                        className="px-2 py-0.5 bg-white border border-slate-300 rounded"
                      >
                        {w}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          );
        }
        return null;
    }
  };

  const renderReference = (forceShow = false) => {
    if (!puzzle.includeReference && !forceShow) return null;
    const p = puzzle.payload;

    switch (p.kind) {
      case 'caesar':
        return (
          <div className="mt-6">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 border-b border-slate-400 pb-1 mb-2.5">
              Decoder Reference — Shift +{p.shift}
            </h4>
            <div className="grid grid-cols-13 gap-0.5 text-center font-mono text-[11px]">
              {p.alphabetMap.slice(0, 13).map((pair) => (
                <div key={pair.plain} className="border border-slate-400">
                  <div className="bg-slate-200 font-bold py-0.5">{pair.cipher}</div>
                  <div className="bg-white py-0.5">{pair.plain}</div>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-13 gap-0.5 text-center font-mono text-[11px] mt-1.5">
              {p.alphabetMap.slice(13).map((pair) => (
                <div key={pair.plain} className="border border-slate-400">
                  <div className="bg-slate-200 font-bold py-0.5">{pair.cipher}</div>
                  <div className="bg-white py-0.5">{pair.plain}</div>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-slate-500 mt-1.5 italic">
              Top row = Cipher Letter • Bottom row = Decoded Plain Letter
            </p>
          </div>
        );

      case 'symbol':
        return (
          <div className="mt-6">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 border-b border-slate-400 pb-1 mb-2.5">
              Symbol Decoder Key
            </h4>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
              {p.keyEntries.map((entry) => (
                <div
                  key={entry.letter}
                  className="flex items-center justify-center gap-2 border border-slate-300 rounded px-2 py-1.5 bg-white"
                >
                  <SymbolSvg symbolId={entry.symbolId} className="w-4 h-4 text-slate-900" />
                  <span className="font-mono text-xs font-bold text-slate-900">
                    = {entry.letter}
                  </span>
                </div>
              ))}
            </div>
          </div>
        );

      case 'number':
        return (
          <div className="mt-6">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 border-b border-slate-400 pb-1 mb-2.5">
              Number Code Reference Chart
            </h4>
            <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5 font-mono text-xs">
              {p.chartEntries.map((entry) => (
                <div
                  key={entry.letter}
                  className="border border-slate-300 rounded px-2 py-1 text-center bg-white font-semibold text-slate-900"
                >
                  {entry.letter} = {entry.code}
                </div>
              ))}
            </div>
          </div>
        );

      case 'morse':
        return (
          <div className="mt-6">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 border-b border-slate-400 pb-1 mb-2.5">
              International Morse Code Chart
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {p.chartEntries.map((entry) => (
                <div
                  key={entry.char}
                  className="flex items-center gap-2.5 border border-slate-300 rounded px-2.5 py-1 bg-white"
                >
                  <span className="font-mono font-bold text-xs text-slate-900 w-4">
                    {entry.char}
                  </span>
                  <MorsePatternView pattern={entry.pattern} compact />
                </div>
              ))}
            </div>
          </div>
        );

      case 'grid':
        return (
          <div className="mt-6">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 border-b border-slate-400 pb-1 mb-2.5">
              5×5 Cipher Grid (Row × Column)
            </h4>
            <div className="inline-block border border-slate-500 rounded overflow-hidden">
              <table className="border-collapse font-mono text-xs sm:text-sm">
                <thead>
                  <tr className="bg-slate-200">
                    <th className="w-10 h-8 border border-slate-400 text-slate-600">R\C</th>
                    {[1, 2, 3, 4, 5].map((c) => (
                      <th key={c} className="w-11 h-8 border border-slate-400 font-bold text-slate-900">
                        C{c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {p.grid.map((row, rIdx) => (
                    <tr key={rIdx}>
                      <th className="h-9 bg-slate-200 border border-slate-400 font-bold text-slate-900">
                        R{rIdx + 1}
                      </th>
                      {row.map((cell, cIdx) => (
                        <td
                          key={cIdx}
                          className="h-9 border border-slate-400 text-center font-bold text-slate-900 bg-white"
                        >
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-[11px] text-slate-500 mt-1.5 italic">{p.ijNote}</p>
          </div>
        );

      case 'hidden':
        return (
          <div className="mt-6 rounded border border-slate-300 bg-slate-50 p-3 text-xs text-slate-700">
            <strong>Agent Pattern Checklist:</strong> Circle each extracted letter in order, keep track of word breaks, and verify your decoded phrase makes sense!
          </div>
        );
    }
  };

  return (
    <div className="bg-white rounded-xl border border-slate-300 shadow-card overflow-hidden">
      {/* Paper Sheet Header Strip */}
      <div className="bg-slate-50 border-b border-slate-200 px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <div className="flex items-center gap-2">
          <span className="font-mono font-semibold text-navy-900">
            {isAnswerKey ? 'OFFICIAL ANSWER KEY' : 'PRINTABLE WORKSHEET PREVIEW'}
          </span>
          <span>•</span>
          <span>{paperSize === 'a4' ? 'A4 (210 × 297 mm)' : 'US Letter (8.5 × 11 in)'}</span>
        </div>
        <div className="flex items-center gap-1.5 text-emerald-700 font-medium">
          <ShieldCheck className="w-4 h-4" />
          <span>{puzzle.verified ? 'Deterministic Answer Verified' : 'Pending'}</span>
        </div>
      </div>

      {/* Simulated Printable Monochrome Sheet */}
      <div className="p-5 sm:p-8 bg-white text-slate-900">
        <div className="border border-slate-800 bg-slate-100 px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs font-bold tracking-wider uppercase">
          <span>
            CODEBREAK LAB | {isAnswerKey ? 'OFFICIAL ANSWER KEY' : 'SECRET AGENT WORKSHEET'}
          </span>
          <span className="font-mono">
            {puzzle.missionCode} • {puzzle.difficulty}
          </span>
        </div>

        {!isAnswerKey && includeMissionHeader && (
          <div className="mt-4 flex flex-wrap justify-between gap-4 text-xs text-slate-700">
            <div>Agent Name: ______________________________</div>
            <div>Date: _________________</div>
          </div>
        )}

        <div className="mt-4">
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-950">
            {puzzle.title}
          </h2>
          {organizationName?.trim() && (
            <p className="text-xs text-slate-500 mt-0.5">
              Prepared by: {organizationName.trim()}
            </p>
          )}
        </div>

        <div className="mt-4 rounded border border-slate-400 bg-slate-50 p-3.5 text-sm">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
            Mission Briefing
          </div>
          <p className="text-slate-800 leading-relaxed">{puzzle.instructions}</p>
          {puzzle.hintText && (
            <p className="text-xs text-slate-600 italic mt-1.5">{puzzle.hintText}</p>
          )}
        </div>

        {isAnswerKey ? (
          <div className="mt-6 space-y-5">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-800 border-b border-slate-400 pb-1 mb-2.5">
                <FileKey className="w-4 h-4 text-electric-600" />
                <span>Verified Solution</span>
              </div>
              <div className="rounded-lg border-2 border-navy-900 bg-emerald-50/60 p-4 font-mono text-lg sm:text-xl font-extrabold tracking-wider text-navy-900 break-words">
                {puzzle.normalizedAnswer}
              </div>
            </div>

            <div className="rounded-lg border border-slate-300 bg-slate-50 p-3.5 text-xs text-slate-700">
              <div className="flex items-center gap-1.5 font-bold text-emerald-800 mb-1">
                <CheckCircle2 className="w-4 h-4" />
                <span>Verification Proof</span>
              </div>
              <p>{puzzle.verificationProof}</p>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 border-b border-slate-400 pb-1 mb-2.5">
                Encrypted Transmission Reference
              </h4>
              {renderEncodedContent()}
            </div>

            {renderReference(true)}
          </div>
        ) : (
          <>
            <div className="mt-6">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 border-b border-slate-400 pb-1 mb-3">
                Encrypted Transmission
              </h4>
              {renderEncodedContent()}
            </div>

            <div className="mt-6">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 border-b border-slate-400 pb-1 mb-3">
                Decoded Message (Write Your Answer)
              </h4>
              <div className="flex flex-wrap gap-x-5 gap-y-3 items-center">
                {blankWords.map((word, wIdx) => (
                  <div key={wIdx} className="inline-flex flex-wrap items-center gap-1">
                    {word.map((cell, cIdx) =>
                      cell.kind === 'letter' ? (
                        <div
                          key={cIdx}
                          className="w-7 h-8 border border-slate-700 rounded-sm flex items-center justify-center font-mono font-bold text-sm text-slate-500 bg-white"
                        >
                          {cell.prefill ?? ''}
                        </div>
                      ) : (
                        <span key={cIdx} className="font-bold text-base text-slate-900 px-0.5">
                          {cell.value}
                        </span>
                      )
                    )}
                  </div>
                ))}
              </div>
            </div>

            {renderReference(false)}
          </>
        )}
      </div>
    </div>
  );
};
