export type KeyMode = 'linear' | 'bezier' | 'hold';
/** CSS cubic-bezier control points: x1, y1, x2, y2. */
export type Curve = [number, number, number, number];

const at = (a: number, b: number, s: number): number =>
  3 * (1 - s) * (1 - s) * s * a + 3 * (1 - s) * s * s * b + s * s * s;

/** Eased progress for linear progress `x` in 0..1. */
export function easeAt(curve: Curve, x: number): number {
  const [x1, y1, x2, y2] = curve;
  let s = x;
  for (let i = 0; i < 8; i += 1) {
    const slope = (at(x1, x2, s + 1e-4) - at(x1, x2, s)) / 1e-4;
    if (Math.abs(slope) < 1e-5) break;
    s = Math.min(1, Math.max(0, s - (at(x1, x2, s) - x) / slope));
  }
  if (Math.abs(at(x1, x2, s) - x) > 1e-4) {
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 24; i += 1) {
      s = (lo + hi) / 2;
      if (at(x1, x2, s) < x) lo = s;
      else hi = s;
    }
  }
  return at(y1, y2, s);
}
