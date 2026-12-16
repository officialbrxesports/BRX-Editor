import { t } from '../../i18n';
import { loadImageMedia } from '../../engine/media';
import { pickFile } from '../../platform/filePicker';
import { useEditorStore } from '../../store/editorStore';
import { showToast } from '../../store/toastStore';

/** Media > Image: pick a file, read its size, add an Image layer. */
export async function importImageFromPicker(): Promise<void> {
  const file = await pickFile('image/*');
  if (file === null) return;
  try {
    const media = await loadImageMedia(file);
    useEditorStore.getState().importImageLayer(media, t('mediaImage'));
  } catch {
    showToast(t('importFailed'));
  }
}
