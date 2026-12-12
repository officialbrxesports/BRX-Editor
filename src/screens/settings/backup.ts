import { parseSettings } from '../../store/settingsTypes';
import type { SettingsData } from '../../store/settingsTypes';

export function createBackupJson(data: SettingsData): string {
  return JSON.stringify(
    { app: 'brx-editor', kind: 'settings-backup', version: 1, settings: data },
    null,
    2,
  );
}

export function parseBackupJson(text: string): SettingsData | null {
  try {
    const raw = JSON.parse(text) as unknown;
    if (typeof raw !== 'object' || raw === null) return null;
    const record = raw as Record<string, unknown>;
    if (record.app !== 'brx-editor' || record.kind !== 'settings-backup') return null;
    return parseSettings(record.settings);
  } catch {
    return null;
  }
}

// TODO(next recording): on Android the anchor-download trick may not save a file; a
// Capacitor Filesystem/Share based export is needed there.
export function downloadText(filename: string, text: string): void {
  const blob = new Blob([text], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
