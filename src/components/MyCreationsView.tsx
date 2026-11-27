import React, { useMemo, useState } from 'react';
import {
  Check,
  Edit3,
  Eye,
  FileDown,
  FileKey,
  FolderOpen,
  PlusCircle,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { ENGINE_CATALOG } from '../engines';
import {
  AppSettings,
  EngineId,
  PaperSize,
  SavedCreation,
} from '../types/puzzle';
import { EngineIcon } from './EngineIcon';
import { WorksheetPreview } from './WorksheetPreview';

interface MyCreationsViewProps {
  creations: SavedCreation[];
  settings: AppSettings;
  onCreateNew: () => void;
  onOpenInLab: (creation: SavedCreation) => void;
  onRename: (id: string, newTitle: string) => void;
  onDelete: (id: string) => void;
  onExportPdf: (
    creation: SavedCreation,
    type: 'worksheet' | 'answer_key',
    paperSize: PaperSize
  ) => void;
}

export const MyCreationsView: React.FC<MyCreationsViewProps> = ({
  creations,
  settings,
  onCreateNew,
  onOpenInLab,
  onRename,
  onDelete,
  onExportPdf,
}) => {
  const [search, setSearch] = useState('');
  const [engineFilter, setEngineFilter] = useState<EngineId | 'all'>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [previewItem, setPreviewItem] = useState<SavedCreation | null>(null);
  const [previewTab, setPreviewTab] = useState<'worksheet' | 'answer_key'>('worksheet');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return creations.filter((item) => {
      if (engineFilter !== 'all' && item.engine !== engineFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.missionCode.toLowerCase().includes(q) ||
        item.puzzle.normalizedAnswer.toLowerCase().includes(q)
      );
    });
  }, [creations, search, engineFilter]);

  const startRename = (item: SavedCreation) => {
    setEditingId(item.id);
    setEditingTitle(item.title);
  };

  const commitRename = (id: string) => {
    if (editingTitle.trim()) {
      onRename(id, editingTitle.trim());
    }
    setEditingId(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">My Creations</h1>
          <p className="text-sm text-slate-500">
            Manage saved secret-code missions, preview sheets, rename titles, or re-export PDFs.
          </p>
        </div>
        <button
          type="button"
          onClick={onCreateNew}
          className="inline-flex items-center gap-2 rounded-xl bg-electric-600 hover:bg-electric-700 text-white text-xs font-bold px-4 py-2.5 shadow-sm transition-colors self-start"
        >
          <PlusCircle className="w-4 h-4" />
          <span>New Puzzle</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-card flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by mission title, code, or message..."
            className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-electric-500"
          />
        </div>
        <select
          value={engineFilter}
          onChange={(e) => setEngineFilter(e.target.value as EngineId | 'all')}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-navy-900"
        >
          <option value="all">All 6 Engines ({creations.length})</option>
          {ENGINE_CATALOG.map((eng) => (
            <option key={eng.id} value={eng.id}>
              {eng.name}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-dashed border-slate-300 p-10 text-center">
          <FolderOpen className="w-9 h-9 text-slate-400 mx-auto" />
          <h3 className="mt-3 text-base font-bold text-navy-900">
            {creations.length === 0 ? 'No saved puzzles yet' : 'No matching creations'}
          </h3>
          <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
            {creations.length === 0
              ? 'Create a puzzle in the Puzzle Lab and click "Save Creation" to store it here.'
              : 'Try clearing your search or engine filter.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {filtered.map((item) => {
            const engineMeta = ENGINE_CATALOG.find((e) => e.id === item.engine);
            const isEditing = editingId === item.id;
            const isDeleting = confirmDeleteId === item.id;

            return (
              <div
                key={item.id}
                className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-card flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-navy-900 text-electric-400 flex items-center justify-center shrink-0">
                    <EngineIcon engine={item.engine} className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-mono font-bold text-electric-600 bg-electric-500/10 px-2 py-0.5 rounded">
                        {item.missionCode}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                        {engineMeta?.name}
                      </span>
                      <span className="text-[11px] font-mono font-bold text-navy-900 bg-amber-100 px-2 py-0.5 rounded">
                        {item.difficulty}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {item.paperSize === 'a4' ? 'A4' : 'US Letter'}
                      </span>
                    </div>

                    {isEditing ? (
                      <div className="mt-2 flex items-center gap-2 max-w-md">
                        <input
                          type="text"
                          value={editingTitle}
                          onChange={(e) => setEditingTitle(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') commitRename(item.id);
                            if (e.key === 'Escape') setEditingId(null);
                          }}
                          autoFocus
                          className="flex-1 rounded-lg border border-electric-500 px-2.5 py-1 text-sm font-bold text-navy-900 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => commitRename(item.id)}
                          className="rounded-lg bg-emerald-600 text-white p-1.5"
                          title="Save title"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="rounded-lg bg-slate-200 text-slate-700 p-1.5"
                          title="Cancel"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <h3 className="mt-1.5 text-base font-bold text-navy-900 truncate">
                        {item.title}
                      </h3>
                    )}

                    <p className="text-xs text-slate-500 mt-0.5 truncate">
                      Saved {new Date(item.updatedAt).toLocaleString()}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewItem(item);
                      setPreviewTab('worksheet');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 hover:border-electric-500 px-3 py-1.5 text-xs font-semibold text-navy-900 transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Preview</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenInLab(item)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 hover:border-electric-500 px-3 py-1.5 text-xs font-semibold text-navy-900 transition-colors"
                  >
                    <span>Edit in Lab</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => startRename(item)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 hover:border-electric-500 px-2.5 py-1.5 text-xs font-semibold text-navy-900 transition-colors"
                    title="Rename puzzle"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Rename</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onExportPdf(item, 'worksheet', item.paperSize)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 hover:bg-electric-600 text-white px-3 py-1.5 text-xs font-semibold transition-colors"
                  >
                    <FileDown className="w-3.5 h-3.5" />
                    <span>Worksheet</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onExportPdf(item, 'answer_key', item.paperSize)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-signal-400 hover:bg-signal-300 text-navy-950 px-3 py-1.5 text-xs font-bold transition-colors"
                  >
                    <FileKey className="w-3.5 h-3.5" />
                    <span>Key</span>
                  </button>

                  {isDeleting ? (
                    <div className="inline-flex items-center gap-1 bg-red-50 border border-red-200 rounded-lg px-2 py-1">
                      <span className="text-[11px] font-semibold text-red-700">Delete?</span>
                      <button
                        type="button"
                        onClick={() => {
                          onDelete(item.id);
                          setConfirmDeleteId(null);
                        }}
                        className="text-[11px] font-bold text-red-700 hover:underline px-1"
                      >
                        Yes
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="text-[11px] font-medium text-slate-600 hover:underline px-1"
                      >
                        No
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(item.id)}
                      className="rounded-lg border border-slate-200 hover:border-red-300 hover:bg-red-50 text-slate-500 hover:text-red-600 p-1.5 transition-colors"
                      title="Delete creation"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Preview Modal */}
      {previewItem && (
        <div className="fixed inset-0 z-50 bg-navy-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-100 rounded-2xl border border-slate-300 shadow-elevated max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden">
            <div className="bg-white border-b border-slate-200 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex rounded-lg bg-slate-100 p-1 border border-slate-200">
                <button
                  type="button"
                  onClick={() => setPreviewTab('worksheet')}
                  className={`px-3 py-1 rounded-md text-xs font-bold ${
                    previewTab === 'worksheet'
                      ? 'bg-navy-900 text-white'
                      : 'text-slate-600'
                  }`}
                >
                  Student Worksheet
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewTab('answer_key')}
                  className={`px-3 py-1 rounded-md text-xs font-bold ${
                    previewTab === 'answer_key'
                      ? 'bg-navy-900 text-signal-400'
                      : 'text-slate-600'
                  }`}
                >
                  Answer Key
                </button>
              </div>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-navy-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 sm:p-6 overflow-y-auto">
              <WorksheetPreview
                puzzle={previewItem.puzzle}
                mode={previewTab}
                paperSize={previewItem.paperSize}
                organizationName={settings.organizationName}
                includeMissionHeader={settings.includeMissionHeader}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
