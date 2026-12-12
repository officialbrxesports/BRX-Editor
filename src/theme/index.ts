export type ThemeId = 'dark';

export const DEFAULT_THEME: ThemeId = 'dark';

export function applyTheme(theme: ThemeId): void {
  document.documentElement.setAttribute('data-theme', theme);
}
