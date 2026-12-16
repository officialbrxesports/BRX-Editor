import { t } from '../i18n';
import { importProjectZip, loadProject, saveProject } from '../engine/storage/projectStore';
import { pickFile } from '../platform/filePicker';
import { useEditorStore } from './editorStore';
import { useLibraryStore } from './libraryStore';
import { useNavStore } from './navStore';

/** Opens a saved project in the editor. */
export async function openProject(id: string): Promise<void> {
  try {
    const project = await loadProject(id);
    if (!project) return;
    const editor = useEditorStore.getState();
    editor.newProject(); // resets history, selection and open dialogs
    useEditorStore.setState({ project });
    useNavStore.getState().push('editor');
  } catch {
    window.alert(t('projectImportFailed'));
  }
}

/** Saves the project that is open in the editor (skipped when nothing changed). */
export async function saveCurrentProject(): Promise<void> {
  try {
    const saved = await saveProject(useEditorStore.getState().project);
    if (saved) await useLibraryStore.getState().refresh();
  } catch {
    // Storage unavailable: the project stays only in memory.
  }
}

/** Home > Import > Load Project(Zip). */
export async function importZipFromPicker(): Promise<void> {
  const file = await pickFile('.zip,application/zip');
  if (file === null) return;
  try {
    await importProjectZip(file);
    await useLibraryStore.getState().refresh();
  } catch {
    window.alert(t('projectImportFailed'));
  }
}
