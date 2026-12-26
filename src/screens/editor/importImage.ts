import { useImport } from '../../store/importStore';
import { t } from '../../i18n';
import { createId } from '../../engine/ids';
import { loadImageMedia, loadMediaFromBlob } from '../../engine/media';
import { pickFile } from '../../platform/filePicker';
import { useEditorStore } from '../../store/editorStore';
import { showToast } from '../../store/toastStore';

/** Media > Image: pick a file, read its size, add an Image layer. */
/** Video, audio file, or only the sound of a video. */
export async function importAvFromPicker(mode: 'video' | 'audio' | 'extract'): Promise<void> {
  const file = await pickFile(mode === 'audio' ? '.mp3,.wav,.m4a,.aac,.ogg,.flac,audio/*' : 'video/*');
  if (file === null) return;
  useImport.setState({ percent: 0 });
  try {
    // The extension tells the loader how to open the file again after saving.
    const name = mode === 'extract' ? `${file.name}.m4a` : file.name;
    const media = await loadMediaFromBlob(file, name, createId(), (percent) =>
      useImport.setState({ percent }),
    );
    const label = t(mode === 'video' ? 'mediaVideo' : 'mediaAudio');
    useEditorStore.getState().importImageLayer(media, label);
  } catch {
    showToast(t('importFailed'));
  } finally {
    useImport.setState({ percent: null });
  }
}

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
