import { hexToRgb } from './color';
import type { TextProps } from './textProps';

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

/** Lights a height map made from the blurred glyph alpha. Returns a canvas of the same size. */
export function bevel(mask: HTMLCanvasElement, p: TextProps, fontPx: number): HTMLCanvasElement {
  const { width: w, height: h } = mask;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const ctx = out.getContext('2d');
  const source = mask.getContext('2d');
  const radius = Math.max(1, p.bvWidth * fontPx * 0.25);
  if (!ctx || !source) return out;

  ctx.filter = `blur(${radius / 2}px)`;
  ctx.drawImage(mask, 0, 0);
  const blurred = ctx.getImageData(0, 0, w, h).data;
  const fill = source.getImageData(0, 0, w, h).data;
  const image = ctx.createImageData(w, h);

  const inner = p.bvType === 'inner';
  const heights = new Float32Array(w * h);
  for (let i = 0; i < w * h; i += 1) {
    const b = blurred[i * 4 + 3] / 255 + p.bvOffset;
    const v = clamp01(inner ? (b - 0.5) * 2 : b * 2);
    heights[i] = v + (Math.sin((v * Math.PI) / 2) - v) * p.bvRound;
  }

  const az = (p.bvAzim * Math.PI) / 180;
  const el = (p.bvElev * Math.PI) / 180;
  const lx = Math.cos(el) * Math.cos(az);
  const ly = -Math.cos(el) * Math.sin(az);
  const lz = Math.sin(el);
  const half = Math.hypot(lx, ly, lz + 1) || 1;
  const spec = hexToRgb(p.bvSpecColor);
  const tint = hexToRgb(p.color);
  const depth = p.bvAmount * radius * 2;

  for (let y = 1; y < h - 1; y += 1) {
    for (let x = 1; x < w - 1; x += 1) {
      const i = y * w + x;
      const a = fill[i * 4 + 3] / 255;
      const cover = inner ? a : heights[i] > 0.01 ? 1 - a : 0;
      if (cover <= 0) continue;
      let nx = ((heights[i - 1] - heights[i + 1]) / 2) * depth;
      let ny = ((heights[i - w] - heights[i + w]) / 2) * depth;
      const len = Math.hypot(nx, ny, 1);
      nx /= len;
      ny /= len;
      const nz = 1 / len;
      const light = p.bvAmbient + p.bvDiffuse * Math.max(0, nx * lx + ny * ly + nz * lz);
      const gloss =
        Math.pow(Math.max(0, (nx * lx + ny * ly + nz * (lz + 1)) / half), p.bvSpecPow) *
        p.bvReflect *
        0.1;
      for (let c = 0; c < 3; c += 1) {
        const base = inner && a > 0 ? fill[i * 4 + c] : tint[c];
        image.data[i * 4 + c] = base * light + spec[c] * gloss;
      }
      image.data[i * 4 + 3] = cover * 255;
    }
  }
  ctx.filter = 'none';
  ctx.putImageData(image, 0, 0);
  return out;
}
