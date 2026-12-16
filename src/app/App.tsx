import { useEffect } from 'react';
import { ScreenHost } from './ScreenHost';
import { ExportOverlay } from '../components/ExportOverlay';
import { TouchOverlay } from '../components/TouchOverlay';
import { applyOrientationLock } from '../platform/orientation';
import { useSettingsStore } from '../store/settingsStore';

export function App() {
  // Changing the language remounts the screens so every t() call re-reads the new text.
  const language = useSettingsStore((s) => s.language);
  const lockOrientation = useSettingsStore((s) => s.lockOrientation);

  useEffect(() => {
    void applyOrientationLock(lockOrientation);
  }, [lockOrientation]);

  return (
    <>
      <ScreenHost key={language} />
      <TouchOverlay />
      <ExportOverlay />
    </>
  );
}
