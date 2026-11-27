import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  RotateCcw,
  Save,
  Shield,
  Upload,
} from 'lucide-react';
import {
  AppSettings,
  Difficulty,
  PaperSize,
  SavedCreation,
} from '../types/puzzle';

interface SettingsViewProps {
  settings: AppSettings;
  creations: SavedCreation[];
  onSaveSettings: (next: AppSettings) => void;
  onImportCreations: (items: SavedCreation[]) => void;
  onResetUsage: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  creations,
  onSaveSettings,
  onImportCreations,
  onResetUsage,
}) => {
  const [draft, setDraft] = useState<AppSettings>(settings);
  const [savedNotice, setSavedNotice] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings(draft);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleExportBackup = () => {
    const blob = new Blob([JSON.stringify(creations, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `codebreak-lab-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed)) {
          throw new Error('Backup file must contain an array of saved creations.');
        }
        onImportCreations(parsed as SavedCreation[]);
        setImportError(null);
      } catch (err) {
        setImportError(
          err instanceof Error ? err.message : 'Invalid JSON backup file.'
        );
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-extrabold text-navy-900">Settings</h1>
        <p className="text-sm text-slate-500">
          Configure default worksheet formatting, paper size, and local project backups.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="bg-white rounded-xl border border-slate-200 shadow-card p-6 space-y-5"
      >
        <h2 className="text-sm font-bold uppercase tracking-wider text-navy-900 border-b border-slate-100 pb-3">
          Worksheet & Generator Defaults
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-navy-900 mb-1.5">
              Default Paper Size
            </label>
            <select
              value={draft.defaultPaperSize}
              onChange={(e) =>
                setDraft((d) => ({ ...d, defaultPaperSize: e.target.value as PaperSize }))
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-navy-900"
            >
              <option value="letter">US Letter (8.5 × 11 in)</option>
              <option value="a4">A4 (210 × 297 mm)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-navy-900 mb-1.5">
              Default Difficulty
            </label>
            <select
              value={draft.defaultDifficulty}
              onChange={(e) =>
                setDraft((d) => ({ ...d, defaultDifficulty: e.target.value as Difficulty }))
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-navy-900"
            >
              <option value="EASY">EASY (Ages 8–10 • Full hints)</option>
              <option value="MEDIUM">MEDIUM (Ages 10–12 • Balanced)</option>
              <option value="HARD">HARD (Ages 12–14 • Challenge)</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-navy-900 mb-1.5">
            School, Classroom, or Publisher Name (Optional)
          </label>
          <input
            type="text"
            value={draft.organizationName}
            onChange={(e) =>
              setDraft((d) => ({ ...d, organizationName: e.target.value }))
            }
            placeholder="e.g. Oakridge STEM Academy or BrightSpark Press"
            maxLength={80}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-navy-900"
          />
          <p className="text-[11px] text-slate-400 mt-1">
            Displayed discreetly on exported PDF worksheets and footers.
          </p>
        </div>

        <label className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 border border-slate-200 p-3.5 cursor-pointer">
          <div>
            <div className="text-xs font-bold text-navy-900">
              Include Student "Agent Name" & "Date" Line
            </div>
            <div className="text-[11px] text-slate-500">
              Adds printable name and date fields at the top of Student Worksheets.
            </div>
          </div>
          <input
            type="checkbox"
            checked={draft.includeMissionHeader}
            onChange={(e) =>
              setDraft((d) => ({ ...d, includeMissionHeader: e.target.checked }))
            }
            className="h-4 w-4 accent-electric-600 rounded"
          />
        </label>

        <div className="flex items-center gap-3 pt-2">
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-electric-600 hover:bg-electric-700 text-white text-xs font-bold px-5 py-2.5 transition-colors"
          >
            <Save className="w-4 h-4" />
            <span>Save Settings</span>
          </button>
          {savedNotice && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="w-4 h-4" />
              Settings saved
            </span>
          )}
        </div>
      </form>

      {/* Data Backup & Prototype Controls */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-card p-6 space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-wider text-navy-900 border-b border-slate-100 pb-3">
          Data Portability & Prototype Controls
        </h2>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleExportBackup}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 hover:border-electric-500 px-3.5 py-2 text-xs font-semibold text-navy-900"
          >
            <Download className="w-4 h-4 text-electric-600" />
            <span>Export Saved Creations (.json)</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 hover:border-electric-500 px-3.5 py-2 text-xs font-semibold text-navy-900"
          >
            <Upload className="w-4 h-4 text-electric-600" />
            <span>Import Backup (.json)</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportFile}
            className="hidden"
          />

          <button
            type="button"
            onClick={onResetUsage}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 hover:border-amber-500 px-3.5 py-2 text-xs font-semibold text-slate-700"
          >
            <RotateCcw className="w-4 h-4 text-amber-600" />
            <span>Reset Local Monthly Demo Counter</span>
          </button>
        </div>

        {importError && (
          <p className="text-xs text-red-600 font-medium">{importError}</p>
        )}
      </div>

      {/* Starter Edition Scope Notice */}
      <div className="bg-navy-900 text-slate-200 rounded-xl border border-navy-700 p-6 space-y-2">
        <div className="flex items-center gap-2 text-signal-400 font-bold text-sm">
          <Shield className="w-4 h-4" />
          <span>CODEBREAK LAB — Starter Edition Architecture</span>
        </div>
        <p className="text-xs text-slate-300 leading-relaxed">
          This release delivers the complete Starter Edition: all 6 deterministic cipher engines, verified answer keys, US Letter & A4 printable PDF exports, and local project management. Modular storage and quota interfaces are ready for server-side database persistence, Advanced Mission Builder, Puzzle Book Publisher, and subscription billing in future releases.
        </p>
      </div>
    </div>
  );
};
