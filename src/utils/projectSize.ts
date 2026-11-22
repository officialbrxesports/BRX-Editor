// How much saved work a project holds (shown in the Recent table).
// The work is kept in the browser's storage under the project's id.

const PREFIX = 'brx-editor-workspace-';

export function getStoredProjectBytes(projectId: string): number {
  try {
    const main = PREFIX + projectId;
    let total = 0;

    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index);

      // The project's own entry, and its extras (bookmarks, work area).
      if (key && (key === main || key.startsWith(main + ':'))) {
        total += localStorage.getItem(key)?.length ?? 0;
      }
    }

    return total;
  } catch {
    return 0;
  }
}

export function formatBytes(bytes: number): string {
  if (bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
