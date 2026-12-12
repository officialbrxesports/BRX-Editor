import { LANGUAGE_IDS, t } from '../../i18n';
import type { LanguageId } from '../../i18n';
import { THEME_IDS, THEME_LABEL_KEYS } from '../../theme/themes';
import type { ThemeId } from '../../theme/themes';
import { AUTO_SAVE_IDS, LAYOUT_IDS, UI_SIZE_IDS } from '../../store/settingsTypes';
import type { AutoSaveId, LayoutId, UiSizeId } from '../../store/settingsTypes';

export interface Option<T extends string> {
  id: T;
  label: string;
}

// Language names are shown in English, like the reference.
const LANGUAGE_NAMES: Record<LanguageId, string> = {
  en: 'English',
  zh: 'Chinese',
  ja: 'Japanese',
  ko: 'Korean',
  ru: 'Russian',
  fr: 'French',
  de: 'German',
  es: 'Spanish',
  ar: 'Arabic',
  pt: 'Portuguese',
};

export function languageName(id: LanguageId): string {
  return LANGUAGE_NAMES[id];
}

export function uiSizeLabel(id: UiSizeId): string {
  switch (id) {
    case 'original':
      return t('sizeOriginal');
    case 'big3':
      return `${t('sizeBig')}3`;
    case 'big2':
      return `${t('sizeBig')}2`;
    case 'big1':
      return `${t('sizeBig')}1`;
    case 'medium':
      return t('sizeMedium');
    case 'small3':
      return `${t('sizeSmall')}3`;
    case 'small2':
      return `${t('sizeSmall')}2`;
    case 'small1':
      return `${t('sizeSmall')}1`;
  }
}

export function autoSaveLabel(id: AutoSaveId): string {
  switch (id) {
    case 'never':
      return t('autoNever');
    case 'min15':
      return `15 ${t('minutes')}`;
    case 'min30':
      return `30 ${t('minutes')}`;
  }
}

export function layoutLabel(id: LayoutId): string {
  return id === 'right' ? t('rightHand') : t('leftHand');
}

export function themeLabel(id: ThemeId): string {
  return t(THEME_LABEL_KEYS[id]);
}

export function uiSizeOptions(): Option<UiSizeId>[] {
  return UI_SIZE_IDS.map((id) => ({ id, label: uiSizeLabel(id) }));
}

export function autoSaveOptions(): Option<AutoSaveId>[] {
  return AUTO_SAVE_IDS.map((id) => ({ id, label: autoSaveLabel(id) }));
}

export function layoutOptions(): Option<LayoutId>[] {
  return LAYOUT_IDS.map((id) => ({ id, label: layoutLabel(id) }));
}

export function themeOptions(): Option<ThemeId>[] {
  return THEME_IDS.map((id) => ({ id, label: themeLabel(id) }));
}

export function languageOptions(): Option<LanguageId>[] {
  return LANGUAGE_IDS.map((id) => ({ id, label: languageName(id) }));
}
