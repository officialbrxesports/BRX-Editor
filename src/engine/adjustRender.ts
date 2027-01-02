import { hasImageEffects, runEffects } from './fxRender';
import { evaluateLayer } from './animation';
import type { Layer } from './layers';
import { adjustOf } from './shapes';

/** Applies the adjustment to everything that is on `ctx` now. */
export function applyAdjustment(ctx: CanvasRenderingContext2D, layer: Layer, time: number): void {
  const now = evaluateLayer(layer, time);
  const a = adjustOf(now);
  const amount = Math.min(1, Math.max(0, a.adjOpacity * now.transform.opacity));
  if (amount <= 0) return;
  const { width, height } = ctx.canvas;
  const copy = document.createElement('canvas');
  copy.width = width;
  copy.height = height;
  copy.getContext('2d')?.drawImage(ctx.canvas, 0, 0);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, width, height);
  // (1 - amount) of the original plus amount of the adjusted picture.
  ctx.globalAlpha = 1 - amount;
  ctx.drawImage(copy, 0, 0);
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = amount;
  ctx.filter = [
    `brightness(${Math.max(0, 1 + a.adjBright)})`,
    `contrast(${a.adjContrast})`,
    `saturate(${a.adjSat})`,
    `hue-rotate(${a.adjHue}deg)`,
    a.adjBlur > 0 ? `blur(${a.adjBlur * width * 0.05}px)` : '',
  ].join(' ');
  ctx.drawImage(hasImageEffects(now.effects) ? runEffects(copy, now.effects ?? []) : copy, 0, 0);
  ctx.restore();
}