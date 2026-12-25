import { bevel } from './textBevel';
import type { TextProps } from './textProps';

function canvasLike(model: HTMLCanvasElement) {
  const canvas = document.createElement('canvas');
  canvas.width = model.width;
  canvas.height = model.height;
  return { canvas, ctx: canvas.getContext('2d') };
}

/** The mask grown (radius > 0) or shrunk (radius < 0). */
function dilated(mask: HTMLCanvasElement, radius: number): HTMLCanvasElement {
  if (radius === 0) return mask;
  const { canvas, ctx } = canvasLike(mask);
  if (!ctx) return mask;
  ctx.drawImage(mask, 0, 0);
  ctx.globalCompositeOperation = radius < 0 ? 'destination-in' : 'source-over';
  for (let i = 0; i < 16; i += 1) {
    const a = (i / 16) * Math.PI * 2;
    ctx.drawImage(mask, Math.cos(a) * radius, Math.sin(a) * radius);
  }
  return canvas;
}

/** Blurred, shifted copy of the mask painted in one colour. */
function tinted(mask: HTMLCanvasElement, color: string, blur: number, dx = 0, dy = 0): HTMLCanvasElement {
  const { canvas, ctx } = canvasLike(mask);
  if (!ctx) return canvas;
  ctx.filter = blur > 0 ? `blur(${blur}px)` : 'none';
  ctx.drawImage(mask, dx, dy);
  ctx.filter = 'none';
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  return canvas;
}

function glow(mask: HTMLCanvasElement, p: TextProps, unit: number): HTMLCanvasElement {
  const grown = dilated(mask, (p.glOffset + p.glInner) * unit);
  const out = tinted(grown, p.glColor, p.glOuter * unit * 2);
  const ctx = out.getContext('2d');
  if (!ctx) return out;
  // Power shapes the falloff of the alpha.
  const image = ctx.getImageData(0, 0, out.width, out.height);
  for (let i = 3; i < image.data.length; i += 4) {
    if (image.data[i] === 0) continue;
    image.data[i] = Math.pow(Math.min(1, (image.data[i] / 255) * 2), p.glPower * 2) * 255;
  }
  ctx.putImageData(image, 0, 0);
  return out;
}

/** Composes shadow, glow, outline, fill and bevel, bottom to top. */
export function applyStyle(fill: HTMLCanvasElement, p: TextProps, fontPx: number): HTMLCanvasElement {
  if (!p.olOn && !p.glOn && !p.shOn && !p.bvOn) return fill;
  const { canvas, ctx } = canvasLike(fill);
  if (!ctx) return fill;
  const unit = fontPx * 0.2;
  if (p.shOn) {
    const shape = dilated(fill, p.shDilate * unit);
    // Offset Y points up.
    ctx.drawImage(tinted(shape, p.shColor, p.shSoft * unit, p.shX * unit, -p.shY * unit), 0, 0);
  }
  if (p.glOn) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(glow(fill, p, unit), 0, 0);
    ctx.globalCompositeOperation = 'source-over';
  }
  if (p.olOn) {
    ctx.drawImage(tinted(dilated(fill, p.olWidth * unit), p.olColor, p.olSoft * unit), 0, 0);
  }
  ctx.drawImage(fill, 0, 0);
  if (p.bvOn) ctx.drawImage(bevel(fill, p, fontPx), 0, 0);
  return canvas;
}
