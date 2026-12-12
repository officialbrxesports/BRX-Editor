import type { StringKey } from '../i18n';

export const THEME_IDS = [
  'default',
  'dark',
  'light',
  'blackPink',
  'darkPurple',
  'lightBlue',
  'darkGreen',
  'darkGolden',
  'redYellow',
] as const;

export type ThemeId = (typeof THEME_IDS)[number];

export const DEFAULT_THEME: ThemeId = 'default';

export const THEME_LABEL_KEYS: Record<ThemeId, StringKey> = {
  default: 'themeDefault',
  dark: 'themeDark',
  light: 'themeLight',
  blackPink: 'themeBlackPink',
  darkPurple: 'themeDarkPurple',
  lightBlue: 'themeLightBlue',
  darkGreen: 'themeDarkGreen',
  darkGolden: 'themeDarkGolden',
  redYellow: 'themeRedYellow',
};
