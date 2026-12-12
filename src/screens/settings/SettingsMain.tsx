import { useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { t } from '../../i18n';
import { ExportIcon, ImportIcon, TrashIcon } from '../../components/icons';
import { BoltIcon } from '../../components/navIcons';
import { useSettingsStore } from '../../store/settingsStore';
import { pickSettings } from '../../store/settingsTypes';
import { createBackupJson, downloadText, parseBackupJson } from './backup';
import { DeleteSettingsDialog } from './DeleteSettingsDialog';
import { autoSaveLabel, languageName, layoutLabel, themeLabel, uiSizeLabel } from './options';
import { ActionRow, ToggleRow, ValueRow } from './SettingsRows';
import type { SettingsPage } from './types';

// The reference app is Node Video v8.9.2; BRX Editor shows the same version string.
const APP_VERSION = 'v8.9.2';

interface SettingsMainProps {
  onOpen: (page: SettingsPage) => void;
}

export function SettingsMain({ onOpen }: SettingsMainProps) {
  const lockOrientation = useSettingsStore((s) => s.lockOrientation);
  const showTouches = useSettingsStore((s) => s.showTouches);
  const uiSize = useSettingsStore((s) => s.uiSize);
  const autoSave = useSettingsStore((s) => s.autoSave);
  const landscapeLayout = useSettingsStore((s) => s.landscapeLayout);
  const theme = useSettingsStore((s) => s.theme);
  const language = useSettingsStore((s) => s.language);
  const setLockOrientation = useSettingsStore((s) => s.setLockOrientation);
  const setShowTouches = useSettingsStore((s) => s.setShowTouches);
  const replaceSettings = useSettingsStore((s) => s.replaceSettings);
  const resetSettings = useSettingsStore((s) => s.resetSettings);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const exportBackup = () => {
    const data = pickSettings(useSettingsStore.getState());
    downloadText('brx-editor-settings-backup.json', createBackupJson(data));
  };

  const readBackup = async (input: HTMLInputElement) => {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    const data = parseBackupJson(await file.text());
    if (data === null) {
      window.alert(t('invalidBackup'));
      return;
    }
    replaceSettings(data);
  };

  const onFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    void readBackup(e.currentTarget);
  };

  const languageValue = language === 'system' ? t('systemLanguage') : languageName(language);

  return (
    <>
      <div className="sbody">
        <div className="sbrand">
          <BoltIcon className="sbrand__logo" />
          {/* TODO(next recording): real website link and logo; this is a placeholder. */}
          <span className="sbrand__link">github.com/officialbrxesports/BRX-Editor</span>
        </div>

        <div className="srow srow--links">
          <button
            type="button"
            className="srow__link srow__link--start"
            onClick={() => {
              // TODO(next recording): Privacy Policy page is not shown in the references.
            }}
          >
            {t('privacyPolicy')}
          </button>
          <button
            type="button"
            className="srow__link"
            onClick={() => {
              // TODO(next recording): Terms of Use page is not shown in the references.
            }}
          >
            {t('termsOfUse')}
          </button>
          <button
            type="button"
            className="srow__link srow__link--end"
            onClick={() => {
              // TODO(next recording): Licenses page is not shown in the references.
            }}
          >
            {t('licenses')}
          </button>
        </div>

        <ValueRow label={t('version')} value={APP_VERSION} plain />
        {/* TODO(next recording): orientation lock itself is wired in Phase 5. */}
        <ToggleRow
          label={t('lockOrientation')}
          checked={lockOrientation}
          onChange={setLockOrientation}
        />
        {/* TODO(next recording): the Show Touches overlay itself is built in Phase 5. */}
        <ToggleRow label={t('showTouches')} checked={showTouches} onChange={setShowTouches} />
        <ValueRow label={t('uiSize')} value={uiSizeLabel(uiSize)} onClick={() => onOpen('uiSize')} />
        <ValueRow
          label={t('autoSave')}
          value={autoSaveLabel(autoSave)}
          onClick={() => onOpen('autoSave')}
        />
        <ValueRow
          label={t('landscapeLayout')}
          value={layoutLabel(landscapeLayout)}
          onClick={() => onOpen('layout')}
        />
        <ValueRow label={t('colorTheme')} value={themeLabel(theme)} onClick={() => onOpen('theme')} />
        <ValueRow label={t('language')} value={languageValue} onClick={() => onOpen('language')} />
        <ActionRow icon={<ExportIcon />} label={t('exportBackup')} onClick={exportBackup} />
        <ActionRow
          icon={<ImportIcon />}
          label={t('importBackup')}
          onClick={() => fileRef.current?.click()}
        />
        <ActionRow
          icon={<TrashIcon />}
          label={t('deleteSettings')}
          onClick={() => setConfirmOpen(true)}
        />
        <input
          ref={fileRef}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={onFileChange}
        />
      </div>

      {confirmOpen ? (
        <DeleteSettingsDialog
          onCancel={() => setConfirmOpen(false)}
          onConfirm={() => {
            resetSettings();
            setConfirmOpen(false);
          }}
        />
      ) : null}
    </>
  );
}
