import { hexToRgb } from './color';
import { valueOf } from './fx';
import type { Effect } from './fx';
import { defOf } from './fxCatalog';
import type { Layer } from './layers';
import { shapeCanvas } from './shapeRender';
import type { ShapeType } from './shapes';

type Ctx = CanvasRenderingContext2D;

function make(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, w);
  canvas.height = Math.max(1, h);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No 2D canvas');
  return [canvas, ctx];
}

/** A changed copy made by changing the pixel bytes. */
function pixels(src: HTMLCanvasElement, change: (d: Uint8ClampedArray, w: number, h: number) => void): HTMLCanvasElement {
  const [out, c] = make(src.width, src.height);
  c.drawImage(src, 0, 0);
  const image = c.getImageData(0, 0, out.width, out.height);
  change(image.data, out.width, out.height);
  c.putImageData(image, 0, 0);
  return out;
}

const each = (src: HTMLCanvasElement, rgb: (r: number, g: number, b: number) => [number, number, number]) =>
  pixels(src, (d) => {
    for (let i = 0; i < d.length; i += 4) [d[i], d[i + 1], d[i + 2]] = rgb(d[i], d[i + 1], d[i + 2]);
  });

function filtered(src: HTMLCanvasElement, filter: string): HTMLCanvasElement {
  const [out, c] = make(src.width, src.height);
  c.filter = filter;
  c.drawImage(src, 0, 0);
  return out;
}

/** Average of `count` copies, each placed by `place`. */
function smear(src: HTMLCanvasElement, count: number, place: (c: Ctx, t: number) => void): HTMLCanvasElement {
  const [out, c] = make(src.width, src.height);
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < count; i += 1) {
    c.save();
    c.globalAlpha = 1 / count;
    place(c, i / (count - 1) - 0.5);
    c.drawImage(src, 0, 0);
    c.restore();
  }
  return out;
}

const BLENDS: Record<string, GlobalCompositeOperation> = {
  Normal: 'source-over',
  Multiply: 'multiply',
  Screen: 'screen',
  Overlay: 'overlay',
  Add: 'lighter',
};

function one(src: HTMLCanvasElement, e: Effect): HTMLCanvasElement {
  const num = (k: string) => Number(valueOf(e, k));
  const text = (k: string) => String(valueOf(e, k));
  const { width: w, height: h } = src;
  const size = Math.max(w, h);
  const [out, c] = make(w, h);
  switch (e.type) {
    case 'gaussian':
      return filtered(src, `blur(${num('radius') * size * 0.1}px)`);
    case 'dirblur': {
      const a = (num('angle') * Math.PI) / 180;
      const d = num('amount') * size * 0.2;
      return smear(src, 16, (g, t) => g.translate(Math.cos(a) * d * t, -Math.sin(a) * d * t));
    }
    case 'radblur':
      return smear(src, 16, (g, t) => {
        const s = 1 + (t + 0.5) * num('amount') * 0.3;
        g.translate(w / 2, h / 2);
        g.scale(s, s);
        g.translate(-w / 2, -h / 2);
      });
    case 'glow': {
      const limit = num('threshold') * 255;
      const [r, g, b] = hexToRgb(text('color'));
      const bright = each(src, (x, y, z) =>
        Math.max(x, y, z) >= limit ? [(x * r) / 255, (y * g) / 255, (z * b) / 255] : [0, 0, 0],
      );
      c.drawImage(src, 0, 0);
      c.globalCompositeOperation = 'lighter';
      c.filter = `blur(${num('radius') * size * 0.1}px)`;
      for (let left = num('intensity'); left > 0; left -= 1) {
        c.globalAlpha = Math.min(1, left);
        c.drawImage(bright, 0, 0);
      }
      return out;
    }
    case 'sharpen':
      return pixels(src, (d) => {
        const s = d.slice();
        const amount = num('amount');
        for (let y = 1; y < h - 1; y += 1) {
          for (let x = 1; x < w - 1; x += 1) {
            const i = (y * w + x) * 4;
            for (let k = i; k < i + 3; k += 1) {
              d[k] = s[k] + amount * (4 * s[k] - s[k - 4] - s[k + 4] - s[k - w * 4] - s[k + w * 4]);
            }
          }
        }
      });
    case 'pixelate': {
      const cell = Math.max(1, num('size') * size);
      const [small, s] = make(Math.round(w / cell), Math.round(h / cell));
      s.drawImage(src, 0, 0, small.width, small.height);
      c.imageSmoothingEnabled = false;
      c.drawImage(small, 0, 0, w, h);
      return out;
    }
    case 'vignette': {
      c.drawImage(src, 0, 0);
      const outer = Math.hypot(w, h) / 2;
      const shade = c.createRadialGradient(w / 2, h / 2, outer * (1 - num('softness')) * 0.9, w / 2, h / 2, outer);
      shade.addColorStop(0, 'rgba(0,0,0,0)');
      shade.addColorStop(1, `rgba(0,0,0,${num('amount')})`);
      c.globalCompositeOperation = 'source-atop';
      c.fillStyle = shade;
      c.fillRect(0, 0, w, h);
      return out;
    }
    case 'chroma': {
      const a = (num('angle') * Math.PI) / 180;
      const dx = Math.round(Math.cos(a) * num('amount') * size * 0.03);
      const dy = Math.round(-Math.sin(a) * num('amount') * size * 0.03);
      return pixels(src, (d) => {
        const s = d.slice();
        for (let y = 0; y < h; y += 1) {
          for (let x = 0; x < w; x += 1) {
            const i = (y * w + x) * 4;
            const at = (sx: number, sy: number) =>
              (Math.min(h - 1, Math.max(0, sy)) * w + Math.min(w - 1, Math.max(0, sx))) * 4;
            d[i] = s[at(x - dx, y - dy)];
            d[i + 2] = s[at(x + dx, y + dy) + 2];
          }
        }
      });
    }
    case 'noise':
      return pixels(src, (d) => {
        for (let i = 0; i < d.length; i += 4) {
          const v = Math.sin(i * 12.9898) * 43758.5453;
          const n = (v - Math.floor(v) - 0.5) * num('amount') * 255;
          d[i] += n;
          d[i + 1] += n;
          d[i + 2] += n;
        }
      });
    case 'posterize': {
      const step = 255 / (Math.round(num('levels')) - 1);
      const q = (v: number) => Math.round(v / step) * step;
      return each(src, (r, g, b) => [q(r), q(g), q(b)]);
    }
    case 'invert':
      return filtered(src, `invert(${num('amount')})`);
    case 'wave': {
      for (let y = 0; y < h; y += 2) {
        const dx = Math.sin((y / h) * num('frequency') * Math.PI * 2 + num('phase') * Math.PI * 2) * num('amount') * w * 0.1;
        c.drawImage(src, 0, y, w, 2, dx, y, w, 2);
      }
      return out;
    }
    case 'mirror': {
      const flat = text('axis') === 'Horizontal';
      const middle = (flat ? w : h) * (0.5 + num('offset'));
      c.drawImage(src, 0, 0);
      c.beginPath();
      if (flat) c.rect(middle, 0, w - middle, h);
      else c.rect(0, middle, w, h - middle);
      c.clip();
      c.clearRect(0, 0, w, h);
      c.translate(flat ? middle * 2 : 0, flat ? 0 : middle * 2);
      c.scale(flat ? -1 : 1, flat ? 1 : -1);
      c.drawImage(src, 0, 0);
      return out;
    }
    case 'tile': {
      const count = Math.max(1, Math.round(num('count')));
      for (let y = 0; y < count; y += 1) {
        for (let x = 0; x < count; x += 1) c.drawImage(src, (x * w) / count, (y * h) / count, w / count, h / count);
      }
      return out;
    }
    case 'bricon':
      return filtered(src, `brightness(${1 + num('brightness')}) contrast(${num('contrast')})`);
    case 'hsl':
      return filtered(src, `hue-rotate(${num('hue')}deg) saturate(${num('saturation')}) brightness(${1 + num('lightness')})`);
    case 'exposure':
      return filtered(src, `brightness(${2 ** num('exposure')})`);
    case 'temptint': {
      const warm = num('temperature') * 60;
      const tint = num('tint') * 60;
      return each(src, (r, g, b) => [r + warm, g - tint, b - warm]);
    }
    case 'bw':
      return filtered(src, `grayscale(${num('amount')})`);
    case 'sepia':
      return filtered(src, `sepia(${num('amount')})`);
    case 'levels': {
      const low = num('black') * 255;
      const range = Math.max(1, num('white') * 255 - low);
      const f = (v: number) => 255 * Math.max(0, (v - low) / range) ** (1 / num('gamma'));
      return each(src, (r, g, b) => [f(r), f(g), f(b)]);
    }
    case 'solid':
    case 'gradient': {
      c.drawImage(src, 0, 0);
      let paint: string | CanvasGradient = text('color');
      if (e.type === 'gradient') {
        const flat = text('axis') === 'Horizontal';
        paint = c.createLinearGradient(0, 0, flat ? w : 0, flat ? 0 : h);
        paint.addColorStop(0, text('start'));
        paint.addColorStop(1, text('end'));
      }
      c.globalCompositeOperation = BLENDS[text('blend')] ?? 'source-over';
      c.globalAlpha = num('opacity');
      c.fillStyle = paint;
      c.fillRect(0, 0, w, h);
      // Keep the layer's own shape.
      c.globalAlpha = 1;
      c.globalCompositeOperation = 'destination-in';
      c.drawImage(src, 0, 0);
      return out;
    }
    default:
      return src;
  }
}

const MASK_SHAPES: Record<string, ShapeType> = { mrect: 'rect', mellipse: 'ellipse', mround: 'round', mstar: 'star' };

function maskOf(e: Effect, w: number, h: number): HTMLCanvasElement {
  const num = (k: string) => Number(valueOf(e, k));
  const layer = {
    shapes: [{ type: MASK_SHAPES[e.type], cx: num('cx'), cy: num('cy'), w: num('w'), h: num('h'), deg: num('deg'), fill: '#fff', invert: valueOf(e, 'invert') === 'On' }],
  } as unknown as Layer;
  const shape = shapeCanvas(layer, { x: 0, y: 0, width: w, height: h }, 1);
  const feather = num('feather') * Math.max(w, h) * 0.1;
  return feather > 0 ? filtered(shape, `blur(${feather}px)`) : shape;
}

/** Runs the image effects in list order; neighbouring masks are combined before they cut. */
export function runEffects(source: HTMLCanvasElement, effects: readonly Effect[]): HTMLCanvasElement {
  const list = effects.filter((e) => e.enabled && defOf(e.type) && defOf(e.type)?.category !== 'anim');
  let image = source;
  let mask: [HTMLCanvasElement, Ctx] | null = null;
  list.forEach((e, i) => {
    if (defOf(e.type)?.category !== 'mask') {
      image = one(image, e);
      return;
    }
    const mode = valueOf(e, 'mode');
    const shape = maskOf(e, image.width, image.height);
    if (!mask) {
      mask = make(image.width, image.height);
      if (mode !== 'Add') mask[1].fillRect(0, 0, image.width, image.height);
    }
    mask[1].globalCompositeOperation =
      mode === 'Subtract' ? 'destination-out' : mode === 'Intersect' ? 'destination-in' : 'source-over';
    mask[1].drawImage(shape, 0, 0);
    if (defOf(list[i + 1]?.type ?? '')?.category !== 'mask') {
      const [cut, c] = make(image.width, image.height);
      c.drawImage(image, 0, 0);
      c.globalCompositeOperation = 'destination-in';
      c.drawImage(mask[0], 0, 0);
      image = cut;
      mask = null;
    }
  });
  return image;
}

export const hasImageEffects = (effects: Layer['effects']): boolean =>
  (effects ?? []).some((e) => e.enabled && defOf(e.type)?.category !== 'anim');

const EASE: Record<string, (t: number) => number> = {
  Linear: (t) => t,
  'Ease In': (t) => t * t,
  'Ease Out': (t) => t * (2 - t),
  'Ease In-Out': (t) => t * t * (3 - 2 * t),
};

export interface Motion {
  alpha: number;
  dx: number;
  dy: number;
  scale: number;
  degrees: number;
}

/** What the 2D Animation effects add at `time`; no keyframes are involved. */
export function motionOf(layer: Layer, time: number, width: number, height: number): Motion {
  const out: Motion = { alpha: 1, dx: 0, dy: 0, scale: 1, degrees: 0 };
  for (const e of layer.effects ?? []) {
    if (!e.enabled || defOf(e.type)?.category !== 'anim') continue;
    const duration = Math.max(0.01, Number(valueOf(e, 'duration')));
    const delay = Number(valueOf(e, 'delay'));
    const amount = Number(valueOf(e, 'amount'));
    const atEnd = e.type === 'fadeout' || e.type === 'zoomout';
    const since = atEnd ? layer.start + layer.duration - delay - time : time - layer.start - delay;
    const raw = Math.min(1, Math.max(0, since / duration));
    // 0 = fully away, 1 = in place.
    const p = (EASE[String(valueOf(e, 'easing'))] ?? EASE.Linear)(raw);
    const away = (1 - p) * amount;
    if (e.type === 'fadein' || e.type === 'fadeout') out.alpha *= Math.max(0, 1 - away);
    if (e.type === 'slidel') out.dx += away * width;
    if (e.type === 'slider') out.dx -= away * width;
    if (e.type === 'slideu') out.dy += away * height;
    if (e.type === 'slided') out.dy -= away * height;
    if (e.type === 'zoomin' || e.type === 'zoomout') out.scale *= Math.max(0, 1 - away);
    if (e.type === 'rotatein') out.degrees += away * -180;
    if (e.type === 'shake' && raw < 1 && time >= layer.start + delay) {
      out.dx += Math.sin(since * 70) * away * width * 0.03;
      out.dy += Math.cos(since * 53) * away * height * 0.03;
    }
  }
  return out;
}