/** Shared time-to-x mapping of the ruler and the lanes, in percent of their width. */
export function timeToPercent(time: number, viewStart: number, span: number): number {
  return ((time - viewStart) / span) * 100;
}

// TODO(next recording): more hues when video layers arrive.
const COLORS = { video: '#583818', other: '#125c30', text3d: '#4b5a16' } as const;

export function clipColor(kind: string): string {
  return kind === 'text3d' ? COLORS.text3d : COLORS.other;
}
