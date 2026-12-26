import { BEAT_FIELDS } from './beatFields';
import type { Layer } from './layers';

export const hasBeatFx = (layer: Layer): boolean => BEAT_FIELDS.some((f) => (layer.beatFx?.[f] ?? 0) > 0.001);

function copyOf(ctx: CanvasRenderingContext2D): { canvas: HTMLCanvasElement; c: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = ctx.canvas.width;
  canvas.height = ctx.canvas.height;
  const c = canvas.getContext('2d');
  if (!c) throw new Error('No 2D canvas');
  return { canvas, c };
}

/** Draws one layer (through `paint`) with its beat effects. `paint(c, dt)` draws it `dt` seconds off. */
export function drawWithBeatFx(
  ctx: CanvasRenderingContext2D,
  layer: Layer,
  time: number,
  paint: (target: CanvasRenderingContext2D, dt: number) => void,
): void {
  const fx = layer.beatFx ?? {};
  let { canvas, c } = copyOf(ctx);
  const ghost = fx.beatGhost ?? 0;
  if (ghost > 0.001) {
    for (const [dt, alpha] of [[-0.1, 0.25], [-0.05, 0.5]]) {
      const echo = copyOf(ctx);
      paint(echo.c, dt);
      c.globalAlpha = alpha * ghost;
      c.drawImage(echo.canvas, 0, 0);
    }
    c.globalAlpha = 1;
  }
  const main = copyOf(ctx);
  paint(main.c, 0);
  c.drawImage(main.canvas, 0, 0);
  const { width, height } = canvas;

  const rgb = (fx.beatRgb ?? 0) * 0.02 * width;
  if (rgb > 0.5) {
    const out = copyOf(ctx);
    out.c.globalCompositeOperation = 'lighter';
    for (const [color, dx] of [['#f00', -rgb], ['#0f0', 0], ['#00f', rgb]] as const) {
      const channel = copyOf(ctx);
      channel.c.drawImage(canvas, 0, 0);
      channel.c.globalCompositeOperation = 'multiply';
      channel.c.fillStyle = color;
      channel.c.fillRect(0, 0, width, height);
      channel.c.globalCompositeOperation = 'destination-in';
      channel.c.drawImage(canvas, 0, 0);
      out.c.drawImage(channel.canvas, dx, 0);
    }
    ({ canvas, c } = out);
    c.globalCompositeOperation = 'source-over';
  }

  const glitch = (fx.beatGlitch ?? 0) * 0.05 * width;
  if (glitch > 0.5) {
    const out = copyOf(ctx);
    const slice = Math.ceil(height / 24);
    const step = Math.floor(time * 10);
    for (let i = 0; i < 24; i += 1) {
      const v = Math.sin((step * 31 + i + 1) * 12.9898) * 43758.5453;
      const dx = ((v - Math.floor(v)) * 2 - 1) * glitch;
      out.c.drawImage(canvas, 0, i * slice, width, slice, dx, i * slice, width, slice);
    }
    ({ canvas, c } = out);
  }

  const flash = fx.beatFlash ?? 0;
  if (flash > 0.001) {
    c.globalCompositeOperation = 'source-atop';
    c.globalAlpha = Math.min(1, flash);
    c.fillStyle = '#fff';
    c.fillRect(0, 0, width, height);
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
  }

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(canvas, 0, 0);
  const glow = fx.beatGlow ?? 0;
  if (glow > 0.001) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = Math.min(1, glow);
    ctx.filter = `blur(${width * 0.015}px)`;
    ctx.drawImage(canvas, 0, 0);
  }
  ctx.restore();
}
