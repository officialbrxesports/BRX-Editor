import type { SortKey } from '../../store/homeStore';
import type { ProjectItem } from '../../store/projectsData';

/** Descending order (arrow down): newest first, or biggest first. */
export function sortItems(items: readonly ProjectItem[], key: SortKey): ProjectItem[] {
  return [...items].sort((a, b) =>
    key === 'time' ? b.modified - a.modified : b.sizeMb - a.sizeMb,
  );
}

/** M/D/YYYY H:mm, like the reference (e.g. 10/19/2026 9:23). */
export function formatDate(ms: number): string {
  const d = new Date(ms);
  const minutes = String(d.getMinutes()).padStart(2, '0');
  return `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()} ${d.getHours()}:${minutes}`;
}

export function formatSize(mb: number): string {
  return `${mb.toFixed(1)}M`;
}
