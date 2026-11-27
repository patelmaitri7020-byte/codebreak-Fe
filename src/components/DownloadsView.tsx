import React from 'react';
import { FileDown, FileKey, History, Info } from 'lucide-react';
import { ENGINE_CATALOG } from '../engines';
import { MonthlyUsageState } from '../storage/usageTracker';
import { DownloadRecord, PaperSize, SavedCreation } from '../types/puzzle';
import { EngineIcon } from './EngineIcon';
import { UsageMeter } from './UsageMeter';

interface DownloadsViewProps {
  usage: MonthlyUsageState;
  history: DownloadRecord[];
  creations: SavedCreation[];
  isAuthenticated: boolean;
  emailVerified: boolean;
  onSignInClick: () => void;
  onRedownload: (
    creation: SavedCreation,
    exportType: 'worksheet' | 'answer_key',
    paperSize: PaperSize
  ) => void;
  onGoToLab: () => void;
}

export const DownloadsView: React.FC<DownloadsViewProps> = ({
  usage,
  history,
  creations,
  isAuthenticated,
  emailVerified,
  onSignInClick,
  onRedownload,
  onGoToLab,
}) => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-navy-900">Downloads & Usage</h1>
        <p className="text-sm text-slate-500">
          Track monthly Starter Edition PDF exports and re-download printable worksheets.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 space-y-4">
          <UsageMeter
            usage={usage}
            isAuthenticated={isAuthenticated}
            emailVerified={emailVerified}
            onSignInClick={onSignInClick}
          />

          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-card space-y-2.5 text-xs text-slate-600">
            <div className="flex items-center gap-2 font-bold text-navy-900 text-sm">
              <Info className="w-4 h-4 text-electric-600" />
              <span>Export Counting & Security</span>
            </div>
            <p className="leading-relaxed">
              Only completed PDF file exports increment your monthly counter. Failed generations or blocked quota attempts are never counted.
            </p>
            <p className="leading-relaxed text-slate-500">
              Usage is enforced atomically in PostgreSQL per authenticated account and resets automatically at the start of each calendar month.
            </p>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 shadow-card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-electric-600" />
              <h2 className="text-sm font-bold uppercase tracking-wider text-navy-900">
                Recent PDF Export Log ({history.length})
              </h2>
            </div>
          </div>

          {history.length === 0 ? (
            <div className="p-8 text-center">
              <FileDown className="w-8 h-8 text-slate-400 mx-auto" />
              <h3 className="mt-3 text-sm font-bold text-navy-900">
                No PDF exports recorded yet
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Generate a puzzle in the Puzzle Lab and download a Student Worksheet or Answer Key PDF.
              </p>
              <button
                type="button"
                onClick={onGoToLab}
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-navy-900 hover:bg-electric-600 text-white text-xs font-semibold px-4 py-2 transition-colors"
              >
                Open Puzzle Lab
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {history.map((rec) => {
                const eng = ENGINE_CATALOG.find((e) => e.id === rec.engine);
                const linkedCreation = creations.find(
                  (c) => c.id === rec.puzzleId || c.missionCode === rec.missionCode
                );

                return (
                  <div
                    key={rec.id}
                    className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-slate-100 text-navy-900 flex items-center justify-center shrink-0">
                        <EngineIcon engine={rec.engine} className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-navy-900 truncate">
                            {rec.title}
                          </span>
                          <span
                            className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded uppercase ${
                              rec.exportType === 'answer_key'
                                ? 'bg-amber-100 text-amber-900'
                                : 'bg-electric-500/10 text-electric-700'
                            }`}
                          >
                            {rec.exportType === 'answer_key' ? 'Answer Key' : 'Worksheet'}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {rec.missionCode} • {eng?.name} •{' '}
                          {rec.paperSize === 'a4' ? 'A4' : 'US Letter'} •{' '}
                          {new Date(rec.downloadedAt).toLocaleString()}
                        </div>
                      </div>
                    </div>

                    {linkedCreation ? (
                      <button
                        type="button"
                        onClick={() =>
                          onRedownload(linkedCreation, rec.exportType, rec.paperSize)
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 hover:border-electric-500 px-3 py-1.5 text-xs font-semibold text-navy-900 transition-colors"
                      >
                        {rec.exportType === 'answer_key' ? (
                          <FileKey className="w-3.5 h-3.5 text-signal-600" />
                        ) : (
                          <FileDown className="w-3.5 h-3.5 text-electric-600" />
                        )}
                        <span>Download Again</span>
                      </button>
                    ) : (
                      <span className="text-[11px] text-slate-400 italic">
                        Not saved in Creations
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
