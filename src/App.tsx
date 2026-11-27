import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  Download,
  FlaskConical,
  FolderOpen,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Settings,
  ShieldAlert,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import { useAuth } from './contexts/AuthContext';
import {
  createAnswerKeyPdf,
  createWorksheetPdf,
  triggerPdfDownload,
} from './pdf/pdfGenerator';
import {
  buildUsageState,
  consumeServerPdfCredit,
  deleteServerCreation,
  fetchServerCreations,
  fetchServerExportHistory,
  fetchServerMonthlyUsage,
  fetchServerSettings,
  migrateLocalCreationsToServer,
  renameServerCreation,
  upsertServerCreation,
  upsertServerSettings,
} from './services/supabaseData';
import { puzzleRepository } from './storage/repository';
import { loadSettings, saveSettings } from './storage/settings';
import { MonthlyUsageState, STARTER_MONTHLY_PDF_LIMIT } from './storage/usageTracker';
import {
  AppSettings,
  DownloadRecord,
  EngineId,
  GeneratedPuzzle,
  NavSection,
  PaperSize,
  SavedCreation,
} from './types/puzzle';
import { AccountProfileView } from './components/AccountProfileView';
import { AuthModal } from './components/AuthModal';
import { DashboardView } from './components/DashboardView';
import { DownloadsView } from './components/DownloadsView';
import { BrandLogoMark } from './components/EngineIcon';
import { MyCreationsView } from './components/MyCreationsView';
import { PuzzleLabView } from './components/PuzzleLabView';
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

function getDefaultVisitorUsage(): MonthlyUsageState {
  const now = new Date();
  const monthKey = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
  return buildUsageState(monthKey, 0, STARTER_MONTHLY_PDF_LIMIT);
}

export function App() {
  const { user, profile, emailVerified, openAuthScreen, signOut } = useAuth();

  const [activeNav, setActiveNav] = useState<NavSection>('dashboard');
  const [selectedEngine, setSelectedEngine] = useState<EngineId>('caesar');
  const [loadedPuzzle, setLoadedPuzzle] = useState<GeneratedPuzzle | null>(null);
  const [creations, setCreations] = useState<SavedCreation[]>(() =>
    puzzleRepository.list()
  );
  const [usage, setUsage] = useState<MonthlyUsageState>(() =>
    getDefaultVisitorUsage()
  );
  const [history, setHistory] = useState<DownloadRecord[]>([]);
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [limitModalOpen, setLimitModalOpen] = useState(false);

  const exportingRef = useRef(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const localCreationsCount = puzzleRepository.list().length;

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  // Close account dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target as Node)) {
        setAccountMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Load authenticated user's Supabase data (usage, creations, history, settings)
  const syncUserData = useCallback(async () => {
    if (!user) {
      setUsage(getDefaultVisitorUsage());
      setHistory([]);
      setCreations(puzzleRepository.list());
      setSettings(loadSettings());
      return;
    }

    try {
      // Preserve & migrate any existing localStorage creations into the user's account
      const localItems = puzzleRepository.list();
      if (localItems.length > 0) {
        await migrateLocalCreationsToServer(user.id, localItems);
      }

      const [usageRes, serverCreations, serverHistory, serverSettings] = await Promise.all([
        fetchServerMonthlyUsage(),
        fetchServerCreations(user.id),
        fetchServerExportHistory(user.id),
        fetchServerSettings(user.id),
      ]);

      setUsage(usageRes.usage);
      setCreations(serverCreations);
      setHistory(serverHistory);
      if (serverSettings) {
        setSettings(serverSettings);
      }
    } catch (err) {
      showToast(
        err instanceof Error
          ? `Could not sync account data: ${err.message}`
          : 'Could not sync account data.'
      );
    }
  }, [user, showToast]);

  useEffect(() => {
    syncUserData();
  }, [syncUserData]);

  const navigateToLab = (engine: EngineId = 'caesar', existing?: GeneratedPuzzle) => {
    setSelectedEngine(engine);
    setLoadedPuzzle(existing ?? null);
    setActiveNav('lab');
    setMobileMenuOpen(false);
  };

  const handleSavePuzzle = async (puzzle: GeneratedPuzzle, paperSize: PaperSize) => {
    if (!user) {
      puzzleRepository.save(puzzle, paperSize);
      setCreations(puzzleRepository.list());
      showToast(`Saved "${puzzle.title}" locally. Sign in anytime to sync across devices.`);
      return;
    }

    try {
      await upsertServerCreation(user.id, puzzle, paperSize);
      const updated = await fetchServerCreations(user.id);
      setCreations(updated);
      showToast(`Saved "${puzzle.title}" (${puzzle.missionCode}) to My Creations.`);
    } catch (err) {
      showToast(
        err instanceof Error ? `Save failed: ${err.message}` : 'Unable to save creation.'
      );
    }
  };

  const handleRenameCreation = async (id: string, newTitle: string) => {
    if (!user) {
      puzzleRepository.rename(id, newTitle);
      setCreations(puzzleRepository.list());
      showToast('Mission title updated.');
      return;
    }

    try {
      await renameServerCreation(user.id, id, newTitle);
      const updated = await fetchServerCreations(user.id);
      setCreations(updated);
      showToast('Mission title updated.');
    } catch (err) {
      showToast(
        err instanceof Error ? `Rename failed: ${err.message}` : 'Unable to rename creation.'
      );
    }
  };

  const handleDeleteCreation = async (id: string) => {
    if (!user) {
      puzzleRepository.remove(id);
      setCreations(puzzleRepository.list());
      showToast('Creation deleted.');
      return;
    }

    try {
      await deleteServerCreation(user.id, id);
      const updated = await fetchServerCreations(user.id);
      setCreations(updated);
      showToast('Creation deleted.');
    } catch (err) {
      showToast(
        err instanceof Error ? `Delete failed: ${err.message}` : 'Unable to delete creation.'
      );
    }
  };

  const handleExportPdf = async (
    puzzle: GeneratedPuzzle,
    type: 'worksheet' | 'answer_key',
    paperSize: PaperSize
  ) => {
    // Preserve the puzzle in state so after sign-in/verification the user stays right on it
    setLoadedPuzzle(puzzle);
    setSelectedEngine(puzzle.engine);

    if (!user) {
      openAuthScreen(
        'signin',
        'Sign in or create a free verified account to download printable PDFs (30/month included).'
      );
      return;
    }

    if (!emailVerified) {
      openAuthScreen(
        'verify_email',
        'Please verify your email address before downloading printable PDFs.'
      );
      return;
    }

    if (usage.isLimitReached) {
      setLimitModalOpen(true);
      return;
    }

    if (exportingRef.current) {
      return;
    }
    exportingRef.current = true;

    try {
      // 1. Build PDF first — if generation fails, no credit is deducted
      const pdfOptions = {
        paperSize,
        organizationName: settings.organizationName,
        includeMissionHeader: settings.includeMissionHeader,
      };
      const result =
        type === 'answer_key'
          ? createAnswerKeyPdf(puzzle, pdfOptions)
          : createWorksheetPdf(puzzle, pdfOptions);

      // 2. Atomically deduct 1 credit on Supabase PostgreSQL
      const requestId =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

      const creditRes = await consumeServerPdfCredit({
        requestId,
        puzzleId: puzzle.id,
        title: puzzle.title,
        missionCode: puzzle.missionCode,
        engine: puzzle.engine,
        exportType: type,
        paperSize,
      });

      if (!creditRes.success) {
        if (creditRes.usage) {
          setUsage(creditRes.usage);
        }
        if (creditRes.error === 'MONTHLY_LIMIT_REACHED') {
          setLimitModalOpen(true);
        } else if (creditRes.error === 'EMAIL_NOT_VERIFIED') {
          openAuthScreen(
            'verify_email',
            'Please verify your email address before downloading printable PDFs.'
          );
        } else {
          showToast(creditRes.message || 'Unable to authorize PDF export.');
        }
        return;
      }

      // 3. Trigger browser download only after server credit deduction succeeds
      triggerPdfDownload(result);

      if (creditRes.usage) {
        setUsage(creditRes.usage);
      }
      const nextHistory = await fetchServerExportHistory(user.id);
      setHistory(nextHistory);

      const remaining = creditRes.usage?.remaining ?? Math.max(0, usage.remaining - 1);
      const limit = creditRes.usage?.limit ?? usage.limit;
      showToast(`Downloaded ${result.filename} (${remaining}/${limit} left this month).`);
    } catch (err) {
      showToast(
        err instanceof Error
          ? `PDF export failed: ${err.message}`
          : 'PDF export failed.'
      );
    } finally {
      exportingRef.current = false;
    }
  };

  const handleSaveSettings = async (next: AppSettings) => {
    setSettings(next);
    saveSettings(next);
    if (user) {
      try {
        await upsertServerSettings(user.id, next);
      } catch (err) {
        showToast(
          err instanceof Error
            ? `Saved locally, but cloud sync failed: ${err.message}`
            : 'Saved locally.'
        );
        return;
      }
    }
    showToast('Preferences updated.');
  };

  const handleImportCreations = async (items: SavedCreation[]) => {
    if (!user) {
      puzzleRepository.replaceAll(items);
      setCreations(puzzleRepository.list());
      showToast(`Imported ${items.length} saved creations.`);
      return;
    }

    try {
      await migrateLocalCreationsToServer(user.id, items);
      const updated = await fetchServerCreations(user.id);
      setCreations(updated);
      showToast(`Imported ${items.length} creations to your account.`);
    } catch (err) {
      showToast(
        err instanceof Error ? `Import failed: ${err.message}` : 'Unable to import creations.'
      );
    }
  };

  const handleManualLocalMigration = async () => {
    if (!user) return;
    const localItems = puzzleRepository.list();
    if (localItems.length === 0) return;
    await migrateLocalCreationsToServer(user.id, localItems);
    const updated = await fetchServerCreations(user.id);
    setCreations(updated);
  };

  const displayName =
    profile?.fullName ||
    (user?.user_metadata?.full_name as string | undefined) ||
    user?.email?.split('@')[0] ||
    'Agent';

  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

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

          {/* Usage Pill + Account Controls + Mobile Menu Button */}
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

            {!user ? (
              <div className="hidden sm:flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openAuthScreen('signin')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-navy-600 hover:border-electric-400 bg-navy-900 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:text-white transition-colors"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Sign In</span>
                </button>
                <button
                  type="button"
                  onClick={() => openAuthScreen('signup')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-signal-400 hover:bg-signal-300 px-3 py-1.5 text-xs font-bold text-navy-950 transition-colors"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Create Account</span>
                </button>
              </div>
            ) : (
              <div className="relative" ref={accountMenuRef}>
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((v) => !v)}
                  className="inline-flex items-center gap-2 rounded-lg bg-navy-800 hover:bg-navy-700 border border-navy-600 px-2.5 py-1.5 text-xs font-semibold text-white transition-colors"
                >
                  <span className="w-6 h-6 rounded-md bg-electric-600 text-white font-bold text-[11px] flex items-center justify-center">
                    {initials || 'AG'}
                  </span>
                  <span className="hidden lg:inline max-w-[120px] truncate">{displayName}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                </button>

                {accountMenuOpen && (
                  <div className="absolute right-0 mt-2 w-64 rounded-xl bg-white text-navy-900 border border-slate-200 shadow-elevated py-2 z-50">
                    <div className="px-4 py-2.5 border-b border-slate-100">
                      <div className="text-xs font-extrabold text-navy-900 truncate">
                        {displayName}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">{user.email}</div>
                      {!emailVerified && (
                        <button
                          type="button"
                          onClick={() => {
                            setAccountMenuOpen(false);
                            openAuthScreen('verify_email');
                          }}
                          className="mt-1.5 text-[10px] font-mono font-bold uppercase text-amber-700 bg-amber-100 px-2 py-0.5 rounded"
                        >
                          Verify Email
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveNav('profile');
                        setAccountMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-navy-900 hover:bg-slate-50"
                    >
                      <User className="w-4 h-4 text-electric-600" />
                      <span>Account Profile</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveNav('settings');
                        setAccountMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-navy-900 hover:bg-slate-50"
                    >
                      <Settings className="w-4 h-4 text-slate-500" />
                      <span>Account Settings</span>
                    </button>

                    <div className="my-1 border-t border-slate-100" />

                    <button
                      type="button"
                      onClick={async () => {
                        setAccountMenuOpen(false);
                        await signOut();
                        showToast('Signed out of CODEBREAK LAB.');
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-bold text-red-600 hover:bg-red-50"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                )}
              </div>
            )}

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

            <div className="pt-2 border-t border-navy-800 flex flex-col gap-2">
              {!user ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      openAuthScreen('signin');
                    }}
                    className="w-full rounded-lg border border-navy-600 py-2 text-xs font-semibold text-white"
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      openAuthScreen('signup');
                    }}
                    className="w-full rounded-lg bg-signal-400 py-2 text-xs font-bold text-navy-950"
                  >
                    Create Account
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveNav('profile');
                      setMobileMenuOpen(false);
                    }}
                    className="w-full text-left rounded-lg px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10"
                  >
                    Account Profile ({displayName})
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      setMobileMenuOpen(false);
                      await signOut();
                    }}
                    className="w-full text-left rounded-lg px-3 py-2 text-xs font-bold text-red-300 hover:bg-white/10"
                  >
                    Sign Out
                  </button>
                </>
              )}
            </div>
          </nav>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {activeNav === 'dashboard' && (
          <DashboardView
            usage={usage}
            creations={creations}
            isAuthenticated={Boolean(user)}
            emailVerified={emailVerified}
            onSignInClick={() => openAuthScreen('signin')}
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
            isAuthenticated={Boolean(user)}
            emailVerified={emailVerified}
            onSignInClick={() => openAuthScreen('signin')}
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
          />
        )}

        {activeNav === 'profile' && (
          <AccountProfileView
            usage={usage}
            localCreationsCount={localCreationsCount}
            onMigrateLocalCreations={handleManualLocalMigration}
            onOpenSettings={() => setActiveNav('settings')}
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
                You have used all <strong>{usage.limit} of {usage.limit}</strong> monthly PDF exports included in the Starter Edition ({usage.monthKey}).
              </p>
              <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                Your allowance resets automatically at the start of the next calendar month. You can continue creating, verifying, and saving puzzles in My Creations.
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

      {/* Auth Modal (Sign In, Sign Up, Email Verification, Forgot/Reset Password) */}
      <AuthModal />
    </div>
  );
}

export default App;
