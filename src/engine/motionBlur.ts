import { evaluateLayer } from './animation';
import type { Layer } from './layers';

/** Draws the layer as it is at `time` into `target`. */
export type PaintAt = (target: CanvasRenderingContext2D, layer: Layer, time: number) => void;

interface Buffers {
  sample: CanvasRenderingContext2D;
  block: CanvasRenderingContext2D;
  total: CanvasRenderingContext2D;
}

// Layers are drawn one after another, so one set of canvases serves all of them.
let buffers: Buffers | null = null;

function buffersFor(width: number, height: number): Buffers | null {
  const make = () => document.createElement('canvas').getContext('2d');
  if (!buffers) {
    const [sample, block, total] = [make(), make(), make()];
    if (!sample || !block || !total) return null;
    buffers = { sample, block, total };
  }
  for (const { canvas } of Object.values(buffers)) {
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
  }
  return buffers;
}

function clear(ctx: CanvasRenderingContext2D): void {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
}

/** Adds `source` with the given weight (sums of weights make an average). */
function add(ctx: CanvasRenderingContext2D, source: HTMLCanvasElement, weight: number): void {
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = weight;
  ctx.drawImage(source, 0, 0);
}

/** Stable pseudo random number in -1 ... 1. */
function random(seed: string, i: number): number {
  let h = 0;
  for (let c = 0; c < seed.length; c += 1) h = (h * 31 + seed.charCodeAt(c)) | 0;
  const v = Math.sin((h % 100000) + i * 12.9898) * 43758.5453;
  return (v - Math.floor(v)) * 2 - 1;
}

/** Sub-frame times of the shutter around `time`. */
export function sampleTimes(layer: Layer, time: number, fps: number, max: number): number[] {
  const mb = evaluateLayer(layer, time).motionBlur;
  const count = Math.min(max, Math.min(128, Math.max(2, Math.round(mb.samples))));
  const shutter = Math.max(0, mb.amount) / fps;
  const first = mb.direction === 'forward' ? time : time - shutter;
  const seed = `${layer.id}:${Math.round(time * fps)}`;
  return Array.from(
    { length: count },
    (_, i) =>
      first + (shutter * i) / (count - 1) + (random(seed, i) * mb.dispersion * shutter) / count,
  );
}

/**
 * Draws `layer` onto `ctx` with motion blur. Returns false when there is nothing to blur
 * (disabled, or the transform does not change while the shutter is open).
 */
export function drawMotionBlur(
  ctx: CanvasRenderingContext2D,
  layer: Layer,
  time: number,
  fps: number,
  max: number,
  paint: PaintAt,
  outside: (time: number) => string = () => '',
): boolean {
  const now = evaluateLayer(layer, time);
  if (!now.motionBlur.enabled || now.motionBlur.amount <= 0) return false;
  const times = sampleTimes(layer, time, fps, max);
  const states = times.map((t) => evaluateLayer(layer, t));
  const still = JSON.stringify(now.transform);
  const around = outside(time);
  if (states.every((s) => JSON.stringify(s.transform) === still) && times.every((t) => outside(t) === around)) {
    return false;
  }
  const b = buffersFor(ctx.canvas.width, ctx.canvas.height);
  if (!b) return false;

  // The layer's opacity is applied once, at the end; samples keep only their relative opacity.
  const opacity = Math.min(1, Math.max(now.transform.opacity, ...states.map((s) => s.transform.opacity)));
  if (opacity <= 0) return true;
  const draw = (state: Layer, t: number) => {
    clear(b.sample);
    const tf = { ...state.transform, opacity: state.transform.opacity / opacity };
    paint(b.sample, { ...state, transform: tf }, t);
  };

  // Averaged in blocks of 8, which loses less to 8-bit rounding than 128 tiny weights.
  clear(b.total);
  for (let from = 0; from < states.length; from += 8) {
    const size = Math.min(8, states.length - from);
    clear(b.block);
    for (let i = from; i < from + size; i += 1) {
      draw(states[i], times[i]);
      add(b.block, b.sample.canvas, 1 / size);
    }
    add(b.total, b.block.canvas, size / states.length);
  }

  const stay = Math.min(1, Math.max(0, now.motionBlur.stay));
  if (stay > 0) {
    draw(now, time);
    clear(b.block);
    add(b.block, b.total.canvas, 1 - stay);
    add(b.block, b.sample.canvas, stay);
  }

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha *= opacity;
  ctx.drawImage((stay > 0 ? b.block : b.total).canvas, 0, 0);
  ctx.restore();
  return true;
}
