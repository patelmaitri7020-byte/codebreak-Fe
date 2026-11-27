import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FlaskConical,
  FolderOpen,
  LayoutDashboard,
  Menu,
  Settings,
  ShieldAlert,
  X,
} from 'lucide-react';
import {
  createAnswerKeyPdf,
  createWorksheetPdf,
  triggerPdfDownload,
} from './pdf/pdfGenerator';
import { puzzleRepository } from './storage/repository';
import { loadSettings, saveSettings } from './storage/settings';
import {
  canExportPdf,
  getDownloadHistory,
  getMonthlyUsageState,
  MonthlyUsageState,
  recordSuccessfulExport,
  resetLocalUsagePrototype,
} from './storage/usageTracker';
import {
  AppSettings,
  DownloadRecord,
  EngineId,
  GeneratedPuzzle,
  NavSection,
  PaperSize,
  SavedCreation,
} from './types/puzzle';
import { BrandLogoMark } from './components/EngineIcon';
import { DashboardView } from './components/DashboardView';
import { PuzzleLabView } from './components/PuzzleLabView';
import { MyCreationsView } from './components/MyCreationsView';
import { DownloadsView } from './components/DownloadsView';
import { SettingsView } from './components/SettingsView';

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'lab', label: 'Puzzle Lab', icon: FlaskConical },
  { id: 'creations', label: 'My Creations', icon: FolderOpen },
  { id: 'downloads', label: 'Downloads', icon: Download },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function App() {
  const [activeNav, setActiveNav] = useState<NavSection>('dashboard');
  const [selectedEngine, setSelectedEngine] = useState<EngineId>('caesar');
  const [loadedPuzzle, setLoadedPuzzle] = useState<GeneratedPuzzle | null>(null);
  const [creations, setCreations] = useState<SavedCreation[]>(() =>
    puzzleRepository.list()
  );
  const [usage, setUsage] = useState<MonthlyUsageState>(() =>
    getMonthlyUsageState()
  );
  const [history, setHistory] = useState<DownloadRecord[]>(() =>
    getDownloadHistory()
  );
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [limitModalOpen, setLimitModalOpen] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const navigateToLab = (engine: EngineId = 'caesar', existing?: GeneratedPuzzle) => {
    setSelectedEngine(engine);
    setLoadedPuzzle(existing ?? null);
    setActiveNav('lab');
    setMobileMenuOpen(false);
  };

  const handleSavePuzzle = (puzzle: GeneratedPuzzle, paperSize: PaperSize) => {
    puzzleRepository.save(puzzle, paperSize);
    setCreations(puzzleRepository.list());
    showToast(`Saved "${puzzle.title}" (${puzzle.missionCode}) to My Creations.`);
  };

  const handleRenameCreation = (id: string, newTitle: string) => {
    puzzleRepository.rename(id, newTitle);
    setCreations(puzzleRepository.list());
    showToast('Mission title updated.');
  };

  const handleDeleteCreation = (id: string) => {
    puzzleRepository.remove(id);
    setCreations(puzzleRepository.list());
    showToast('Creation deleted.');
  };

  const handleExportPdf = (
    puzzle: GeneratedPuzzle,
    type: 'worksheet' | 'answer_key',
    paperSize: PaperSize
  ) => {
    if (!canExportPdf()) {
      setLimitModalOpen(true);
      return;
    }

    try {
      const pdfOptions = {
        paperSize,
        organizationName: settings.organizationName,
        includeMissionHeader: settings.includeMissionHeader,
      };
      const result =
        type === 'answer_key'
          ? createAnswerKeyPdf(puzzle, pdfOptions)
          : createWorksheetPdf(puzzle, pdfOptions);

      triggerPdfDownload(result);

      const nextUsage = recordSuccessfulExport({
        puzzleId: puzzle.id,
        title: puzzle.title,
        missionCode: puzzle.missionCode,
        engine: puzzle.engine,
        exportType: type,
        paperSize,
      });

      setUsage(nextUsage);
      setHistory(getDownloadHistory());
      showToast(
        `Downloaded ${result.filename} (${nextUsage.remaining}/${nextUsage.limit} left this month).`
      );
    } catch (err) {
      showToast(
        err instanceof Error
          ? `PDF export failed: ${err.message}`
          : 'PDF export failed.'
      );
    }
  };

  const handleSaveSettings = (next: AppSettings) => {
    setSettings(next);
    saveSettings(next);
    showToast('Preferences updated.');
  };

  const handleImportCreations = (items: SavedCreation[]) => {
    puzzleRepository.replaceAll(items);
    setCreations(puzzleRepository.list());
    showToast(`Imported ${items.length} saved creations.`);
  };

  const handleResetUsage = () => {
    resetLocalUsagePrototype();
    setUsage(getMonthlyUsageState());
    setHistory(getDownloadHistory());
    showToast('Local monthly download counter reset to 0/30.');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-100 lab-grid-bg">
      {/* Top Intelligence HQ Header */}
      <header className="sticky top-0 z-40 bg-navy-950 text-white border-b border-navy-700/80 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => {
              setActiveNav('dashboard');
              setMobileMenuOpen(false);
            }}
            className="flex items-center gap-3 text-left group"
          >
            <BrandLogoMark className="w-9 h-9 shrink-0" />
            <div>
              <div className="text-sm sm:text-base font-extrabold tracking-wider leading-none flex items-center gap-2">
                <span>CODEBREAK LAB</span>
                <span className="hidden sm:inline-block text-[10px] font-mono font-bold uppercase px-1.5 py-0.5 rounded bg-electric-600/30 text-electric-400 border border-electric-500/30">
                  Starter
                </span>
              </div>
              <div className="text-[11px] text-slate-400 hidden sm:block mt-0.5">
                Crack Secret Codes. Complete Impossible Missions.
              </div>
            </div>
          </button>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1" aria-label="Main Navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveNav(item.id)}
                  className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-electric-600 text-white shadow-sm'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                  {item.id === 'creations' && creations.length > 0 && (
                    <span className="ml-0.5 text-[10px] font-mono bg-navy-900/80 text-signal-400 px-1.5 py-0.2 rounded">
                      {creations.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Usage Pill + Mobile Menu Button */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveNav('downloads')}
              className={`hidden sm:inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-mono font-bold border transition-colors ${
                usage.isLimitReached
                  ? 'bg-red-500/20 border-red-400/40 text-red-200'
                  : usage.isApproachingLimit
                  ? 'bg-signal-500/20 border-signal-400/40 text-signal-300'
                  : 'bg-navy-800 border-navy-600 text-slate-200 hover:border-electric-500'
              }`}
            >
              <Download className="w-3.5 h-3.5" />
              <span>
                {usage.remaining}/{usage.limit} PDFs
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden rounded-lg p-2 text-slate-300 hover:bg-white/10 hover:text-white"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <nav className="md:hidden border-t border-navy-800 bg-navy-900 px-4 py-3 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveNav(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-semibold ${
                    active
                      ? 'bg-electric-600 text-white'
                      : 'text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </span>
                  {item.id === 'downloads' && (
                    <span className="text-xs font-mono text-signal-400">
                      {usage.remaining}/{usage.limit}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {activeNav === 'dashboard' && (
          <DashboardView
            usage={usage}
            creations={creations}
            onCreateNew={(eng) => navigateToLab(eng ?? 'caesar')}
            onOpenCreation={(item) => navigateToLab(item.engine, item.puzzle)}
            onDownloadWorksheet={(item) =>
              handleExportPdf(item.puzzle, 'worksheet', item.paperSize)
            }
            onDeleteCreation={handleDeleteCreation}
            onViewAllCreations={() => setActiveNav('creations')}
          />
        )}

        {activeNav === 'lab' && (
          <PuzzleLabView
            initialEngine={selectedEngine}
            loadedPuzzle={loadedPuzzle}
            settings={settings}
            onSavePuzzle={handleSavePuzzle}
            onExportPdf={handleExportPdf}
          />
        )}

        {activeNav === 'creations' && (
          <MyCreationsView
            creations={creations}
            settings={settings}
            onCreateNew={() => navigateToLab('caesar')}
            onOpenInLab={(item) => navigateToLab(item.engine, item.puzzle)}
            onRename={handleRenameCreation}
            onDelete={handleDeleteCreation}
            onExportPdf={(item, type, size) =>
              handleExportPdf(item.puzzle, type, size)
            }
          />
        )}

        {activeNav === 'downloads' && (
          <DownloadsView
            usage={usage}
            history={history}
            creations={creations}
            onRedownload={(item, type, size) =>
              handleExportPdf(item.puzzle, type, size)
            }
            onGoToLab={() => navigateToLab('caesar')}
          />
        )}

        {activeNav === 'settings' && (
          <SettingsView
            settings={settings}
            creations={creations}
            onSaveSettings={handleSaveSettings}
            onImportCreations={handleImportCreations}
            onResetUsage={handleResetUsage}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white/80 py-4 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            <strong className="text-navy-900">CODEBREAK LAB</strong> — Secret Code Puzzle Creator (Starter Edition)
          </span>
          <span className="font-mono text-[11px]">
            100% Deterministic Browser Engines • Client-Side PDF Export
          </span>
        </div>
      </footer>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm rounded-xl bg-navy-900 text-white border border-electric-500/40 shadow-elevated px-4 py-3 flex items-center gap-2.5 text-xs font-medium">
          <CheckCircle2 className="w-4 h-4 text-signal-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Monthly Limit Reached Modal */}
      {limitModalOpen && (
        <div className="fixed inset-0 z-50 bg-navy-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-elevated max-w-md w-full p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="w-11 h-11 rounded-xl bg-red-100 text-red-600 flex items-center justify-center">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <button
                type="button"
                onClick={() => setLimitModalOpen(false)}
                className="text-slate-400 hover:text-navy-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <h3 className="text-lg font-extrabold text-navy-900">
                Monthly Starter Limit Reached
              </h3>
              <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                You have used all <strong>30 of 30</strong> monthly PDF exports included in the Starter Edition prototype ({usage.monthKey}).
              </p>
              <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                Future commercial tiers will provide higher or unlimited monthly PDF exports via authenticated server-side billing. You can continue creating, verifying, and saving puzzles in My Creations.
              </p>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setLimitModalOpen(false);
                  setActiveNav('downloads');
                }}
                className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-navy-900"
              >
                View Usage
              </button>
              <button
                type="button"
                onClick={() => setLimitModalOpen(false)}
                className="rounded-lg bg-navy-900 text-white px-4 py-2 text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
