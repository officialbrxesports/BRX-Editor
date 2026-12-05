import type { EditorLayerProperties, LayerEffect } from '../../project/project.types';
import {
  evaluateColorProperty,
  evaluateProperty,
  evaluateRangeProperty,
  parseColorChannels,
} from '../animation';
import {
  isPerformanceCaptureActive,
  reportEffectPassTime,
} from '../components/renderStats';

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
  paddingX: number;
  paddingY: number;
};

const EFFECT_BUFFER_MAX_SIDE = 960;
const layerEffectCanvases = new Map<string, EffectCanvasSet>();
const supportedEffectNames = new Set(['Glow', 'Light Streak', 'Glow Scan']);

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

export function pruneLayerEffectCanvases(activeLayerIds: Set<string>): void {
  for (const layerId of layerEffectCanvases.keys()) {
    if (!activeLayerIds.has(layerId)) layerEffectCanvases.delete(layerId);
  }
}

function getEnabledEffects(layer: EditorLayerProperties): LayerEffect[] {
  if (layer.effectsEnabled === false) return [];
  return (layer.effects ?? []).filter(
    (effect) => effect.enabled !== false && supportedEffectNames.has(effect.name),
  );
}

export function hasRenderableLayerEffects(layer: EditorLayerProperties): boolean {
  if (layer.effectsEnabled === false) return false;
  return (layer.effects ?? []).some(
    (effect) => effect.enabled !== false && supportedEffectNames.has(effect.name),
  );
}

export function getGlowMask(luminance: number, threshold: [number, number]): number {
  const [minimum, maximum] = threshold;
  if (maximum <= minimum) return luminance >= maximum ? 1 : 0;
  return Math.max(0, Math.min(1, (luminance - minimum) / (maximum - minimum)));
}

export function getLightStreakScale(stretch: number): number {
  return 1 + Math.max(0, Math.min(12, stretch)) * (11 / 12);
}

export function getGlowScanMask(
  red: number,
  green: number,
  blue: number,
  alpha: number,
  channel: string,
  threshold: number,
  smooth: boolean,
  smoothness: number,
  power: number,
): number {
  const channelValue = channel === 'Red'
    ? red / 255
    : channel === 'Green'
      ? green / 255
      : channel === 'Blue'
        ? blue / 255
        : channel === 'Alpha'
          ? alpha
          : (red * 0.2126 + green * 0.7152 + blue * 0.0722) / 255;
  const safeThreshold = Math.max(0, Math.min(1, threshold));
  if (!smooth) return channelValue >= safeThreshold ? 1 : 0;

  const softness = Math.max(0, Math.min(1, smoothness));
  if (softness === 0) return channelValue >= safeThreshold ? 1 : 0;
  const ramp = Math.max(0, Math.min(1, (channelValue - safeThreshold) / softness));
  const softenedRamp = ramp * ramp * (3 - 2 * ramp);
  return Math.pow(softenedRamp, Math.max(0.01, power));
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

function getEnumValue(
  effect: LayerEffect,
  key: string,
  options: string[],
  time: number,
  fps: number,
  fallback: string,
): string {
  const value = effect.properties[key];
  const baseValue = typeof value === 'string' && options.includes(value) ? value : fallback;
  const baseIndex = Math.max(0, options.indexOf(baseValue));
  const animatedIndex = evaluateProperty(effect.propertyKeyframes?.[key] ?? [], time, baseIndex, fps);
  return options[Math.max(0, Math.min(options.length - 1, Math.round(animatedIndex)))] ?? fallback;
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

  drawBlurredPass(blurred, brightPass, scattering * scale);

  compositeEffectPass(source, target, blurred, intensity);
  if (preserveAlpha) {
    target.context.save();
    target.context.globalCompositeOperation = 'destination-in';
    target.context.drawImage(source.canvas, 0, 0);
    target.context.restore();
  }
}

function drawBlurredPass(
  blurred: EffectCanvas,
  brightPass: EffectCanvas,
  blurRadius: number,
  drawPass: (context: CanvasRenderingContext2D) => void = (context) => {
    context.drawImage(brightPass.canvas, 0, 0);
  },
): void {
  const { width, height } = blurred.canvas;
  blurred.context.clearRect(0, 0, width, height);
  blurred.context.save();
  blurred.context.filter = `blur(${blurRadius}px)`;
  drawPass(blurred.context);
  blurred.context.restore();
}

function compositeEffectPass(
  source: EffectCanvas,
  target: EffectCanvas,
  blurred: EffectCanvas,
  intensity: number,
): void {
  const { width, height } = source.canvas;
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
}

function renderLightStreak(
  source: EffectCanvas,
  target: EffectCanvas,
  brightPass: EffectCanvas,
  blurred: EffectCanvas,
  effect: LayerEffect,
  time: number,
  fps: number,
  scale: number,
  layerWidth: number,
  layerHeight: number,
  paddingX: number,
  paddingY: number,
): void {
  const thresholdValue = getNumericValue(effect, 'Threshold', time, fps, 0.15);
  const threshold = Math.max(0, Math.min(1, thresholdValue));
  const intensity = Math.max(0, getNumericValue(effect, 'Intensity', time, fps, 0.78));
  const blur = Math.max(0, getNumericValue(effect, 'Blur', time, fps, 0.31));
  const stretch = getLightStreakScale(getNumericValue(effect, 'Stretch', time, fps, 0.93));
  const color = parseColorChannels(getColorValue(effect, 'Tint', time, fps, '#808080'));
  const { width, height } = source.canvas;
  const sourcePixels = source.context.getImageData(0, 0, width, height);
  const brightPixels = brightPass.context.createImageData(width, height);
  const contentX = paddingX * scale;
  const contentY = paddingY * scale;
  const contentWidth = layerWidth * scale;
  const contentHeight = layerHeight * scale;
  const streakWidth = contentWidth * stretch;
  const centerX = contentX + contentWidth / 2;

  for (let index = 0; index < sourcePixels.data.length; index += 4) {
    const alpha = sourcePixels.data[index + 3] / 255;
    const luminance = (
      sourcePixels.data[index] * 0.2126 +
      sourcePixels.data[index + 1] * 0.7152 +
      sourcePixels.data[index + 2] * 0.0722
    ) / 255;
    const mask = getGlowMask(luminance, [threshold, 1]) * alpha;

    brightPixels.data[index] = color[0];
    brightPixels.data[index + 1] = color[1];
    brightPixels.data[index + 2] = color[2];
    brightPixels.data[index + 3] = Math.round(mask * 255);
  }

  brightPass.context.putImageData(brightPixels, 0, 0);
  drawBlurredPass(blurred, brightPass, blur * scale, (blurContext) => {
    blurContext.drawImage(
      brightPass.canvas,
      contentX,
      contentY,
      contentWidth,
      contentHeight,
      centerX - streakWidth / 2,
      contentY,
      streakWidth,
      contentHeight,
    );
  });
  compositeEffectPass(source, target, blurred, intensity);
}

function renderGlowScan(
  source: EffectCanvas,
  target: EffectCanvas,
  brightPass: EffectCanvas,
  blurred: EffectCanvas,
  effect: LayerEffect,
  time: number,
  fps: number,
  scale: number,
): void {
  const channel = getEnumValue(
    effect,
    'Channel',
    ['Luminance', 'Red', 'Green', 'Blue', 'Alpha'],
    time,
    fps,
    'Luminance',
  );
  const threshold = getNumericValue(effect, 'Threshold', time, fps, 0.1);
  const radius = Math.max(0, getNumericValue(effect, 'Radius', time, fps, 1.17));
  const scattering = Math.max(0, getNumericValue(effect, 'Scattering', time, fps, 7.94));
  const intensity = Math.max(0, getNumericValue(effect, 'Intensity', time, fps, 0.1));
  const color = parseColorChannels(getColorValue(effect, 'Glow Color', time, fps, '#ffffff'));
  const smoothEnabled = getBooleanValue(effect, 'Smooth Enabled', time, fps, true);
  const smooth = smoothEnabled && getBooleanValue(effect, 'Smooth', time, fps, true);
  const smoothness = getNumericValue(effect, 'Smoothness', time, fps, 0.5);
  const power = getNumericValue(effect, 'Power', time, fps, 5);
  const blendMode = getEnumValue(
    effect,
    'Blend Mode',
    ['Solid Color', 'Normal', 'Add', 'Screen', 'Overlay'],
    time,
    fps,
    'Solid Color',
  );
  const { width, height } = source.canvas;
  const sourcePixels = source.context.getImageData(0, 0, width, height);
  const brightPixels = brightPass.context.createImageData(width, height);

  for (let index = 0; index < sourcePixels.data.length; index += 4) {
    const alpha = sourcePixels.data[index + 3] / 255;
    const channelMask = getGlowScanMask(
      sourcePixels.data[index],
      sourcePixels.data[index + 1],
      sourcePixels.data[index + 2],
      alpha,
      channel,
      threshold,
      smooth,
      smoothness,
      power,
    );
    const mask = channelMask * (channel === 'Alpha' ? 1 : alpha);

    brightPixels.data[index] = color[0];
    brightPixels.data[index + 1] = color[1];
    brightPixels.data[index + 2] = color[2];
    brightPixels.data[index + 3] = Math.round(mask * 255);
  }

  brightPass.context.putImageData(brightPixels, 0, 0);
  drawBlurredPass(blurred, brightPass, (radius + scattering) * scale);

  const compositeMode: GlobalCompositeOperation = blendMode === 'Solid Color'
    ? 'source-atop'
    : blendMode === 'Normal'
      ? 'source-over'
      : blendMode === 'Add'
        ? 'lighter'
        : blendMode === 'Screen'
          ? 'screen'
          : 'overlay';
  const { width: canvasWidth, height: canvasHeight } = source.canvas;
  target.context.clearRect(0, 0, canvasWidth, canvasHeight);
  target.context.drawImage(source.canvas, 0, 0);
  if (intensity > 0) {
    target.context.save();
    target.context.globalCompositeOperation = compositeMode;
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
}

function getEffectPadding(
  layer: EditorLayerProperties,
  effects: LayerEffect[],
  time: number,
  fps: number,
): [number, number] {
  let paddingX = 0;
  let paddingY = 0;

  for (const effect of effects) {
    if (effect.name === 'Glow') {
      const pad = Math.ceil(Math.max(0, getNumericValue(effect, 'Scattering', time, fps, 7)) * 3);
      paddingX = Math.max(paddingX, pad);
      paddingY = Math.max(paddingY, pad);
    } else if (effect.name === 'Light Streak') {
      const blur = Math.max(0, getNumericValue(effect, 'Blur', time, fps, 0.31));
      const stretch = getLightStreakScale(getNumericValue(effect, 'Stretch', time, fps, 0.93));
      paddingX = Math.max(
        paddingX,
        Math.ceil(blur * 3 + (layer.width * (stretch - 1)) / 2),
      );
      paddingY = Math.max(paddingY, Math.ceil(blur * 3));
    } else if (effect.name === 'Glow Scan') {
      const blur = Math.max(0, getNumericValue(effect, 'Radius', time, fps, 1.17))
        + Math.max(0, getNumericValue(effect, 'Scattering', time, fps, 7.94));
      const pad = Math.ceil(blur * 3);
      paddingX = Math.max(paddingX, pad);
      paddingY = Math.max(paddingY, pad);
    }
  }

  return [paddingX, paddingY];
}

export function renderLayerEffects(
  layer: EditorLayerProperties,
  time: number,
  fps: number,
  drawSource: (context: CanvasRenderingContext2D) => void,
  maxBufferSide = EFFECT_BUFFER_MAX_SIDE,
): RenderedLayerEffects | undefined {
  const effects = getEnabledEffects(layer);
  if (effects.length === 0) return undefined;

  const logicalWidth = Math.max(1, layer.width);
  const logicalHeight = Math.max(1, layer.height);
  const [paddingX, paddingY] = getEffectPadding(layer, effects, time, fps);
  const paddedWidth = logicalWidth + paddingX * 2;
  const paddedHeight = logicalHeight + paddingY * 2;
  const scale = Math.min(1, maxBufferSide / Math.max(paddedWidth, paddedHeight));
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
    paddingX * scale,
    paddingY * scale,
  );
  drawSource(canvases.first.context);
  canvases.first.context.setTransform(1, 0, 0, 1, 0, 0);

  let current = canvases.first;
  let target = canvases.second;
  for (const effect of effects) {
    const capturePerformance = isPerformanceCaptureActive();
    const effectStartedAt = capturePerformance ? performance.now() : 0;
    if (effect.name === 'Glow') {
      renderGlow(current, target, canvases.brightPass, canvases.blurred, effect, time, fps, scale);
      [current, target] = [target, current];
    } else if (effect.name === 'Light Streak') {
      renderLightStreak(
        current,
        target,
        canvases.brightPass,
        canvases.blurred,
        effect,
        time,
        fps,
        scale,
        logicalWidth,
        logicalHeight,
        paddingX,
        paddingY,
      );
      [current, target] = [target, current];
    } else if (effect.name === 'Glow Scan') {
      renderGlowScan(current, target, canvases.brightPass, canvases.blurred, effect, time, fps, scale);
      [current, target] = [target, current];
    }
    if (capturePerformance) {
      reportEffectPassTime(effect.name, performance.now() - effectStartedAt);
    }
  }

  return { canvas: current.canvas, paddingX, paddingY };
}
