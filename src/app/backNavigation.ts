import { App as CapApp } from '@capacitor/app';
import { isAndroid } from '../platform/capacitor';
import { handleBack } from '../platform/backStack';
import { useNavStore } from '../store/navStore';

function goBack(): void {
  if (handleBack()) return;
  const nav = useNavStore.getState();
  if (nav.stack.length > 1) {
    nav.pop();
    return;
  }
  if (isAndroid()) void CapApp.exitApp();
}

function isTypingTarget(target: EventTarget | null): boolean {
  return target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement;
}

/** Esc (desktop) and the hardware Back button (Android) both go "back". */
export function installBackNavigation(): void {
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || isTypingTarget(e.target)) return;
    goBack();
  });

  if (isAndroid()) {
    void CapApp.addListener('backButton', () => {
      goBack();
    });
  }
}
