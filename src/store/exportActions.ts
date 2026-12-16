import { ExportUnsupportedError, exportVideo } from '../engine/exporter';
import type { Project } from '../engine/project';
import { exportProjectZip, loadProject, projectFileName } from '../engine/storage/projectStore';
import { downloadBlob } from '../platform/download';
import { useExportStore } from './exportStore';

/** Renders and records the project, then offers the video file for download. */
export async function runVideoExport(project: Project): Promise<void> {
  const store = useExportStore.getState();
  if (store.job !== null) return;

  const controller = new AbortController();
  store.begin(project.name, controller);

  try {
    const result = await exportVideo(project, {
      signal: controller.signal,
      onProgress: (fraction) => useExportStore.getState().setProgress(fraction),
    });
    downloadBlob(result.blob, projectFileName(project.name, result.extension));
    useExportStore.getState().finish('done');
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      useExportStore.getState().close();
    } else if (error instanceof ExportUnsupportedError) {
      useExportStore.getState().finish('unsupported');
    } else {
      useExportStore.getState().finish('error');
    }
  }
}

/** Home "Export Video": loads the saved project, then exports it. */
export async function exportStoredVideo(id: string): Promise<void> {
  try {
    const project = await loadProject(id);
    if (project) await runVideoExport(project);
  } catch {
    // Loading failed: nothing to export.
  }
}

/** Home "Export Project(zip)". */
export async function exportStoredZip(id: string): Promise<void> {
  try {
    const result = await exportProjectZip(id);
    if (result) downloadBlob(result.blob, projectFileName(result.name, 'zip'));
  } catch {
    // Export failed: nothing is downloaded.
  }
}
