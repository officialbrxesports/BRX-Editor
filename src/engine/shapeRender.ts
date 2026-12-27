import type { Rect } from './placement';
import { shapeCount, shapeOf } from './shapes';
import type { Shape } from './shapes';
import type { Layer, Vec2 } from './layers';

const TAU = Math.PI * 2;

/** Outline in a box of -1 ... 1. */
function unit(s: Shape): Vec2[] {
  const polar = (n: number, radius: (i: number) => number): Vec2[] =>
    Array.from({ length: n }, (_, i) => {
      const a = (i / n) * TAU - Math.PI / 2;
      return { x: Math.cos(a) * radius(i), y: Math.sin(a) * radius(i) };
    });
  const box = [{ x: -1, y: -1 }, { x: 1, y: -1 }, { x: 1, y: 1 }, { x: -1, y: 1 }];
  switch (s.type) {
    case 'rect':
    case 'line':
      return box;
    case 'round': {
      const r = Math.min(1, Math.max(0, s.corner));
      return box.flatMap((corner, c) =>
        Array.from({ length: 9 }, (_, i) => {
          const a = Math.PI + (c + i / 8) * (Math.PI / 2);
          return { x: corner.x * (1 - r) + Math.cos(a) * r, y: corner.y * (1 - r) + Math.sin(a) * r };
        }),
      );
    }
    case 'triangle':
      return [{ x: 0, y: -1 }, { x: 1, y: 1 }, { x: -1, y: 1 }];
    case 'polygon':
      return polar(Math.round(s.sides), () => 1);
    case 'star':
      return polar(Math.round(s.points) * 2, (i) => (i % 2 === 0 ? 1 : s.inner));
    case 'heart':
      return Array.from({ length: 120 }, (_, i) => {
        const a = (i / 120) * TAU;
        const y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a);
        return { x: Math.sin(a) ** 3, y: -(y + 2.5) / 14.5 };
      });
    default:
      return polar(120, () => 1);
  }
}

/** Outline around (0, 0) in pixels, with the sine distortion applied. */
function outline(s: Shape, halfW: number, halfH: number): Vec2[] {
  const points = unit(s).map((p) => ({ x: p.x * halfW, y: p.y * halfH }));
  if (!s.distOn) return points;
  const dense = points.flatMap((a, i) => {
    const b = points[(i + 1) % points.length];
    const steps = Math.ceil(400 / points.length);
    return Array.from({ length: steps }, (_, n) => ({
      x: a.x + ((b.x - a.x) * n) / steps,
      y: a.y + ((b.y - a.y) * n) / steps,
    }));
  });
  return dense.map((p, i) => {
    const wave = 1 + s.amount * Math.sin((i / dense.length) * s.freq * TAU + s.phase * TAU);
    return { x: p.x * wave, y: p.y * wave };
  });
}

function trace(path: Path2D, points: Vec2[]): void {
  points.forEach((p, i) => (i === 0 ? path.moveTo(p.x, p.y) : path.lineTo(p.x, p.y)));
  path.closePath();
}

const radians = (s: Shape): number => (s.turns * 360 + s.deg) * (Math.PI / 180);

const heightOf = (s: Shape, canvasH: number): number =>
  (s.type === 'line' ? s.thick : s.h) * canvasH;

/** Box of all shapes in project pixels (the whole canvas when one is inverted). */
export function shapeRect(layer: Layer, canvasW: number, canvasH: number): Rect {
  const anchor = { x: 0, y: 0, width: canvasW, height: canvasH };
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
  for (let i = 0; i < shapeCount(layer); i += 1) {
    const s = shapeOf(layer, i);
    if (s.invert) return { ...anchor, anchor };
    const hw = (s.w * canvasW) / 2;
    const hh = heightOf(s, canvasH) / 2;
    const c = Math.abs(Math.cos(radians(s)));
    const n = Math.abs(Math.sin(radians(s)));
    const grow = (s.distOn ? 1 + s.amount : 1) * (s.type === 'heart' ? 1.15 : 1);
    const soft = s.blur * canvasW * 0.2;
    const x = (hw * c + hh * n) * grow + soft;
    const y = (hw * n + hh * c) * grow + soft;
    left = Math.min(left, s.cx * canvasW - x);
    right = Math.max(right, s.cx * canvasW + x);
    top = Math.min(top, (1 - s.cy) * canvasH - y);
    bottom = Math.max(bottom, (1 - s.cy) * canvasH + y);
  }
  if (left > right) return { ...anchor, anchor };
  return { x: left, y: top, width: Math.max(1, right - left), height: Math.max(1, bottom - top), anchor };
}

function drawShape(ctx: CanvasRenderingContext2D, s: Shape, w: number, h: number): void {
  const halfW = (s.w * w) / 2;
  const halfH = heightOf(s, h) / 2;
  ctx.translate(s.cx * w, (1 - s.cy) * h);
  ctx.rotate(radians(s));
  const sweep = s.arcEnd - s.arcStart;
  if (Math.abs(sweep) < 360) {
    // Arc Range is a wedge; 0 degrees is at the top.
    const wedge = new Path2D();
    wedge.moveTo(0, 0);
    const from = ((s.arcStart - 90) * Math.PI) / 180;
    wedge.arc(0, 0, (halfW + halfH) * 3, from, from + (sweep * Math.PI) / 180, sweep < 0);
    ctx.clip(wedge);
  }
  const path = new Path2D();
  trace(path, outline(s, halfW, halfH));
  if (s.cutW > 0 && s.cutH > 0 && s.w > 0 && s.h > 0) {
    const hole = outline(s, halfW * (s.cutW / s.w), halfH * (s.cutH / s.h));
    trace(path, hole);
    if (s.innerOn) {
      const inside = new Path2D();
      trace(inside, hole);
      ctx.fillStyle = s.innerFill;
      ctx.fill(inside);
    }
  }
  ctx.fillStyle = s.fill;
  ctx.fill(path, 'evenodd');
}

/** The picture of the part of the canvas that `rect` covers. */
export function shapeCanvas(layer: Layer, rect: Rect, scale: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.min(4096, Math.max(1, Math.ceil(rect.width * scale)));
  canvas.height = Math.min(4096, Math.max(1, Math.ceil(rect.height * scale)));
  const ctx = canvas.getContext('2d');
  const own = document.createElement('canvas');
  own.width = canvas.width;
  own.height = canvas.height;
  const c = own.getContext('2d');
  const { width: w, height: h } = rect.anchor ?? rect;
  if (!ctx || !c) return canvas;

  for (let i = 0; i < shapeCount(layer); i += 1) {
    const s = shapeOf(layer, i);
    if (!s.visible) continue;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'source-over';
    c.clearRect(0, 0, own.width, own.height);
    c.save();
    c.scale(canvas.width / rect.width, canvas.height / rect.height);
    c.translate(-rect.x, -rect.y);
    c.filter = s.blur > 0 ? `blur(${s.blur * w * scale * 0.1}px)` : 'none';
    drawShape(c, s, w, h);
    c.restore();
    if (s.invert) {
      c.globalCompositeOperation = 'source-out';
      c.fillStyle = s.fill;
      c.fillRect(0, 0, own.width, own.height);
    }
    ctx.drawImage(own, 0, 0);
  }
  return canvas;
}
