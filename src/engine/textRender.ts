import { applyStyle } from './textEffects';
import type { LayerSource } from './layerSource';
import type { Layer } from './layers';
import type { Rect } from './placement';
import { textLayout } from './textLayout';

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
const QUALITY = { low: 0.5, normal: 1, high: 2 } as const;
/** Last result per layer, reused while nothing that affects it changes. */
const cache = new Map<string, { key: string; canvas: HTMLCanvasElement }>();

/** Draws the text into `rect` (local space); `since` = seconds after the clip start. */
export function drawText(
  ctx: CanvasRenderingContext2D,
  layer: Layer,
  rect: Rect,
  canvasW: number,
  since: number,
  texture: LayerSource | null,
): void {
  const { props, fontPx, font, gap, lines, lineHeight, textHeight, measure } = textLayout(layer, canvasW);
  // Glyphs go to their own canvas, so that thinning and gradients do not touch other layers.
  const pad = fontPx * 1.5;
  const w = rect.width + pad * 2;
  const h = textHeight + pad * 2;
  const q = Math.min(QUALITY[props.renderQuality], 4096 / Math.max(w, h));
  const jumping = props.animationPreset === 'jump' && since < props.text.length * 0.06 + 0.4;
  const key = JSON.stringify([
    props, q, w, h, rect.width,
    jumping ? Math.round(since * 60) : -1,
    (texture?.source as HTMLImageElement | undefined)?.src ?? texture?.sourceWidth,
    document.fonts.check(font),
  ]);
  const finish = (canvas: HTMLCanvasElement): void => {
    if (props.animationPreset === 'fadeIn') ctx.globalAlpha *= clamp01(since);
    ctx.drawImage(canvas, rect.x - pad, rect.y + (rect.height - textHeight) / 2 - pad, w, h);
  };
  const hit = cache.get(layer.id);
  if (hit && hit.key === key) {
    finish(hit.canvas);
    return;
  }
  const buffer = document.createElement('canvas');
  buffer.width = Math.ceil(w * q);
  buffer.height = Math.ceil(h * q);
  const c = buffer.getContext('2d');
  if (!c) return;
  c.scale(q, q);
  c.font = font;
  c.textBaseline = 'middle';
  c.lineJoin = 'round';

  let paint: string | CanvasGradient = props.color;
  if (props.fillType === 'gradient') {
    const across = props.gradientAxis === 'horizontal';
    paint = c.createLinearGradient(pad, pad, across ? pad + rect.width : pad, across ? pad : pad + textHeight);
    paint.addColorStop(0, props.gradStart);
    paint.addColorStop(1, props.gradEnd);
  }
  c.fillStyle = paint;
  c.strokeStyle = paint;
  c.lineWidth = Math.abs(props.dilate) * fontPx * 0.1;

  const put = (s: string, x: number, y: number) => {
    c.fillText(s, x, y);
    if (props.dilate === 0) return;
    c.globalCompositeOperation = props.dilate < 0 ? 'destination-out' : 'source-over';
    if (props.dilate < 0) c.strokeStyle = '#000';
    c.strokeText(s, x, y);
    c.strokeStyle = paint;
    c.globalCompositeOperation = 'source-over';
  };

  const decorate = (x: number, y: number, width: number) => {
    if (props.fontStyle === 'underline') c.fillRect(x, y + fontPx * 0.45, width, fontPx / 14);
    if (props.fontStyle === 'strike') c.fillRect(x, y, width, fontPx / 14);
  };
  let n = 0;
  lines.forEach((line, i) => {
    const free = rect.width - line.width;
    const spaces = line.text.split(' ').length - 1;
    const extra = props.alignment === 'justified' && line.soft && spaces > 0 ? free / spaces : 0;
    const x =
      pad + (props.alignment === 'right' ? free : props.alignment === 'center' ? free / 2 : 0);
    const y = pad + lineHeight * (i + 0.5);
    decorate(x, y, extra > 0 ? rect.width : line.width);
    if (gap === 0 && extra === 0 && props.animationPreset !== 'jump') {
      put(line.text, x, y);
      return;
    }
    const chars = Array.from(line.text);
    let added = 0;
    chars.forEach((ch, k) => {
      const t = clamp01((since - n * 0.06) / 0.35);
      const hop = props.animationPreset === 'jump' ? Math.sin(Math.PI * t) * fontPx * 0.4 : 0;
      put(ch, x + measure(chars.slice(0, k).join('')) + (k ? gap : 0) + added, y - hop);
      if (ch === ' ') added += extra;
      n += 1;
    });
  });

  if (props.fillType === 'texture' && texture !== null) {
    c.globalCompositeOperation = 'source-in';
    c.drawImage(texture.source, pad, pad, rect.width, textHeight);
    c.globalCompositeOperation = 'source-over';
  }

  const canvas = applyStyle(buffer, props, fontPx * q);
  cache.set(layer.id, { key, canvas });
  finish(canvas);
}
