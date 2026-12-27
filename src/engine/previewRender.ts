import { useFrames } from './videoFrames';
import type { Layer } from './layers';
import { layerSource } from './layerSource';
import { clearFrame, paintLayers, renderProject } from './render';
import type { RenderOptions } from './render';
import { textOf } from './textProps';

interface Cached {
  key: unknown[];
  canvas: HTMLCanvasElement;
}

const usesTexture = (layer: Layer): boolean =>
  layer.kind === 'text' && textOf(layer).fillType === 'texture' && textOf(layer).textureId !== null;

/** True when other layers depend on the selected one, or it depends on others. */
function isLinked(selected: Layer, layers: readonly Layer[]): boolean {
  return (
    usesTexture(selected) ||
    layers.some((l) => l.linkTo !== null || l.parentId || l.kind === 'adjustment') ||
    layers.some(
      (l) => l.linkTo === selected.id || (usesTexture(l) && textOf(l).textureId === selected.id),
    )
  );
}

/** Returns the cached canvas of `list`, repainting it only when something in its key changed. */
function cached(
  previous: Cached | null,
  list: readonly Layer[],
  opaque: boolean,
  target: HTMLCanvasElement,
  options: RenderOptions,
  all: readonly Layer[],
): Cached {
  // Layers are immutable: any edit, reorder or visibility change gives new references.
  const key: unknown[] = [
    target.width,
    target.height,
    options.width,
    options.height,
    options.scale,
    options.time,
    options.selectedId,
    options.maxSamples,
    document.fonts.status,
    document.fonts.size,
    useFrames.getState().version,
    ...list.flatMap((l) => [l, layerSource(l)?.source]),
  ];
  if (previous && previous.key.length === key.length && previous.key.every((v, i) => v === key[i])) {
    return previous;
  }
  const canvas = previous?.canvas ?? document.createElement('canvas');
  canvas.width = target.width;
  canvas.height = target.height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    if (opaque) clearFrame(ctx);
    paintLayers(ctx, list, options, all);
  }
  return { key, canvas };
}

/** A preview painter that keeps the layers around the selected one in offscreen canvases. */
export function createPreviewRenderer() {
  let below: Cached | null = null;
  let above: Cached | null = null;

  // Motion blur budget: lowered while frames arrive late, raised again when they are fast.
  let budget = 8;
  let lastFrame = 0;

  const paint = (
    ctx: CanvasRenderingContext2D,
    layers: readonly Layer[],
    options: RenderOptions,
    playing: boolean,
  ): void => {
    const index = layers.findIndex((l) => l.id === options.selectedId);
    const selected = layers[index];
    if (options.mode !== 'currentLayer' || playing || !selected || isLinked(selected, layers)) {
      below = null;
      above = null;
      renderProject(ctx, layers, options);
      return;
    }

    below = cached(below, layers.slice(0, index), true, ctx.canvas, options, layers);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.drawImage(below.canvas, 0, 0);
    paintLayers(ctx, [selected], options, layers);

    // Flattening several layers on transparency rounds differently from painting them one by
    // one, so the upper cache is only used where the pixels come out the same.
    const over = layers.slice(index + 1);
    if (over.length === 1 && over[0].border !== 'mirror' && over[0].border !== 'extend') {
      above = cached(above, over, false, ctx.canvas, options, layers);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.drawImage(above.canvas, 0, 0);
    } else {
      above = null;
      paintLayers(ctx, over, options, layers);
    }
  };

  return (
    ctx: CanvasRenderingContext2D,
    layers: readonly Layer[],
    options: RenderOptions,
    playing: boolean,
  ): void => {
    const now = performance.now();
    const gap = now - lastFrame;
    lastFrame = playing ? now : 0;
    if (playing && gap < 1000) {
      if (gap > 50) budget = Math.max(4, budget >> 1);
      else if (gap < 25) budget = Math.min(8, budget + 1);
    }
    paint(ctx, layers, { ...options, maxSamples: playing ? budget : 32 }, playing);
  };
}
