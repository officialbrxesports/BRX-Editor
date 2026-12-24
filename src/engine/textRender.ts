import type { Layer } from './layers';
import type { Rect } from './placement';
import { textLayout } from './textLayout';

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

/** Draws the text into `rect` (local space); `since` = seconds after the clip start. */
export function drawText(
  ctx: CanvasRenderingContext2D,
  layer: Layer,
  rect: Rect,
  canvasW: number,
  since: number,
): void {
  const { props, font, gap, lines, lineHeight, measure } = textLayout(layer, canvasW);
  const anim = props.animationPreset;
  const p = clamp01(since);
  if (anim === 'Fade In' || anim === 'Slide Up' || anim === 'Slide Down') ctx.globalAlpha *= p;
  if (anim === 'Fade Out') ctx.globalAlpha *= clamp01(layer.duration - since);
  if (anim === 'Slide Up') ctx.translate(0, (1 - p) * lineHeight);
  if (anim === 'Slide Down') ctx.translate(0, (p - 1) * lineHeight);
  if (anim === 'Zoom In') {
    const cx = rect.x + rect.width / 2;
    const cy = rect.y + rect.height / 2;
    ctx.translate(cx, cy);
    ctx.scale(p, p);
    ctx.translate(-cx, -cy);
  }
  let left =
    anim === 'Typewriter'
      ? Math.floor(Array.from(props.text).length * clamp01(since / 2))
      : Infinity;

  ctx.font = font;
  ctx.fillStyle = props.color;
  ctx.textBaseline = 'middle';
  lines.forEach((line, i) => {
    const free = rect.width - line.width;
    const x = rect.x + (props.alignment === 'left' ? 0 : props.alignment === 'right' ? free : free / 2);
    const y = rect.y + lineHeight * (i + 0.5);
    const chars = Array.from(line.text);
    const shown = chars.slice(0, Math.max(0, left));
    left -= chars.length + 1;
    if (gap === 0) ctx.fillText(shown.join(''), x, y);
    else shown.forEach((c, n) => ctx.fillText(c, x + measure(chars.slice(0, n).join('')) + (n ? gap : 0), y));
  });
}
