export const BEAT_FIELDS = ['beatFlash', 'beatGlow', 'beatGhost', 'beatRgb', 'beatGlitch'] as const;
export type BeatField = (typeof BEAT_FIELDS)[number];
export const isBeatField = (field: string): field is BeatField =>
  (BEAT_FIELDS as readonly string[]).includes(field);
