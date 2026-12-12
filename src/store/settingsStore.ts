import { create } from 'zustand';
import type { ThemeId } from '../theme/themes';
import { loadSettings } from './settingsStorage';
import { DEFAULT_SETTINGS } from './settingsTypes';
import type {
  AutoSaveId,
  LanguageSetting,
  LayoutId,
  SettingsData,
  UiSizeId,
} from './settingsTypes';

interface SettingsState extends SettingsData {
  setLockOrientation: (value: boolean) => void;
  setShowTouches: (value: boolean) => void;
  setUiSize: (value: UiSizeId) => void;
  setAutoSave: (value: AutoSaveId) => void;
  setLandscapeLayout: (value: LayoutId) => void;
  setTheme: (value: ThemeId) => void;
  setLanguageSetting: (value: LanguageSetting) => void;
  replaceSettings: (data: SettingsData) => void;
  resetSettings: () => void;
}

export const useSettingsStore = create<SettingsState>()((set) => ({
  ...loadSettings(),
  setLockOrientation: (lockOrientation) => set({ lockOrientation }),
  setShowTouches: (showTouches) => set({ showTouches }),
  setUiSize: (uiSize) => set({ uiSize }),
  setAutoSave: (autoSave) => set({ autoSave }),
  setLandscapeLayout: (landscapeLayout) => set({ landscapeLayout }),
  setTheme: (theme) => set({ theme }),
  setLanguageSetting: (language) => set({ language }),
  replaceSettings: (data) => set({ ...data }),
  resetSettings: () => set({ ...DEFAULT_SETTINGS }),
}));
