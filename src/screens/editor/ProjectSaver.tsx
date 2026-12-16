import { useEffect } from 'react';
import { useSettingsStore } from '../../store/settingsStore';
import { saveCurrentProject } from '../../store/projectActions';

const AUTO_SAVE_MINUTES = { never: 0, min15: 15, min30: 30 } as const;

/**
 * Saves the open project: every 15 / 30 minutes (Settings > Auto Save) and always when the
 * editor is left. Assumption: "Never" only turns the timer off; leaving still saves.
 */
export function ProjectSaver() {
  const autoSave = useSettingsStore((s) => s.autoSave);

  useEffect(() => {
    const minutes = AUTO_SAVE_MINUTES[autoSave];
    if (minutes === 0) return;
    const id = window.setInterval(() => {
      void saveCurrentProject();
    }, minutes * 60_000);
    return () => window.clearInterval(id);
  }, [autoSave]);

  useEffect(
    () => () => {
      void saveCurrentProject();
    },
    [],
  );

  return null;
}
