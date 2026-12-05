// How long drawing one preview frame takes (shown as "Frame Render Time").
// The number is smoothed, and listeners are told at most four times a second,
// so showing it never costs the speed it measures.

export type MeasuredComponent = 'preview' | 'timeline' | 'properties';

export type PerformanceSnapshot = {
  frameTimeMs: number;
  droppedFrames: number;
  jsTimeMs: number;
  canvasDrawMs: number;
  effectPassMs: number;
  glowMs: number;
  lightStreakMs: number;
  glowScanMs: number;
  previewRendersPerSecond: number;
  timelineRendersPerSecond: number;
  propertiesRendersPerSecond: number;
  videoSeeks: number;
  videoSeeksDuringPlayback: number;
};

const HUD_STORAGE_KEY = 'brx-editor-performance-hud';

let value = 0;
let lastNotify = 0;
let performanceHudEnabled: boolean | undefined;
const listeners = new Set<() => void>();
const performanceListeners = new Set<() => void>();
const hudListeners = new Set<() => void>();
const renderCounts: Record<MeasuredComponent, number> = {
  preview: 0,
  timeline: 0,
  properties: 0,
};
let benchmarkActive = false;
let currentCanvasDrawMs = 0;
let currentEffectPassMs = 0;
let currentGlowMs = 0;
let currentLightStreakMs = 0;
let currentGlowScanMs = 0;
let lastMetricsNotify = 0;
let lastCountSampleAt = performance.now();
let lastRenderCounts: Record<MeasuredComponent, number> = {
  preview: 0,
  timeline: 0,
  properties: 0,
};
let videoSeeks = 0;
let videoSeeksDuringPlayback = 0;

let performanceSnapshot: PerformanceSnapshot = {
  frameTimeMs: 0,
  droppedFrames: 0,
  jsTimeMs: 0,
  canvasDrawMs: 0,
  effectPassMs: 0,
  glowMs: 0,
  lightStreakMs: 0,
  glowScanMs: 0,
  previewRendersPerSecond: 0,
  timelineRendersPerSecond: 0,
  propertiesRendersPerSecond: 0,
  videoSeeks: 0,
  videoSeeksDuringPlayback: 0,
};

function isHudEnabled(): boolean {
  if (performanceHudEnabled === undefined) {
    performanceHudEnabled = typeof localStorage !== 'undefined' &&
      localStorage.getItem(HUD_STORAGE_KEY) === 'true';
  }
  return performanceHudEnabled;
}

function notifyPerformanceListeners(): void {
  const now = performance.now();
  if (now - lastMetricsNotify < 250) return;

  const elapsedSeconds = Math.max(0.001, (now - lastCountSampleAt) / 1000);
  const previewRendersPerSecond =
    (renderCounts.preview - lastRenderCounts.preview) / elapsedSeconds;
  const timelineRendersPerSecond =
    (renderCounts.timeline - lastRenderCounts.timeline) / elapsedSeconds;
  const propertiesRendersPerSecond =
    (renderCounts.properties - lastRenderCounts.properties) / elapsedSeconds;

  lastCountSampleAt = now;
  lastMetricsNotify = now;
  lastRenderCounts = { ...renderCounts };
  performanceSnapshot = {
    ...performanceSnapshot,
    previewRendersPerSecond,
    timelineRendersPerSecond,
    propertiesRendersPerSecond,
    videoSeeks,
    videoSeeksDuringPlayback,
  };
  performanceListeners.forEach((listener) => listener());
}

export function getPerformanceHudEnabled(): boolean {
  return isHudEnabled();
}

export function setPerformanceHudEnabled(enabled: boolean): void {
  performanceHudEnabled = enabled;
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(HUD_STORAGE_KEY, String(enabled));
  }
  if (enabled) resetPerformanceSnapshot();
  hudListeners.forEach((listener) => listener());
}

export function subscribePerformanceHud(listener: () => void): () => void {
  hudListeners.add(listener);
  return () => hudListeners.delete(listener);
}

export function isPerformanceCaptureActive(): boolean {
  return isHudEnabled() || benchmarkActive;
}

export function setPerformanceBenchmarkActive(active: boolean): void {
  benchmarkActive = active;
}

export function getPerformanceSnapshot(): PerformanceSnapshot {
  return performanceSnapshot;
}

export function subscribePerformanceSnapshot(
  listener: () => void,
): () => void {
  performanceListeners.add(listener);
  return () => performanceListeners.delete(listener);
}

export function resetPerformanceSnapshot(): void {
  currentCanvasDrawMs = 0;
  currentEffectPassMs = 0;
  currentGlowMs = 0;
  currentLightStreakMs = 0;
  currentGlowScanMs = 0;
  videoSeeks = 0;
  videoSeeksDuringPlayback = 0;
  renderCounts.preview = 0;
  renderCounts.timeline = 0;
  renderCounts.properties = 0;
  lastRenderCounts = { ...renderCounts };
  lastCountSampleAt = performance.now();
  lastMetricsNotify = 0;
  performanceSnapshot = {
    frameTimeMs: 0,
    droppedFrames: 0,
    jsTimeMs: 0,
    canvasDrawMs: 0,
    effectPassMs: 0,
    glowMs: 0,
    lightStreakMs: 0,
    glowScanMs: 0,
    previewRendersPerSecond: 0,
    timelineRendersPerSecond: 0,
    propertiesRendersPerSecond: 0,
    videoSeeks: 0,
    videoSeeksDuringPlayback: 0,
  };
  performanceListeners.forEach((listener) => listener());
}

export function beginPerformanceFrame(): void {
  if (!isPerformanceCaptureActive()) return;
  currentCanvasDrawMs = 0;
  currentEffectPassMs = 0;
  currentGlowMs = 0;
  currentLightStreakMs = 0;
  currentGlowScanMs = 0;
}

export function reportCanvasDrawTime(milliseconds: number): void {
  if (isPerformanceCaptureActive()) currentCanvasDrawMs += milliseconds;
}

export function reportEffectPassTime(
  effectName: string,
  milliseconds: number,
): void {
  if (!isPerformanceCaptureActive()) return;
  currentEffectPassMs += milliseconds;
  if (effectName === 'Glow') currentGlowMs += milliseconds;
  if (effectName === 'Light Streak') currentLightStreakMs += milliseconds;
  if (effectName === 'Glow Scan') currentGlowScanMs += milliseconds;
}

export function reportVideoSeek(isPlaying: boolean): void {
  if (!isPerformanceCaptureActive()) return;
  videoSeeks += 1;
  if (isPlaying) videoSeeksDuringPlayback += 1;
}

export function recordComponentRender(component: MeasuredComponent): void {
  if (isPerformanceCaptureActive()) renderCounts[component] += 1;
}

export function reportPerformanceFrame(
  frameTimeMs: number,
  jsTimeMs: number,
  droppedFrames: number,
): void {
  if (!isPerformanceCaptureActive()) return;

  const blend = (previous: number, next: number) =>
    previous === 0 ? next : previous * 0.8 + next * 0.2;
  performanceSnapshot = {
    ...performanceSnapshot,
    frameTimeMs: blend(performanceSnapshot.frameTimeMs, frameTimeMs),
    droppedFrames: performanceSnapshot.droppedFrames + droppedFrames,
    jsTimeMs: blend(performanceSnapshot.jsTimeMs, jsTimeMs),
    canvasDrawMs: currentCanvasDrawMs,
    effectPassMs: currentEffectPassMs,
    glowMs: currentGlowMs,
    lightStreakMs: currentLightStreakMs,
    glowScanMs: currentGlowScanMs,
  };
  notifyPerformanceListeners();
}

export function reportRenderTime(milliseconds: number): void {
  value = value === 0 ? milliseconds : value * 0.8 + milliseconds * 0.2;

  const now = performance.now();

  if (now - lastNotify < 250) {
    return;
  }

  lastNotify = now;
  listeners.forEach((listener) => listener());
}

export function getRenderTime(): number {
  return Math.round(value);
}

export function subscribeRenderTime(listener: () => void): () => void {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}
