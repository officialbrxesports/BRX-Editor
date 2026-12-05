import type { EditorLayerProperties, LayerEffect } from '../../project/project.types';
import {
  evaluateColorProperty,
  evaluateProperty,
  evaluateRangeProperty,
  parseColorChannels,
} from '../animation';

type EffectCanvas = {
  canvas: HTMLCanvasElement;
  context: CanvasRenderingContext2D;
};

type EffectCanvasSet = {
  width: number;
  height: number;
  first: EffectCanvas;
  second: EffectCanvas;
  brightPass: EffectCanvas;
  blurred: EffectCanvas;
};

export type RenderedLayerEffects = {
  canvas: HTMLCanvasElement;
  padding: number;
};

const EFFECT_BUFFER_MAX_SIDE = 960;
const layerEffectCanvases = new Map<string, EffectCanvasSet>();
const supportedEffectNames = new Set(['Glow']);

function getCanvas(canvas?: HTMLCanvasElement): EffectCanvas | undefined {
  const resolvedCanvas = canvas ?? document.createElement('canvas');
  const context = resolvedCanvas.getContext('2d', { willReadFrequently: true });
  return context ? { canvas: resolvedCanvas, context } : undefined;
}

function getEffectCanvasSet(
  layerId: string,
  width: number,
  height: number,
): EffectCanvasSet | undefined {
  let canvases = layerEffectCanvases.get(layerId);

  if (!canvases) {
    const first = getCanvas();
    const second = getCanvas();
    const brightPass = getCanvas();
    const blurred = getCanvas();

    if (!first || !second || !brightPass || !blurred) return undefined;

    canvases = {
      width,
      height,
      first,
      second,
      brightPass,
      blurred,
    };
    layerEffectCanvases.set(layerId, canvases);
  }

  if (canvases.width !== width || canvases.height !== height) {
    for (const entry of [
      canvases.first,
      canvases.second,
      canvases.brightPass,
      canvases.blurred,
    ]) {
      entry.canvas.width = width;
      entry.canvas.height = height;
    }

    canvases.width = width;
    canvases.height = height;
  }

  return canvases;
}

export function releaseLayerEffectCanvas(layerId: string): void {
  layerEffectCanvases.delete(layerId);
}

function getEnabledEffects(layer: EditorLayerProperties): LayerEffect[] {
  if (layer.effectsEnabled === false) return [];
  return (layer.effects ?? []).filter(
    (effect) => effect.enabled !== false && supportedEffectNames.has(effect.name),
  );
}

export function getGlowMask(luminance: number, threshold: [number, number]): number {
  const [minimum, maximum] = threshold;
  if (maximum <= minimum) return luminance >= maximum ? 1 : 0;
  return Math.max(0, Math.min(1, (luminance - minimum) / (maximum - minimum)));
}

function getNumericValue(
  effect: LayerEffect,
  key: string,
  time: number,
  fps: number,
  fallback: number,
): number {
  const value = effect.properties[key];
  const baseValue = typeof value === 'number' && Number.isFinite(value) ? value : fallback;
  return evaluateProperty(effect.propertyKeyframes?.[key] ?? [], time, baseValue, fps);
}

function getRangeValue(
  effect: LayerEffect,
  key: string,
  endKey: string,
  time: number,
  fps: number,
  fallback: [number, number],
): [number, number] {
  const firstValue = effect.properties[key];
  const secondValue = effect.properties[endKey];
  const baseValue: [number, number] = [
    typeof firstValue === 'number' && Number.isFinite(firstValue) ? firstValue : fallback[0],
    typeof secondValue === 'number' && Number.isFinite(secondValue) ? secondValue : fallback[1],
  ];
  return evaluateRangeProperty(effect.propertyKeyframes?.[key] ?? [], time, baseValue, fps);
}

function getColorValue(
  effect: LayerEffect,
  key: string,
  time: number,
  fps: number,
  fallback: string,
): string {
  const value = effect.properties[key];
  const baseValue = typeof value === 'string' ? value : fallback;
  return evaluateColorProperty(effect.propertyKeyframes?.[key] ?? [], time, baseValue, fps);
}

function getBooleanValue(
  effect: LayerEffect,
  key: string,
  time: number,
  fps: number,
  fallback: boolean,
): boolean {
  const value = effect.properties[key];
  const baseValue = typeof value === 'boolean' ? value : fallback;
  const animatedValue = evaluateProperty(
    effect.propertyKeyframes?.[key] ?? [],
    time,
    baseValue ? 1 : 0,
    fps,
  );
  return animatedValue >= 0.5;
}

function renderGlow(
  source: EffectCanvas,
  target: EffectCanvas,
  brightPass: EffectCanvas,
  blurred: EffectCanvas,
  effect: LayerEffect,
  time: number,
  fps: number,
  scale: number,
): void {
  const threshold = getRangeValue(effect, 'Threshold', 'Threshold Max', time, fps, [0.3, 1]);
  const intensity = Math.max(0, getNumericValue(effect, 'Intensity', time, fps, 1));
  const scattering = Math.max(0, getNumericValue(effect, 'Scattering', time, fps, 7));
  const color = parseColorChannels(getColorValue(effect, 'Glow Color', time, fps, '#ffffff'));
  const preserveAlpha = getBooleanValue(effect, 'Preserve Alpha', time, fps, false);
  const { width, height } = source.canvas;

  const sourcePixels = source.context.getImageData(0, 0, width, height);
  const brightPixels = brightPass.context.createImageData(width, height);

  for (let index = 0; index < sourcePixels.data.length; index += 4) {
    const alpha = sourcePixels.data[index + 3] / 255;
    const luminance = (
      sourcePixels.data[index] * 0.2126 +
      sourcePixels.data[index + 1] * 0.7152 +
      sourcePixels.data[index + 2] * 0.0722
    ) / 255;
    const mask = getGlowMask(luminance, threshold) * alpha;

    brightPixels.data[index] = color[0];
    brightPixels.data[index + 1] = color[1];
    brightPixels.data[index + 2] = color[2];
    brightPixels.data[index + 3] = Math.round(mask * 255);
  }

  brightPass.context.putImageData(brightPixels, 0, 0);

  blurred.context.clearRect(0, 0, width, height);
  blurred.context.save();
  blurred.context.filter = `blur(${scattering * scale}px)`;
  blurred.context.drawImage(brightPass.canvas, 0, 0);
  blurred.context.restore();

  target.context.clearRect(0, 0, width, height);
  target.context.drawImage(source.canvas, 0, 0);
  if (intensity > 0) {
    target.context.save();
    target.context.globalCompositeOperation = 'lighter';
    const fullPasses = Math.floor(intensity);
    const partialPass = intensity - fullPasses;
    for (let pass = 0; pass < fullPasses; pass += 1) {
      target.context.drawImage(blurred.canvas, 0, 0);
    }
    if (partialPass > 0) {
      target.context.globalAlpha = partialPass;
      target.context.drawImage(blurred.canvas, 0, 0);
    }
    target.context.restore();
  }

  if (preserveAlpha) {
    target.context.save();
    target.context.globalCompositeOperation = 'destination-in';
    target.context.drawImage(source.canvas, 0, 0);
    target.context.restore();
  }
}

function getEffectPadding(
  effects: LayerEffect[],
  time: number,
  fps: number,
): number {
  const maxBlurRadius = effects.reduce((maximum, effect) => (
    Math.max(maximum, Math.max(0, getNumericValue(effect, 'Scattering', time, fps, 7)))
  ), 0);
  return Math.ceil(maxBlurRadius * 3);
}

export function renderLayerEffects(
  layer: EditorLayerProperties,
  time: number,
  fps: number,
  drawSource: (context: CanvasRenderingContext2D) => void,
): RenderedLayerEffects | undefined {
  const effects = getEnabledEffects(layer);
  if (effects.length === 0) return undefined;

  const logicalWidth = Math.max(1, layer.width);
  const logicalHeight = Math.max(1, layer.height);
  const padding = getEffectPadding(effects, time, fps);
  const paddedWidth = logicalWidth + padding * 2;
  const paddedHeight = logicalHeight + padding * 2;
  const scale = Math.min(1, EFFECT_BUFFER_MAX_SIDE / Math.max(paddedWidth, paddedHeight));
  const bufferWidth = Math.max(1, Math.ceil(paddedWidth * scale));
  const bufferHeight = Math.max(1, Math.ceil(paddedHeight * scale));
  const canvases = getEffectCanvasSet(layer.id, bufferWidth, bufferHeight);
  if (!canvases) return undefined;

  for (const entry of [canvases.first, canvases.second, canvases.brightPass, canvases.blurred]) {
    entry.context.clearRect(0, 0, bufferWidth, bufferHeight);
  }

  canvases.first.context.setTransform(
    scale,
    0,
    0,
    scale,
    padding * scale,
    padding * scale,
  );
  drawSource(canvases.first.context);
  canvases.first.context.setTransform(1, 0, 0, 1, 0, 0);

  let current = canvases.first;
  let target = canvases.second;
  for (const effect of effects) {
    if (effect.name === 'Glow') {
      renderGlow(current, target, canvases.brightPass, canvases.blurred, effect, time, fps, scale);
      [current, target] = [target, current];
    }
  }

  return { canvas: current.canvas, padding };
}
