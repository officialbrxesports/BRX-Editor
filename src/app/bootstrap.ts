import { saveSettings } from '../store/settingsStorage';
import { useSettingsStore } from '../store/settingsStore';
import { pickSettings } from '../store/settingsTypes';
import { applyDocumentSettings } from './applySettings';
import { installBackNavigation } from './backNavigation';

/** Applies saved settings before the first render, then keeps document + storage in sync. */
export function bootstrapSettings(): void {
  applyDocumentSettings(pickSettings(useSettingsStore.getState()));

  useSettingsStore.subscribe((state) => {
    const data = pickSettings(state);
    applyDocumentSettings(data);
    saveSettings(data);
  });

  installBackNavigation();
}
