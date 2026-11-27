import { AppSettings } from '../types/puzzle';

const SETTINGS_KEY = 'codebreak_lab_settings_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  defaultPaperSize: 'letter',
  defaultDifficulty: 'EASY',
  organizationName: '',
  includeMissionHeader: true,
};

export function loadSettings(): AppSettings {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { ...DEFAULT_SETTINGS };
    }
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    }
  } catch {
    // ignore storage quota errors
  }
}
