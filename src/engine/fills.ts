import type { FillId } from './layers';

const SIZE = 512;
const cache = new Map<FillId, HTMLCanvasElement>();

// TODO(next recording): fill parameters (colours, counts, speeds) are not shown yet, so each
// pattern is drawn with fixed values that follow the thumbnails of screenshot 08.
function paint(ctx: CanvasRenderingContext2D, id: FillId): void {
  const s = SIZE;
  switch (id) {
    case 'solid': {
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, s, s);
      break;
    }
    case 'gradient': {
      const g = ctx.createLinearGradient(0, 0, 0, s);
      g.addColorStop(0, '#fff');
      g.addColorStop(1, '#222');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s, s);
      break;
    }
    case 'fourColor': {
      // Corners: top-left green, top-right blue, bottom-left red, bottom-right yellow.
      const img = ctx.createImageData(s, s);
      for (let y = 0; y < s; y += 1) {
        const v = y / (s - 1);
        for (let x = 0; x < s; x += 1) {
          const u = x / (s - 1);
          const i = (y * s + x) * 4;
          img.data[i] = v * 255;
          img.data[i + 1] = ((1 - u) * (1 - v) + u * v) * 255;
          img.data[i + 2] = u * (1 - v) * 255;
          img.data[i + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
      break;
    }
    case 'radialRays': {
      ctx.fillStyle = '#fff';
      for (let i = 0; i < 12; i += 1) {
        ctx.beginPath();
        ctx.moveTo(s / 2, s / 2);
        ctx.arc(s / 2, s / 2, s, (i * 30 * Math.PI) / 180, ((i * 30 + 15) * Math.PI) / 180);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
    case 'glowingRays': {
      const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s * 0.7);
      g.addColorStop(0, 'rgba(255,255,255,0.45)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s, s);
      break;
    }
    case 'grid': {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (let y = 0; y < s; y += s / 10) ctx.fillRect(0, y, s, 2);
      break;
    }
    case 'checker': {
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#888';
      ctx.fillRect(0, 0, s / 2, s / 2);
      ctx.fillRect(s / 2, s / 2, s / 2, s / 2);
      break;
    }
    case 'cardWipe': {
      for (let i = 0; i < 16; i += 1) {
        ctx.fillStyle = i % 2 === 0 ? '#fff' : '#777';
        ctx.fillRect(0, (i * s) / 16, s, s / 16);
      }
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(s / 2, 0, s / 2, s);
      break;
    }
    case 'stripes': {
      ctx.fillStyle = '#111';
      ctx.fillRect(0, 0, s, s);
      ctx.save();
      ctx.translate(s / 2, s / 2);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#fff';
      for (let y = -s; y < s; y += s / 6) ctx.fillRect(-s, y, 2 * s, s / 12);
      ctx.restore();
      break;
    }
    case 'dots': {
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#111';
      const cell = s / 12;
      for (let k = 0; k <= 12; k += 1) {
        ctx.fillRect(k * cell - 2, 0, 4, s);
        ctx.fillRect(0, k * cell - 2, s, 4);
      }
      break;
    }
    case 'speedLine': {
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 120; i += 1) {
        const a = (i * 3 * Math.PI) / 180;
        ctx.beginPath();
        ctx.moveTo(s / 2 + Math.cos(a) * s * 0.35, s / 2 + Math.sin(a) * s * 0.35);
        ctx.lineTo(s / 2 + Math.cos(a) * s * 0.8, s / 2 + Math.sin(a) * s * 0.8);
        ctx.stroke();
      }
      break;
    }
    case 'heartSpread': {
      ctx.fillStyle = '#f0405f';
      ctx.fillRect(0, 0, s, s);
      break;
    }
  }
}

/** A square canvas holding the pattern; it is stretched over the layer rectangle. */
export function fillCanvas(id: FillId): HTMLCanvasElement {
  const cached = cache.get(id);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  if (ctx) paint(ctx, id);
  cache.set(id, canvas);
  return canvas;
}
