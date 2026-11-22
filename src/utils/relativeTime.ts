/** "Just now", "5 min ago", "Yesterday"... for the Recent table. */
export function formatRelativeTime(iso: string, now: number = Date.now()): string {
  const time = new Date(iso).getTime();

  if (!Number.isFinite(time)) {
    return '—';
  }

  const seconds = Math.max(0, Math.round((now - time) / 1000));

  if (seconds < 45) return 'Just now';

  const minutes = Math.round(seconds / 60);

  if (minutes < 60) return `${minutes} min ago`;

  const hours = Math.round(minutes / 60);

  if (hours < 24) return `${hours} h ago`;

  const days = Math.round(hours / 24);

  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;

  return new Date(time).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
