import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  BookmarkPlus,
  CheckCircle2,
  Eye,
  FileDown,
  FileKey,
  RefreshCw,
  ShieldCheck,
  Wand2,
} from 'lucide-react';
import { ALPHABET, ENGINE_CATALOG, generatePuzzle } from '../engines';
import {
  AppSettings,
  Difficulty,
  EngineId,
  GeneratedPuzzle,
  GridMode,
  HiddenPatternMode,
  NumberCodeMode,
  PaperSize,
  PuzzleConfig,
} from '../types/puzzle';
import { EngineIcon } from './EngineIcon';
import { WorksheetPreview } from './WorksheetPreview';

interface PuzzleLabViewProps {
  initialEngine: EngineId;
  loadedPuzzle?: GeneratedPuzzle | null;
  settings: AppSettings;
  onSavePuzzle: (puzzle: GeneratedPuzzle, paperSize: PaperSize) => void;
  onExportPdf: (
    puzzle: GeneratedPuzzle,
    type: 'worksheet' | 'answer_key',
    paperSize: PaperSize
  ) => void;
}

const SAMPLE_MISSIONS: Array<{ label: string; title: string; message: string }> = [
  {
    label: 'Bridge Treasure',
    title: 'Mission Bridge Vault',
    message: 'THE TREASURE IS UNDER THE BRIDGE!',
  },
  {
    label: 'Moon Base',
    title: 'Operation Lunar Relay',
    message: 'MEET AGENT NOVA AT SECTOR FOUR.',
  },
  {
    label: 'Classroom Clue',
    title: 'Mystery Library Code',
    message: 'CHECK INSIDE THE SCIENCE ATLAS.',
  },
];

function buildDefaultCustomMap(): Record<string, number> {
  const map: Record<string, number> = {};
  ALPHABET.forEach((letter, idx) => {
    map[letter] = (idx + 1) * 3;
  });
  return map;
}

export const PuzzleLabView: React.FC<PuzzleLabViewProps> = ({
  initialEngine,
  loadedPuzzle,
  settings,
  onSavePuzzle,
  onExportPdf,
}) => {
  const [engine, setEngine] = useState<EngineId>(initialEngine);
  const [title, setTitle] = useState('Mission Bridge Vault');
  const [message, setMessage] = useState('THE TREASURE IS UNDER THE BRIDGE');
  const [difficulty, setDifficulty] = useState<Difficulty>(settings.defaultDifficulty);
  const [paperSize, setPaperSize] = useState<PaperSize>(settings.defaultPaperSize);
  const [includeReference, setIncludeReference] = useState(true);

  // Engine-specific states
  const [caesarShift, setCaesarShift] = useState(3);
  const [symbolSeed, setSymbolSeed] = useState(4071);
  const [numberMode, setNumberMode] = useState<NumberCodeMode>('standard');
  const [numberStart, setNumberStart] = useState(10);
  const [numberStep, setNumberStep] = useState(2);
  const [customNumberMap, setCustomNumberMap] = useState<Record<string, number>>(
    buildDefaultCustomMap
  );
  const [morseIncludeWordSlash, setMorseIncludeWordSlash] = useState(true);
  const [gridMode, setGridMode] = useState<GridMode>('standard');
  const [gridKeyword, setGridKeyword] = useState('AGENT');
  const [hiddenMode, setHiddenMode] = useState<HiddenPatternMode>('every_nth');

  const [previewTab, setPreviewTab] = useState<'worksheet' | 'answer_key'>('worksheet');
  const [error, setError] = useState<string | null>(null);
  const [puzzle, setPuzzle] = useState<GeneratedPuzzle | null>(null);

  // Sync when navigating from Dashboard card
  useEffect(() => {
    setEngine(initialEngine);
  }, [initialEngine]);

  // Sync when opening a saved creation
  useEffect(() => {
    if (!loadedPuzzle) return;
    const snap = loadedPuzzle.configSnapshot;
    setEngine(loadedPuzzle.engine);
    setTitle(loadedPuzzle.title);
    setMessage(loadedPuzzle.originalInput);
    setDifficulty(loadedPuzzle.difficulty);
    setIncludeReference(loadedPuzzle.includeReference);
    if (snap.paperSize) setPaperSize(snap.paperSize);
    if (snap.caesarShift) setCaesarShift(snap.caesarShift);
    if (snap.symbolSeed) setSymbolSeed(snap.symbolSeed);
    if (snap.numberMode) setNumberMode(snap.numberMode);
    if (snap.numberStart) setNumberStart(snap.numberStart);
    if (snap.numberStep) setNumberStep(snap.numberStep);
    if (snap.customNumberMap) setCustomNumberMap(snap.customNumberMap);
    if (typeof snap.morseIncludeWordSlash === 'boolean') {
      setMorseIncludeWordSlash(snap.morseIncludeWordSlash);
    }
    if (snap.gridMode) setGridMode(snap.gridMode);
    if (snap.gridKeyword) setGridKeyword(snap.gridKeyword);
    if (snap.hiddenMode) setHiddenMode(snap.hiddenMode);
    setPuzzle(loadedPuzzle);
    setError(null);
  }, [loadedPuzzle]);

  // Adjust smart defaults when difficulty changes
  const handleDifficultyChange = (nextDiff: Difficulty) => {
    setDifficulty(nextDiff);
    if (nextDiff === 'EASY') {
      setIncludeReference(true);
      if (engine === 'number') setNumberMode('standard');
      if (engine === 'grid') setGridMode('standard');
      if (engine === 'morse') setMorseIncludeWordSlash(true);
    } else if (nextDiff === 'MEDIUM') {
      setIncludeReference(true);
      if (engine === 'number') setNumberMode('reversed');
      if (engine === 'grid') setGridMode('keyword');
      if (engine === 'morse') setMorseIncludeWordSlash(true);
    } else {
      setIncludeReference(engine === 'symbol' || engine === 'grid');
      if (engine === 'number') setNumberMode('arithmetic');
      if (engine === 'grid') setGridMode('shuffled');
      if (engine === 'morse') setMorseIncludeWordSlash(false);
    }
  };

  const buildConfig = (overrideSeed?: number): PuzzleConfig => ({
    engine,
    title,
    message,
    difficulty,
    includeReference,
    paperSize,
    seed: overrideSeed,
    caesarShift,
    symbolSeed,
    numberMode,
    numberStart,
    numberStep,
    customNumberMap,
    morseIncludeWordSlash,
    gridMode,
    gridKeyword,
    hiddenMode,
  });

  const handleGenerate = (overrideSeed?: number) => {
    try {
      const nextPuzzle = generatePuzzle(buildConfig(overrideSeed));
      setPuzzle(nextPuzzle);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate puzzle.');
    }
  };

  // Generate initial puzzle on mount or when switching engine tab
  useEffect(() => {
    try {
      const generated = generatePuzzle(buildConfig());
      setPuzzle(generated);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate puzzle.');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [engine]);

  const activeEngineMeta = ENGINE_CATALOG.find((e) => e.id === engine)!;

  return (
    <div className="space-y-6">
      {/* Engine Switcher Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-card">
        <div className="text-[11px] font-mono font-bold uppercase tracking-widest text-slate-400 px-1 mb-2">
          Select Cipher Engine
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {ENGINE_CATALOG.map((item) => {
            const active = item.id === engine;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setEngine(item.id);
                  setPreviewTab('worksheet');
                }}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-left transition-all border ${
                  active
                    ? 'bg-navy-900 text-white border-navy-900 shadow-sm'
                    : 'bg-slate-50 hover:bg-slate-100 text-navy-900 border-slate-200'
                }`}
              >
                <span
                  className={`shrink-0 ${
                    active ? 'text-signal-400' : 'text-electric-600'
                  }`}
                >
                  <EngineIcon engine={item.id} className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <div
                    className={`text-[10px] font-mono uppercase ${
                      active ? 'text-electric-400' : 'text-slate-400'
                    }`}
                  >
                    {item.code}
                  </div>
                  <div className="text-xs font-bold truncate">{item.name}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Configuration Panel */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 shadow-card p-5 space-y-5">
          <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <span className="text-[11px] font-mono font-bold tracking-widest uppercase text-electric-600">
                {activeEngineMeta.code}
              </span>
              <h2 className="text-lg font-bold text-navy-900">
                {activeEngineMeta.name}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {activeEngineMeta.shortDesc}
              </p>
            </div>
          </div>

          {/* Sample Presets */}
          <div>
            <span className="block text-xs font-semibold text-slate-600 mb-1.5">
              Quick Mission Samples:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {SAMPLE_MISSIONS.map((sample) => (
                <button
                  key={sample.label}
                  type="button"
                  onClick={() => {
                    setTitle(sample.title);
                    setMessage(sample.message);
                  }}
                  className="text-xs font-medium px-2.5 py-1 rounded-md bg-slate-100 hover:bg-electric-500/10 hover:text-electric-700 text-slate-700 transition-colors"
                >
                  {sample.label}
                </button>
              ))}
            </div>
          </div>

          {/* Title */}
          <div>
            <label
              htmlFor="mission-title"
              className="block text-xs font-bold uppercase tracking-wider text-navy-900 mb-1.5"
            >
              Mission Title (Optional)
            </label>
            <input
              id="mission-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Operation Midnight Compass"
              maxLength={80}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-navy-900 focus:outline-none focus:ring-2 focus:ring-electric-500 focus:border-electric-500"
            />
          </div>

          {/* Secret Message */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="secret-message"
                className="block text-xs font-bold uppercase tracking-wider text-navy-900"
              >
                Secret Message
              </label>
              <span className="text-[11px] font-mono text-slate-400">
                {message.length} chars
              </span>
            </div>
            <textarea
              id="secret-message"
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Enter the secret message for agents aged 8–14 to decode..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono text-navy-900 focus:outline-none focus:ring-2 focus:ring-electric-500 focus:border-electric-500"
            />
          </div>

          {/* Difficulty Selector */}
          <div>
            <span className="block text-xs font-bold uppercase tracking-wider text-navy-900 mb-1.5">
              Difficulty Level
            </span>
            <div className="grid grid-cols-3 gap-2">
              {(['EASY', 'MEDIUM', 'HARD'] as Difficulty[]).map((level) => {
                const active = difficulty === level;
                return (
                  <button
                    key={level}
                    type="button"
                    onClick={() => handleDifficultyChange(level)}
                    className={`rounded-lg py-2 px-3 text-xs font-bold border transition-colors ${
                      active
                        ? 'bg-navy-900 text-signal-400 border-navy-900'
                        : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                    }`}
                  >
                    {level}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Engine-Specific Customizations */}
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-navy-900">
              Engine Options
            </div>

            {engine === 'caesar' && (
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-medium text-slate-700">Alphabet Shift Value</span>
                  <span className="font-mono font-bold text-electric-700 bg-electric-500/10 px-2 py-0.5 rounded">
                    +{caesarShift}
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={25}
                  value={caesarShift}
                  onChange={(e) => setCaesarShift(Number(e.target.value))}
                  className="w-full accent-electric-600"
                />
                <div className="flex justify-between text-[10px] font-mono text-slate-400 mt-1">
                  <span>1</span>
                  <span>13</span>
                  <span>25</span>
                </div>
              </div>
            )}

            {engine === 'symbol' && (
              <div className="flex items-center justify-between gap-3">
                <div className="text-xs text-slate-600">
                  Unique 26-symbol bijection (Key Seed: <span className="font-mono font-bold">#{symbolSeed}</span>)
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const nextSeed = Math.floor(1000 + Math.random() * 9000);
                    setSymbolSeed(nextSeed);
                    setTimeout(() => {
                      try {
                        setPuzzle(generatePuzzle({ ...buildConfig(), symbolSeed: nextSeed }));
                        setError(null);
                      } catch {
                        // handled on generate
                      }
                    }, 0);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-slate-300 hover:border-electric-500 px-3 py-1.5 text-xs font-semibold text-navy-900 transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Shuffle Symbols</span>
                </button>
              </div>
            )}

            {engine === 'number' && (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Numbering System
                  </label>
                  <select
                    value={numberMode}
                    onChange={(e) => setNumberMode(e.target.value as NumberCodeMode)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-navy-900"
                  >
                    <option value="standard">Standard (A=1, B=2 ... Z=26)</option>
                    <option value="reversed">Reversed (A=26, B=25 ... Z=1)</option>
                    <option value="arithmetic">Arithmetic Pattern (Custom Start & Step)</option>
                    <option value="custom">Custom Letter-to-Number Mapping</option>
                  </select>
                </div>

                {numberMode === 'arithmetic' && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Start (A =)
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={50}
                        value={numberStart}
                        onChange={(e) => setNumberStart(Number(e.target.value) || 1)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Step (+ per letter)
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={10}
                        value={numberStep}
                        onChange={(e) => setNumberStep(Number(e.target.value) || 1)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono"
                      />
                    </div>
                  </div>
                )}

                {numberMode === 'custom' && (
                  <div className="space-y-2">
                    <div className="text-[11px] text-slate-500">
                      Assign a unique integer (0–999) to each letter:
                    </div>
                    <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5 max-h-44 overflow-y-auto p-1">
                      {ALPHABET.map((letter) => (
                        <div key={letter} className="flex items-center gap-1 bg-white border border-slate-200 rounded px-1.5 py-1">
                          <span className="font-mono text-[11px] font-bold text-slate-600 w-3">
                            {letter}
                          </span>
                          <input
                            type="number"
                            min={0}
                            max={999}
                            value={customNumberMap[letter] ?? 0}
                            onChange={(e) =>
                              setCustomNumberMap((prev) => ({
                                ...prev,
                                [letter]: Number(e.target.value),
                              }))
                            }
                            className="w-full text-[11px] font-mono text-right focus:outline-none"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {engine === 'morse' && (
              <label className="flex items-center justify-between gap-3 text-xs text-slate-700 cursor-pointer">
                <span>Show "/" dividers between words</span>
                <input
                  type="checkbox"
                  checked={morseIncludeWordSlash}
                  onChange={(e) => setMorseIncludeWordSlash(e.target.checked)}
                  className="h-4 w-4 accent-electric-600 rounded"
                />
              </label>
            )}

            {engine === 'grid' && (
              <div className="space-y-2.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    5×5 Grid Layout
                  </label>
                  <select
                    value={gridMode}
                    onChange={(e) => setGridMode(e.target.value as GridMode)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-navy-900"
                  >
                    <option value="standard">Standard Alphabetical Grid (A–Z)</option>
                    <option value="keyword">Keyword Cipher Grid</option>
                    <option value="shuffled">Randomized 5×5 Grid</option>
                  </select>
                </div>
                {gridMode === 'keyword' && (
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Grid Keyword (e.g. AGENT, COMPASS)
                    </label>
                    <input
                      type="text"
                      value={gridKeyword}
                      onChange={(e) => setGridKeyword(e.target.value)}
                      maxLength={18}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-mono uppercase"
                    />
                  </div>
                )}
              </div>
            )}

            {engine === 'hidden' && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Hidden Pattern Format
                </label>
                <select
                  value={hiddenMode}
                  onChange={(e) => setHiddenMode(e.target.value as HiddenPatternMode)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-navy-900"
                >
                  <option value="every_nth">Take Every Nth Letter (Decoy Blocks)</option>
                  <option value="word_positions">Select Numbered Letter Positions</option>
                  <option value="clue_sequence">Sequence of Detective Clues</option>
                  <option value="word_group">Find Specified Letters in Word Groups</option>
                </select>
              </div>
            )}
          </div>

          {/* Worksheet Formatting Options */}
          <div className="space-y-3 pt-1">
            <label className="flex items-center justify-between gap-3 text-xs font-medium text-slate-700 cursor-pointer">
              <span>Include Decoder Reference Chart on Worksheet</span>
              <input
                type="checkbox"
                checked={includeReference}
                onChange={(e) => setIncludeReference(e.target.checked)}
                className="h-4 w-4 accent-electric-600 rounded"
              />
            </label>

            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-medium text-slate-700">Paper Format</span>
              <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-100">
                {(['letter', 'a4'] as PaperSize[]).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setPaperSize(sz)}
                    className={`px-3 py-1 text-xs font-bold rounded-md transition-colors ${
                      paperSize === sz
                        ? 'bg-white text-navy-900 shadow-sm'
                        : 'text-slate-500 hover:text-navy-900'
                    }`}
                  >
                    {sz === 'letter' ? 'US Letter' : 'A4'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-lg bg-red-50 border border-red-200 p-3 text-xs text-red-800">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Generate Button */}
          <button
            type="button"
            onClick={() => handleGenerate(Date.now())}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-electric-600 hover:bg-electric-700 text-white font-bold py-3 px-4 text-sm shadow-sm transition-colors"
          >
            <Wand2 className="w-4 h-4" />
            <span>Generate & Verify Puzzle</span>
          </button>
        </div>

        {/* Right: Preview & Export Panel */}
        <div className="lg:col-span-7 space-y-4">
          {/* Action & Preview Mode Bar */}
          <div className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-card flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-lg bg-slate-100 p-1 border border-slate-200">
              <button
                type="button"
                onClick={() => setPreviewTab('worksheet')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold transition-colors ${
                  previewTab === 'worksheet'
                    ? 'bg-navy-900 text-white shadow-sm'
                    : 'text-slate-600 hover:text-navy-900'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Student Worksheet</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewTab('answer_key')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold transition-colors ${
                  previewTab === 'answer_key'
                    ? 'bg-navy-900 text-signal-400 shadow-sm'
                    : 'text-slate-600 hover:text-navy-900'
                }`}
              >
                <FileKey className="w-3.5 h-3.5" />
                <span>Answer Key</span>
              </button>
            </div>

            {puzzle && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSavePuzzle(puzzle, paperSize)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 hover:border-electric-500 bg-white text-navy-900 text-xs font-semibold px-3 py-2 transition-colors"
                >
                  <BookmarkPlus className="w-3.5 h-3.5 text-electric-600" />
                  <span>Save Creation</span>
                </button>
                <button
                  type="button"
                  onClick={() => onExportPdf(puzzle, 'worksheet', paperSize)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 hover:bg-electric-600 text-white text-xs font-semibold px-3 py-2 transition-colors"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  <span>Worksheet PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => onExportPdf(puzzle, 'answer_key', paperSize)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-signal-400 hover:bg-signal-300 text-navy-950 text-xs font-bold px-3 py-2 transition-colors"
                >
                  <FileKey className="w-3.5 h-3.5" />
                  <span>Answer Key PDF</span>
                </button>
              </div>
            )}
          </div>

          {/* Verification Status Strip */}
          {puzzle && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-emerald-50 border border-emerald-200 px-3.5 py-2 text-xs text-emerald-900">
              <div className="flex items-center gap-2 font-medium">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{puzzle.verificationProof}</span>
              </div>
              <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-emerald-800">
                <ShieldCheck className="w-3.5 h-3.5" />
                {puzzle.missionCode}
              </span>
            </div>
          )}

          {puzzle && (
            <WorksheetPreview
              puzzle={puzzle}
              mode={previewTab}
              paperSize={paperSize}
              organizationName={settings.organizationName}
              includeMissionHeader={settings.includeMissionHeader}
            />
          )}
        </div>
      </div>
    </div>
  );
};
