import { DownloadRecord, EngineId, PaperSize } from '../types/puzzle';

export const STARTER_MONTHLY_PDF_LIMIT = 60;
export const WARNING_REMAINING_THRESHOLD = 5;

const USAGE_KEY = 'codebreak_lab_monthly_usage_v1';
const HISTORY_KEY = 'codebreak_lab_download_history_v1';

/**
 * PROTOTYPE NOTE:
 * Monthly export counts are stored locally in the browser for Starter Edition prototyping.
 * Do NOT treat localStorage as secure subscription or quota enforcement.
 * Before commercial launch, replace this module with authenticated server-side
 * usage tracking backed by a database and server-validated monthly resets.
 */
export interface MonthlyUsageState {
  monthKey: string; // YYYY-MM
  count: number;
  limit: number;
  remaining: number;
  isApproachingLimit: boolean;
  isLimitReached: boolean;
}

function getCurrentMonthKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function getStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

let memoryUsage: { monthKey: string; count: number } = {
  monthKey: getCurrentMonthKey(),
  count: 0,
};
let memoryHistory: DownloadRecord[] = [];

export function getMonthlyUsageState(now: Date = new Date()): MonthlyUsageState {
  const currentMonth = getCurrentMonthKey(now);
  const store = getStorage();

  let count = 0;
  if (!store) {
    if (memoryUsage.monthKey !== currentMonth) {
      memoryUsage = { monthKey: currentMonth, count: 0 };
    }
    count = memoryUsage.count;
  } else {
    try {
      const raw = store.getItem(USAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { monthKey?: string; count?: number };
        if (parsed.monthKey === currentMonth && typeof parsed.count === 'number') {
          count = Math.max(0, parsed.count);
        } else {
          store.setItem(
            USAGE_KEY,
            JSON.stringify({ monthKey: currentMonth, count: 0 })
          );
        }
      }
    } catch {
      count = 0;
    }
  }

  const remaining = Math.max(0, STARTER_MONTHLY_PDF_LIMIT - count);
  return {
    monthKey: currentMonth,
    count,
    limit: STARTER_MONTHLY_PDF_LIMIT,
    remaining,
    isApproachingLimit: remaining > 0 && remaining <= WARNING_REMAINING_THRESHOLD,
    isLimitReached: remaining === 0,
  };
}

export function canExportPdf(now: Date = new Date()): boolean {
  return !getMonthlyUsageState(now).isLimitReached;
}

export function getDownloadHistory(): DownloadRecord[] {
  const store = getStorage();
  if (!store) return [...memoryHistory];
  try {
    const raw = store.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Call ONLY after a PDF export succeeds so failed/blocked attempts are not counted.
 */
export function recordSuccessfulExport(
  entry: {
    puzzleId: string;
    title: string;
    missionCode: string;
    engine: EngineId;
    exportType: 'worksheet' | 'answer_key';
    paperSize: PaperSize;
  },
  now: Date = new Date()
): MonthlyUsageState {
  const current = getMonthlyUsageState(now);
  const nextCount = current.count + 1;
  const store = getStorage();

  if (!store) {
    memoryUsage = { monthKey: current.monthKey, count: nextCount };
  } else {
    store.setItem(
      USAGE_KEY,
      JSON.stringify({ monthKey: current.monthKey, count: nextCount })
    );
  }

  const record: DownloadRecord = {
    id: `dl_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    ...entry,
    downloadedAt: now.toISOString(),
  };

  const history = [record, ...getDownloadHistory()].slice(0, 100);
  if (!store) {
    memoryHistory = history;
  } else {
    store.setItem(HISTORY_KEY, JSON.stringify(history));
  }

  return getMonthlyUsageState(now);
}

export function resetLocalUsagePrototype(): void {
  const currentMonth = getCurrentMonthKey();
  const store = getStorage();
  if (!store) {
    memoryUsage = { monthKey: currentMonth, count: 0 };
    memoryHistory = [];
    return;
  }
  store.setItem(USAGE_KEY, JSON.stringify({ monthKey: currentMonth, count: 0 }));
  store.removeItem(HISTORY_KEY);
}
