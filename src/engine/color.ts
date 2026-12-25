export interface Hsb {
  h: number;
  s: number;
  b: number;
}

export function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1, 7), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHex(r: number, g: number, b: number): string {
  return `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
}

export function hexToHsb(hex: string): Hsb {
  const [r, g, b] = hexToRgb(hex).map((v) => v / 255);
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  let h = 0;
  if (d > 0) {
    if (max === r) h = ((g - b) / d + 6) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
  }
  return { h: h * 60, s: max === 0 ? 0 : (d / max) * 100, b: max * 100 };
}

export function hsbToHex({ h, s, b }: Hsb): string {
  const f = (n: number): number => {
    const k = (n + h / 60) % 6;
    return (b / 100) * (1 - (s / 100) * Math.max(0, Math.min(k, 4 - k, 1))) * 255;
  };
  return rgbToHex(f(5), f(3), f(1));
}

export const alphaOf = (hex: string): number =>
  hex.length > 7 ? Math.round((parseInt(hex.slice(7, 9), 16) / 255) * 100) : 100;

export const withAlpha = (hex: string, alpha: number): string =>
  hex.slice(0, 7) + (alpha >= 100 ? '' : Math.round(alpha * 2.55).toString(16).padStart(2, '0'));
