import { en } from './lang/en';
import type { Dict, StringKey } from './lang/en';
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

export function t(key: StringKey): string {
  const dict = dictionaries[current];
  const extra = moreStrings[current];
  return dict[key] ?? extra[key] ?? en[key];
}
