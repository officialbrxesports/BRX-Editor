/** Shared time-to-x mapping of the ruler and the lanes, in percent of their width. */
export function timeToPercent(
  time: number,
  viewStart: number,
  span: number,
): number {
  return ((time - viewStart) / span) * 100;
}

export function clipColor(kind: string): string {
  if (kind === "shape") return "var(--clip-shape)";
  if (kind === "group") return "#666";
  if (kind === "video") return "var(--clip-video)";
  return kind === "text3d" ? "var(--clip-text3d)" : "var(--clip-green)";
}
