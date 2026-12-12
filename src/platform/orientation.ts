import { ScreenOrientation } from '@capacitor/screen-orientation';
import { isAndroid } from './capacitor';

/**
 * Android: lock to the current orientation, or unlock (auto-rotate).
 * Browser / Electron desktop: nothing to do.
 */
export async function applyOrientationLock(lock: boolean): Promise<void> {
  if (!isAndroid()) return;
  try {
    if (lock) {
      const current = await ScreenOrientation.orientation();
      await ScreenOrientation.lock({ orientation: current.type });
    } else {
      await ScreenOrientation.unlock();
    }
  } catch {
    // Plugin unavailable: ignore.
  }
}
