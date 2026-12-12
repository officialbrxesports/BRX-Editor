import { resolveSystemLanguage, setActiveLanguage } from '../i18n';
import { UI_SCALE } from '../store/settingsTypes';
import type { SettingsData } from '../store/settingsTypes';

/** Pushes settings into the document (theme, UI scale) and the active language. */
export function applyDocumentSettings(s: SettingsData): void {
  const root = document.documentElement;
  const language = s.language === 'system' ? resolveSystemLanguage() : s.language;

  setActiveLanguage(language);
  root.setAttribute('data-theme', s.theme);
  root.style.setProperty('--ui-scale', String(UI_SCALE[s.uiSize]));
  root.lang = language;
}
