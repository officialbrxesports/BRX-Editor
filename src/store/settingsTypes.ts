import { LANGUAGE_IDS } from '../i18n';
import type { LanguageId } from '../i18n';
import { DEFAULT_THEME, THEME_IDS } from '../theme/themes';
import type { ThemeId } from '../theme/themes';

export const UI_SIZE_IDS = [
  'original',
  'big3',
  'big2',
  'big1',
  'medium',
  'small3',
  'small2',
  'small1',
] as const;
export type UiSizeId = (typeof UI_SIZE_IDS)[number];

// TODO(next recording): the exact scale of every UI Size is not shown in the references.
export const UI_SCALE: Record<UiSizeId, number> = {
  original: 1,
  big3: 1.3,
  big2: 1.2,
  big1: 1.1,
  medium: 0.9,
  small3: 0.85,
  small2: 0.8,
  small1: 0.75,
};

export const AUTO_SAVE_IDS = ['never', 'min15', 'min30'] as const;
export type AutoSaveId = (typeof AUTO_SAVE_IDS)[number];

export const LAYOUT_IDS = ['right', 'left'] as const;
export type LayoutId = (typeof LAYOUT_IDS)[number];

export type LanguageSetting = 'system' | LanguageId;
const LANGUAGE_SETTING_IDS: readonly LanguageSetting[] = ['system', ...LANGUAGE_IDS];

export interface SettingsData {
  lockOrientation: boolean;
  showTouches: boolean;
  uiSize: UiSizeId;
  autoSave: AutoSaveId;
  landscapeLayout: LayoutId;
  theme: ThemeId;
  language: LanguageSetting;
  snap: boolean;
  timecode: 'time' | 'frames';
}

export const DEFAULT_SETTINGS: SettingsData = {
  lockOrientation: false,
  showTouches: true,
  uiSize: 'original',
  autoSave: 'never',
  landscapeLayout: 'right',
  theme: DEFAULT_THEME,
  language: 'system',
  snap: true,
  timecode: 'time',
};

export function pickSettings(s: SettingsData): SettingsData {
  return {
    lockOrientation: s.lockOrientation,
    showTouches: s.showTouches,
    uiSize: s.uiSize,
    autoSave: s.autoSave,
    landscapeLayout: s.landscapeLayout,
    theme: s.theme,
    language: s.language,
    snap: s.snap,
    timecode: s.timecode,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function pick<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  if (typeof value === 'string') {
    const found = allowed.find((a) => a === value);
    if (found !== undefined) return found;
  }
  return fallback;
}

function bool(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

/** Validates unknown data (storage / backup file). Bad fields fall back to defaults. */
export function parseSettings(raw: unknown): SettingsData | null {
  if (!isRecord(raw)) return null;
  return {
    snap: bool(raw.snap, DEFAULT_SETTINGS.snap),
    timecode: pick(raw.timecode, ['time', 'frames'] as const, DEFAULT_SETTINGS.timecode),
    lockOrientation: bool(raw.lockOrientation, DEFAULT_SETTINGS.lockOrientation),
    showTouches: bool(raw.showTouches, DEFAULT_SETTINGS.showTouches),
    uiSize: pick(raw.uiSize, UI_SIZE_IDS, DEFAULT_SETTINGS.uiSize),
    autoSave: pick(raw.autoSave, AUTO_SAVE_IDS, DEFAULT_SETTINGS.autoSave),
    landscapeLayout: pick(raw.landscapeLayout, LAYOUT_IDS, DEFAULT_SETTINGS.landscapeLayout),
    theme: pick(raw.theme, THEME_IDS, DEFAULT_SETTINGS.theme),
    language: pick(raw.language, LANGUAGE_SETTING_IDS, DEFAULT_SETTINGS.language),
  };
}
