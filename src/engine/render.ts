import { hasImageEffects, motionOf, runEffects } from './fxRender';
import { applyAdjustment } from './adjustRender';
import { shapeCanvas } from './shapeRender';
import { adjustOf } from './shapes';
import { linkMatrix } from './matrix';
import { MAX_DEPTH, childrenOf, depthOf } from './tree';
import { drawMotionBlur } from './motionBlur';
import { useFrames } from './videoFrames';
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
  /** Frame rate, for the motion blur shutter (default 30). */
  fps?: number;
  /** Preview limit of motion blur samples; the export leaves it out. */
  maxSamples?: number;
}

interface Bounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

const MAX_MIRROR_TILES = 2500;

/** Part of the layer's local space that is visible in the project canvas. */
function visibleBounds(
  layer: Layer,
  rect: Rect,
  width: number,
  height: number,
  inverse: DOMMatrix,
): Bounds {
  const corners = [
    { x: 0, y: 0 },
    { x: width, y: 0 },
    { x: width, y: height },
    { x: 0, y: height },
  ].map((p) => canvasToLocal(layer, rect, width, height, inverse.transformPoint(p)));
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

function shapeSource(layer: Layer, rect: Rect, scale: number): LayerSource {
  const canvas = shapeCanvas(layer, rect, scale);
  return { source: canvas, sourceWidth: canvas.width, sourceHeight: canvas.height };
}

/** The group's children drawn in order on their own canvas. */
function groupSource(group: Layer, options: RenderOptions, layers: readonly Layer[]): LayerSource | null {
  if (depthOf(layers, group.id) > MAX_DEPTH) return null;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(options.width * options.scale));
  canvas.height = Math.max(1, Math.round(options.height * options.scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  paintList(ctx, childrenOf(layers, group.id), options, layers);
  return { source: canvas, sourceWidth: canvas.width, sourceHeight: canvas.height };
}

/** The current picture of the layer used as a text's texture. */
function textureOf(layer: Layer, options: RenderOptions, layers: readonly Layer[]): LayerSource | null {
  const text = textOf(layer);
  const picked = layers.find((l) => l.id === text.textureId);
  if (text.fillType !== 'texture' || !picked) return null;
  const stamp = `${picked.id}:${options.time}:${useFrames.getState().version}`;
  if (picked.kind === 'text') {
    // A textured text is not used as a texture again (no cycles).
    if (textOf(picked).fillType === 'texture') return null;
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(options.width * options.scale));
    canvas.height = Math.max(1, Math.round(options.height * options.scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    renderLayer(ctx, picked, options, layers);
    return { source: canvas, sourceWidth: canvas.width, sourceHeight: canvas.height, stamp };
  }
  if (!options.noSync) syncFrame(evaluateLayer(picked, options.time), options.time);
  const source = layerSource(picked);
  return source && { ...source, stamp: picked.kind === 'video' ? stamp : picked.media?.id ?? picked.id };
}

/** One layer, with motion blur when it is on and the layer moves. */
function paintLayer(
  ctx: CanvasRenderingContext2D,
  layer: Layer,
  options: RenderOptions,
  all: readonly Layer[],
): void {
  if (!options.noSync) syncFrame(evaluateLayer(layer, options.time), options.time);
  const blurred = drawMotionBlur(
    ctx,
    layer,
    options.time,
    options.fps ?? 30,
    options.maxSamples ?? 128,
    (target, state, time) => renderLayer(target, layer, { ...options, time, noSync: true }, all, state),
    // A moving link parent blurs the child too.
    (t) =>
      linkMatrix(layer, all, t, options.width, options.height).toString() +
      JSON.stringify(motionOf(layer, t, options.width, options.height)),
  );
  if (!blurred) renderLayer(ctx, layer, { ...options, noSync: true }, all);
}

/** Results per layer, reused while the picture and the settings stay the same. */
const effectCache = new Map<string, { key: string; image: LayerSource }>();

function effected(
  layer: Layer,
  src: LayerSource | null,
  rect: Rect,
  options: RenderOptions,
  layers: readonly Layer[],
): LayerSource {
  // Half resolution while playing keeps heavy effects smooth.
  const quality = (options.maxSamples ?? 128) < 32 ? 0.5 : 1;
  const scale = Math.min(options.scale * quality, 2048 / Math.max(1, rect.width, rect.height));
  const still = layer.kind === 'image' ? `${layer.media?.id}:${scale}:${rect.width}` : null;
  const key = still === null ? '' : still + JSON.stringify(layer.effects);
  const hit = effectCache.get(layer.id);
  if (still !== null && hit?.key === key) return hit.image;

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(rect.width * scale));
  canvas.height = Math.max(1, Math.round(rect.height * scale));
  const ctx = canvas.getContext('2d');
  if (ctx && src) ctx.drawImage(src.source, 0, 0, canvas.width, canvas.height);
  else if (ctx) {
    ctx.setTransform(scale, 0, 0, scale, -rect.x * scale, -rect.y * scale);
    drawText(ctx, layer, rect, options.width, options.time - layer.start, textureOf(layer, options, layers));
  }
  const out = runEffects(canvas, layer.effects ?? []);
  const image = { source: out, sourceWidth: out.width, sourceHeight: out.height };
  if (still !== null) effectCache.set(layer.id, { key, image });
  return image;
}

function renderLayer(
  ctx: CanvasRenderingContext2D,
  source: Layer,
  options: RenderOptions,
  layers: readonly Layer[],
  evaluated?: Layer,
): void {
  const { width, height, scale } = options;
  // Motion blur samples arrive already evaluated.
  const layer = evaluated ?? evaluateLayer(source, options.time);
  if (!options.noSync) syncFrame(layer, options.time);
  const rect = layerRect(layer, width, height);
  const src =
    layer.kind === 'group'
      ? groupSource(layer, options, layers)
      : layer.kind === 'shape' && rect !== null
        ? shapeSource(layer, rect, scale)
        : layerSource(layer);
  if (rect === null || (src === null && layer.kind !== 'text')) return;

  const tf = layer.transform;
  if (tf.scale.x === 0 || tf.scale.y === 0) return;

  const pos = layerPosition(layer, width, height);
  const pivot = pivotLocal(layer, rect);
  const link = linkMatrix(layer, layers, options.time, width, height);
  const bounds = visibleBounds(layer, rect, width, height, link.inverse());

  const motion = motionOf(layer, options.time, width, height);
  // The layer's own picture runs through its effects before it is placed.
  const image = hasImageEffects(layer.effects) ? effected(layer, src, rect, options, layers) : null;

  ctx.save();
  ctx.globalAlpha = Math.min(1, Math.max(0, tf.opacity * motion.alpha));
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.transform(link.a, link.b, link.c, link.d, link.e, link.f);
  ctx.translate(pos.x + motion.dx, pos.y + motion.dy);
  ctx.rotate(layerAngle(layer) - (motion.degrees * Math.PI) / 180);
  ctx.scale(tf.scale.x * motion.scale, tf.scale.y * motion.scale);
  ctx.translate(-pivot.x, -pivot.y);
  if (image) drawBorder(ctx, image, rect, layer.border, bounds);
  else if (src !== null) drawBorder(ctx, src, rect, layer.border, bounds);
  else {
    drawText(ctx, layer, rect, width, options.time - layer.start, textureOf(layer, options, layers));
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
  // Children are drawn by their group.
  paintList(ctx, list.filter((l) => !l.parentId), options, all);
}

function paintList(
  ctx: CanvasRenderingContext2D,
  list: readonly Layer[],
  options: RenderOptions,
  all: readonly Layer[],
): void {
  const active = (l: Layer) => l.visible && activeAt(l, options.time);
  const adjustments = list.filter((l) => l.kind === 'adjustment' && active(l));
  list.forEach((layer, index) => {
    if (!active(layer)) return;
    if (layer.kind === 'adjustment') {
      if (adjustOf(layer).applyTo === 'all') applyAdjustment(ctx, layer, options.time);
      return;
    }
    // Adjustments aimed at just this layer work on it alone, before it joins the picture.
    const own = adjustments.filter((a) => {
      const to = adjustOf(a).applyTo;
      return to === 'below' ? list[list.indexOf(a) - 1]?.id === layer.id : to === layer.id && list.indexOf(a) > index;
    });
    if (own.length === 0) {
      paintOne(ctx, layer, options, all);
      return;
    }
    const canvas = document.createElement('canvas');
    canvas.width = ctx.canvas.width;
    canvas.height = ctx.canvas.height;
    const alone = canvas.getContext('2d');
    if (!alone) return;
    paintOne(alone, layer, options, all);
    for (const a of own) applyAdjustment(alone, a, options.time);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.drawImage(canvas, 0, 0);
    ctx.restore();
  });
}

function paintOne(
  ctx: CanvasRenderingContext2D,
  layer: Layer,
  options: RenderOptions,
  all: readonly Layer[],
): void {
  const now = evaluateLayer(layer, options.time);
  if (!hasBeatFx(now)) paintLayer(ctx, layer, options, all);
  else {
    drawWithBeatFx(ctx, now, options.time, (target, dt) =>
      paintLayer(target, layer, { ...options, time: options.time + dt, noSync: dt !== 0 }, all),
    );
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
 * Motion Blur averages sub-frame samples of the layer's own transform (motionBlur.ts); a video
 * uses its current frame for all of them.
 * TODO(next recording): Text 3D layers are not rendered yet.
 */
export function renderProject(
  ctx: CanvasRenderingContext2D,
  layers: readonly Layer[],
  options: RenderOptions,
): void {
  clearFrame(ctx);
  paintLayers(ctx, layers, options, layers);
}