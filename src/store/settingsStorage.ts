import { DEFAULT_SETTINGS, parseSettings } from './settingsTypes';
import type { SettingsData } from './settingsTypes';

const STORAGE_KEY = 'brx-editor-settings-v1';

export function loadSettings(): SettingsData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) return DEFAULT_SETTINGS;
    const parsed = parseSettings(JSON.parse(raw) as unknown);
    return parsed ?? DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(data: SettingsData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Storage unavailable: settings just won't persist.
  }
}
