import { en } from './lang/en';
import type { Dict, StringKey } from './lang/en';
import { editorEn, editorStrings } from './lang/editor';
import type { EditorKey } from './lang/editor';
import { exportEn, exportStrings } from './lang/exportStrings';
import type { ExportKey } from './lang/exportStrings';
import { inspectorEn, inspectorStrings } from './lang/inspectorStrings';
import type { InspectorKey } from './lang/inspectorStrings';
import { keyframeEn, keyframeStrings } from './lang/keyframeStrings';
import type { KeyframeKey } from './lang/keyframeStrings';
import { layerEn, layerStrings } from './lang/layerStrings';
import type { LayerTextKey } from './lang/layerStrings';
import { mediaEn, mediaStrings } from './lang/mediaStrings';
import type { MediaKey } from './lang/mediaStrings';
import { timelineStrings } from './lang/timelineStrings';
import type { TimelineKey } from './lang/timelineStrings';
import { fxStrings } from './lang/fxStrings';
import type { FxKey } from './lang/fxStrings';
import { moreStrings } from './lang/more';
import { zh } from './lang/zh';
import { ja } from './lang/ja';
import { ko } from './lang/ko';
import { ru } from './lang/ru';
import { fr } from './lang/fr';
import { de } from './lang/de';
import { es } from './lang/es';
import { ar } from './lang/ar';
import { pt } from './lang/pt';

export type { StringKey };
/** Every translatable key (base + Phase 5 + editor strings). */
export type TKey =
  | StringKey
  | EditorKey
  | LayerTextKey
  | MediaKey
  | InspectorKey
  | KeyframeKey
  | ExportKey
  | TimelineKey
  | FxKey;

export const LANGUAGE_IDS = ['en', 'zh', 'ja', 'ko', 'ru', 'fr', 'de', 'es', 'ar', 'pt'] as const;
export type LanguageId = (typeof LANGUAGE_IDS)[number];

const dictionaries: Record<LanguageId, Partial<Dict>> = {
  en,
  zh,
  ja,
  ko,
  ru,
  fr,
  de,
  es,
  ar,
  pt,
};

let current: LanguageId = 'en';

export function setActiveLanguage(id: LanguageId): void {
  current = id;
}

export function resolveSystemLanguage(): LanguageId {
  const raw = typeof navigator !== 'undefined' ? navigator.language : 'en';
  const code = raw.slice(0, 2).toLowerCase();
  const found = LANGUAGE_IDS.find((id) => id === code);
  return found ?? 'en';
}

export function t(key: TKey): string {
  // Order: current language, then English fallbacks.
  const lookups: readonly Partial<Record<string, string>>[] = [
    dictionaries[current],
    moreStrings[current],
    editorStrings[current],
    layerStrings[current],
    mediaStrings[current],
    inspectorStrings[current],
    keyframeStrings[current],
    exportStrings[current],
    timelineStrings[current],
    timelineStrings.en,
    fxStrings[current],
    fxStrings.en,
    en,
    editorEn,
    layerEn,
    mediaEn,
    inspectorEn,
    keyframeEn,
    exportEn,
  ];
  for (const table of lookups) {
    const value = table[key];
    if (value !== undefined) return value;
  }
  return key;
}