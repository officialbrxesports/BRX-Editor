import { drawWithBeatFx, hasBeatFx } from './beatRender';
import { syncFrame } from './videoFrames';
import { evaluateLayer } from './animation';
import { textOf } from './textProps';
import { drawText } from './textRender';
import { activeAt } from './clips';
import type { BorderMode, Layer } from './layers';
import type { LayerSource } from './layerSource';
import { layerSource } from './layerSource';
import { canvasToLocal, layerAngle, layerPosition, layerRect, pivotLocal } from './placement';
import type { Rect } from './placement';
import type { PreviewRenderMode } from './project';

export interface RenderOptions {
  /** Project size in project pixels. */
  width: number;
  height: number;
  /** Preview canvas pixels per project pixel. */
  scale: number;
  selectedId: string | null;
  mode: PreviewRenderMode;
  /** Playhead time in seconds (animated properties are evaluated here). */
  time: number;
  /** Do not move the video elements (echo copies reuse the current frame). */
  noSync?: boolean;
}

interface Bounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

const MAX_MIRROR_TILES = 2500;

/** Part of the layer's local space that is visible in the project canvas. */
function visibleBounds(layer: Layer, rect: Rect, width: number, height: number): Bounds {
  const corners = [
    { x: 0, y: 0 },
    { x: width, y: 0 },
    { x: width, y: height },
    { x: 0, y: height },
  ].map((p) => canvasToLocal(layer, rect, width, height, p));
  return {
    minX: Math.min(...corners.map((c) => c.x)),
    maxX: Math.max(...corners.map((c) => c.x)),
    minY: Math.min(...corners.map((c) => c.y)),
    maxY: Math.max(...corners.map((c) => c.y)),
  };
}

function drawClamp(ctx: CanvasRenderingContext2D, src: LayerSource, rect: Rect): void {
  ctx.drawImage(src.source, rect.x, rect.y, rect.width, rect.height);
}

/** Extend: the outermost row/column of pixels is stretched outwards. */
function drawExtend(ctx: CanvasRenderingContext2D, src: LayerSource, rect: Rect, b: Bounds): void {
  const { source, sourceWidth: sw, sourceHeight: sh } = src;
  const right = rect.x + rect.width;
  const bottom = rect.y + rect.height;

  drawClamp(ctx, src, rect);
  if (b.minX < rect.x) {
    ctx.drawImage(source, 0, 0, 1, sh, b.minX, rect.y, rect.x - b.minX, rect.height);
  }
  if (b.maxX > right) {
    ctx.drawImage(source, sw - 1, 0, 1, sh, right, rect.y, b.maxX - right, rect.height);
  }
  if (b.minY < rect.y) {
    ctx.drawImage(source, 0, 0, sw, 1, rect.x, b.minY, rect.width, rect.y - b.minY);
  }
  if (b.maxY > bottom) {
    ctx.drawImage(source, 0, sh - 1, sw, 1, rect.x, bottom, rect.width, b.maxY - bottom);
  }
  if (b.minX < rect.x && b.minY < rect.y) {
    ctx.drawImage(source, 0, 0, 1, 1, b.minX, b.minY, rect.x - b.minX, rect.y - b.minY);
  }
  if (b.maxX > right && b.minY < rect.y) {
    ctx.drawImage(source, sw - 1, 0, 1, 1, right, b.minY, b.maxX - right, rect.y - b.minY);
  }
  if (b.minX < rect.x && b.maxY > bottom) {
    ctx.drawImage(source, 0, sh - 1, 1, 1, b.minX, bottom, rect.x - b.minX, b.maxY - bottom);
  }
  if (b.maxX > right && b.maxY > bottom) {
    ctx.drawImage(source, sw - 1, sh - 1, 1, 1, right, bottom, b.maxX - right, b.maxY - bottom);
  }
}

/** Mirror: the picture repeats in every direction, every second tile flipped. */
function drawMirror(ctx: CanvasRenderingContext2D, src: LayerSource, rect: Rect, b: Bounds): void {
  const i0 = Math.floor((b.minX - rect.x) / rect.width);
  const i1 = Math.floor((b.maxX - rect.x) / rect.width);
  const j0 = Math.floor((b.minY - rect.y) / rect.height);
  const j1 = Math.floor((b.maxY - rect.y) / rect.height);

  if ((i1 - i0 + 1) * (j1 - j0 + 1) > MAX_MIRROR_TILES) {
    drawClamp(ctx, src, rect);
    return;
  }

  for (let j = j0; j <= j1; j += 1) {
    const flipY = Math.abs(j) % 2 === 1;
    for (let i = i0; i <= i1; i += 1) {
      const flipX = Math.abs(i) % 2 === 1;
      ctx.save();
      ctx.translate(
        rect.x + (i + (flipX ? 1 : 0)) * rect.width,
        rect.y + (j + (flipY ? 1 : 0)) * rect.height,
      );
      ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1);
      ctx.drawImage(src.source, 0, 0, rect.width, rect.height);
      ctx.restore();
    }
  }
}

function drawBorder(
  ctx: CanvasRenderingContext2D,
  src: LayerSource,
  rect: Rect,
  border: BorderMode,
  bounds: Bounds,
): void {
  if (border === 'extend') {
    drawExtend(ctx, src, rect, bounds);
  } else if (border === 'mirror') {
    drawMirror(ctx, src, rect, bounds);
  } else {
    drawClamp(ctx, src, rect);
  }
}

function renderLayer(
  ctx: CanvasRenderingContext2D,
  source: Layer,
  options: RenderOptions,
  layers: readonly Layer[],
): void {
  const { width, height, scale } = options;
  const layer = evaluateLayer(source, options.time);
  if (!options.noSync) syncFrame(layer, options.time);
  const rect = layerRect(layer, width, height);
  const src = layerSource(layer);
  if (rect === null || (src === null && layer.kind !== 'text')) return;

  const tf = layer.transform;
  if (tf.scale.x === 0 || tf.scale.y === 0) return;

  const pos = layerPosition(layer, width, height);
  const pivot = pivotLocal(layer, rect);
  const bounds = visibleBounds(layer, rect, width, height);

  ctx.save();
  ctx.globalAlpha = Math.min(1, Math.max(0, tf.opacity));
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.translate(pos.x, pos.y);
  ctx.rotate(layerAngle(layer));
  ctx.scale(tf.scale.x, tf.scale.y);
  ctx.translate(-pivot.x, -pivot.y);
  if (src !== null) drawBorder(ctx, src, rect, layer.border, bounds);
  else {
    const picked = layers.find((l) => l.id === textOf(layer).textureId);
    drawText(ctx, layer, rect, width, options.time - layer.start, picked ? layerSource(picked) : null);
  }
  ctx.restore();
}

/** Paints `list` onto the canvas as it is; `all` is needed to find texture source layers. */
export function paintLayers(
  ctx: CanvasRenderingContext2D,
  list: readonly Layer[],
  options: RenderOptions,
  all: readonly Layer[],
): void {
  ctx.globalAlpha = 1;
  ctx.imageSmoothingEnabled = true;
  for (const layer of list) {
    if (!layer.visible || !activeAt(layer, options.time)) continue;
    const now = evaluateLayer(layer, options.time);
    if (!hasBeatFx(now)) renderLayer(ctx, layer, options, all);
    else {
      drawWithBeatFx(ctx, now, options.time, (target, dt) =>
        renderLayer(target, layer, { ...options, time: options.time + dt, noSync: dt !== 0 }, all),
      );
    }
  }
}

export function clearFrame(ctx: CanvasRenderingContext2D): void {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
}

/**
 * Draws the full composite at `options.time`: every visible, active layer in list order (later =
 * on top). The selection and Preview Render Mode never change the picture; "Current Layer" is only
 * a caching strategy of the preview (see previewRender.ts).
 * TODO(next recording): Text 3D, Group and Adjustment layers, Link To (parenting) and Motion Blur
 * are not rendered yet.
 */
export function renderProject(
  ctx: CanvasRenderingContext2D,
  layers: readonly Layer[],
  options: RenderOptions,
): void {
  clearFrame(ctx);
  paintLayers(ctx, layers, options, layers);
}
