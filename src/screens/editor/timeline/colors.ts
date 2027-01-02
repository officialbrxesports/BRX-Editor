/** The per-kind layer colours. */
export function clipColor(kind: string): string {
  if (kind === 'group') return '#5b4b8a';
  if (kind === 'video') return 'var(--clip-video)';
  if (kind === 'shape') return 'var(--clip-shape)';
  return kind === 'text3d' ? 'var(--clip-text3d)' : 'var(--clip-green)';
}
