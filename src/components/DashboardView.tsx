import React from 'react';
import {
  ArrowRight,
  Clock,
  FileDown,
  FolderOpen,
  PlusCircle,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { ENGINE_CATALOG } from '../engines';
import { MonthlyUsageState } from '../storage/usageTracker';
import { EngineId, SavedCreation } from '../types/puzzle';
import { EngineIcon } from './EngineIcon';
import { UsageMeter } from './UsageMeter';

interface DashboardViewProps {
  usage: MonthlyUsageState;
  creations: SavedCreation[];
  isAuthenticated: boolean;
  emailVerified: boolean;
  onSignInClick: () => void;
  onCreateNew: (engine?: EngineId) => void;
  onOpenCreation: (creation: SavedCreation) => void;
  onDownloadWorksheet: (creation: SavedCreation) => void;
  onDeleteCreation: (id: string) => void;
  onViewAllCreations: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  usage,
  creations,
  isAuthenticated,
  emailVerified,
  onSignInClick,
  onCreateNew,
  onOpenCreation,
  onDownloadWorksheet,
  onDeleteCreation,
  onViewAllCreations,
}) => {
  const recent = creations.slice(0, 4);

  return (
    <div className="space-y-8">
      {/* Classified Hero Banner */}
      <section className="dark-lab-grid rounded-2xl border border-navy-700/80 p-6 sm:p-8 text-white shadow-elevated relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-electric-500/15 border border-electric-400/30 px-3 py-1 text-xs font-mono uppercase tracking-widest text-electric-400">
              <ShieldCheck className="w-3.5 h-3.5 text-signal-400" />
              <span>Clearance Level: Creator HQ • Starter Edition</span>
            </div>
            <h1 className="mt-4 text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight">
              WELCOME TO CODEBREAK LAB
            </h1>
            <p className="mt-2 text-base sm:text-lg text-slate-300">
              Your secret-code creation headquarters.
            </p>
            <p className="mt-2 text-xs sm:text-sm text-slate-400 max-w-xl">
              Crack Secret Codes. Complete Impossible Missions. Build verified, print-ready secret code worksheets and separate answer keys for classrooms, activity books, and printable packs.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onCreateNew('caesar')}
                className="inline-flex items-center gap-2 rounded-xl bg-signal-400 hover:bg-signal-300 text-navy-950 font-bold px-5 py-3 text-sm tracking-wide shadow-md transition-colors"
              >
                <PlusCircle className="w-4 h-4" />
                <span>CREATE NEW PUZZLE</span>
              </button>
              <button
                type="button"
                onClick={onViewAllCreations}
                className="inline-flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-semibold px-4 py-3 text-sm transition-colors"
              >
                <FolderOpen className="w-4 h-4 text-electric-400" />
                <span>My Creations ({creations.length})</span>
              </button>
            </div>
          </div>

          <div className="w-full lg:w-80 shrink-0">
            <UsageMeter
              usage={usage}
              compact
              isAuthenticated={isAuthenticated}
              emailVerified={emailVerified}
              onSignInClick={onSignInClick}
            />
          </div>
        </div>
      </section>

      {/* Six Puzzle Generator Cards */}
      <section>
        <div className="flex flex-wrap items-end justify-between gap-2 mb-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono font-semibold uppercase tracking-widest text-electric-600">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Deterministic Cipher Engines</span>
            </div>
            <h2 className="text-xl font-bold text-navy-900 mt-0.5">
              Select a Secret-Code Generator
            </h2>
          </div>
          <span className="text-xs text-slate-500">
            All 6 engines include verified answers & printable PDF export
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {ENGINE_CATALOG.map((engine) => (
            <div
              key={engine.id}
              className="group bg-white rounded-xl border border-slate-200 p-5 shadow-card hover:shadow-elevated hover:border-electric-500/50 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <div className="w-11 h-11 rounded-xl bg-navy-900 text-electric-400 group-hover:bg-electric-600 group-hover:text-white transition-colors flex items-center justify-center">
                    <EngineIcon engine={engine.id} className="w-6 h-6" />
                  </div>
                  <span className="text-[11px] font-mono font-bold tracking-widest text-slate-500 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded">
                    {engine.code}
                  </span>
                </div>

                <h3 className="mt-4 text-base font-bold text-navy-900">
                  {engine.name}
                </h3>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                  {engine.shortDesc}
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-slate-400">
                  {engine.ageNote}
                </span>
                <button
                  type="button"
                  onClick={() => onCreateNew(engine.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 hover:bg-electric-600 text-white text-xs font-semibold px-3.5 py-2 transition-colors"
                >
                  <span>Create Puzzle</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Recent Projects */}
      <section>
        <div className="flex items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-lg font-bold text-navy-900">Recent Creations</h2>
            <p className="text-xs text-slate-500">
              Quick access to your saved missions and worksheets.
            </p>
          </div>
          {creations.length > 0 && (
            <button
              type="button"
              onClick={onViewAllCreations}
              className="text-xs font-semibold text-electric-600 hover:text-electric-700 inline-flex items-center gap-1"
            >
              <span>View all ({creations.length})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {recent.length === 0 ? (
          <div className="bg-white rounded-xl border border-dashed border-slate-300 p-8 text-center">
            <Clock className="w-8 h-8 text-slate-400 mx-auto" />
            <h3 className="mt-3 text-sm font-bold text-navy-900">
              No saved missions yet
            </h3>
            <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
              Launch any puzzle generator above to create, verify, and save your first printable secret-code worksheet.
            </p>
            <button
              type="button"
              onClick={() => onCreateNew('caesar')}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-electric-600 hover:bg-electric-700 text-white text-xs font-semibold px-4 py-2 transition-colors"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Create First Puzzle</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {recent.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-xl border border-slate-200 p-4 shadow-card flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-slate-100 text-navy-900 flex items-center justify-center shrink-0">
                    <EngineIcon engine={item.engine} className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono font-bold text-electric-600 bg-electric-500/10 px-1.5 py-0.5 rounded">
                        {item.missionCode}
                      </span>
                      <span className="text-[10px] font-mono font-semibold text-slate-500">
                        {item.difficulty}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-navy-900 truncate mt-0.5">
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-400">
                      Updated {new Date(item.updatedAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenCreation(item)}
                    className="rounded-lg border border-slate-200 hover:border-electric-500 text-navy-900 text-xs font-semibold px-2.5 py-1.5 transition-colors"
                  >
                    Open
                  </button>
                  <button
                    type="button"
                    onClick={() => onDownloadWorksheet(item)}
                    title="Download Worksheet PDF"
                    className="rounded-lg bg-navy-900 hover:bg-electric-600 text-white p-1.5 transition-colors"
                  >
                    <FileDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteCreation(item.id)}
                    title="Delete Creation"
                    className="rounded-lg border border-slate-200 hover:border-red-300 hover:bg-red-50 text-slate-500 hover:text-red-600 p-1.5 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
