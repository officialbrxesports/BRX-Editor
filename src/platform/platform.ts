import { isElectron } from './electron';
import { isAndroid } from './capacitor';

export type PlatformName = 'Browser' | 'Electron' | 'Android';

export function detectPlatform(): PlatformName {
  if (isElectron()) return 'Electron';
  if (isAndroid()) return 'Android';
  return 'Browser';
}
