import './settings.css';
import { useState } from 'react';
import { t } from '../../i18n';
import { useBackHandler } from '../../platform/useBackHandler';
import { useNavStore } from '../../store/navStore';
import { useSettingsStore } from '../../store/settingsStore';
import { OptionPage } from './OptionPage';
import {
  autoSaveOptions,
  languageOptions,
  layoutOptions,
  themeOptions,
  uiSizeOptions,
} from './options';
import { SettingsHeader } from './SettingsHeader';
import { SettingsMain } from './SettingsMain';
import type { SettingsPage } from './types';

export function SettingsScreen() {
  const pop = useNavStore((s) => s.pop);
  const [page, setPage] = useState<SettingsPage>('main');

  const setUiSize = useSettingsStore((s) => s.setUiSize);
  const setAutoSave = useSettingsStore((s) => s.setAutoSave);
  const setLandscapeLayout = useSettingsStore((s) => s.setLandscapeLayout);
  const setTheme = useSettingsStore((s) => s.setTheme);
  const setLanguageSetting = useSettingsStore((s) => s.setLanguageSetting);

  // Back / Esc inside a sub-page returns to the main Settings list.
  useBackHandler(() => {
    if (page !== 'main') {
      setPage('main');
      return true;
    }
    return false;
  });

  const backToMain = () => setPage('main');

  switch (page) {
    case 'uiSize':
      return (
        <OptionPage
          title={t('uiSize')}
          options={uiSizeOptions()}
          onBack={backToMain}
          onSelect={(id) => {
            setUiSize(id);
            backToMain();
          }}
        />
      );
    case 'autoSave':
      return (
        <OptionPage
          title={t('autoSave')}
          options={autoSaveOptions()}
          onBack={backToMain}
          onSelect={(id) => {
            setAutoSave(id);
            backToMain();
          }}
        />
      );
    case 'layout':
      return (
        <OptionPage
          title={t('landscapeLayout')}
          options={layoutOptions()}
          onBack={backToMain}
          onSelect={(id) => {
            setLandscapeLayout(id);
            backToMain();
          }}
        />
      );
    case 'theme':
      return (
        <OptionPage
          title={t('colorTheme')}
          options={themeOptions()}
          onBack={backToMain}
          onSelect={(id) => {
            setTheme(id);
            backToMain();
          }}
        />
      );
    case 'language':
      return (
        <OptionPage
          title={t('language')}
          options={languageOptions()}
          onBack={backToMain}
          onSelect={(id) => {
            setLanguageSetting(id);
            backToMain();
          }}
        />
      );
    case 'main':
      return (
        <div className="settings">
          <SettingsHeader title={t('settingTitle')} onBack={pop} />
          <SettingsMain onOpen={setPage} />
        </div>
      );
  }
}
