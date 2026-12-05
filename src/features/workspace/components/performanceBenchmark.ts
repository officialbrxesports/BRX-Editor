import type { EditorLayerProperties, LayerEffect } from '../../project/project.types';
import { getDefaultEffectProperties } from '../effects/effectDefinitions';
import { renderLayerEffects } from '../effects/effectsRenderer';
import {
  beginPerformanceFrame,
  getPerformanceSnapshot,
  reportCanvasDrawTime,
  reportPerformanceFrame,
  resetPerformanceSnapshot,
  setPerformanceBenchmarkActive,
} from './renderStats';

const BENCHMARK_DURATION_MS = 10_000;
const BENCHMARK_WIDTH = 1920;
const BENCHMARK_HEIGHT = 1080;
const BENCHMARK_FPS = 30;

export type PerformanceBenchmarkResult = {
  frames: number;
  elapsedMs: number;
  averageFps: number;
  worstFrameMs: number;
  worstRenderMs: number;
  effectPassMs: number;
  glowMs: number;
  lightStreakMs: number;
  glowScanMs: number;
};

let benchmarkRunning = false;

function createBenchmarkLayer(): EditorLayerProperties {
  const effects: LayerEffect[] = ['Glow', 'Light Streak', 'Glow Scan'].map(
    (name) => ({
      id: `benchmark-${name}`,
      name,
      enabled: true,
      properties: getDefaultEffectProperties(name),
    }),
  );

  return {
    id: 'benchmark-1080p-video',
    name: 'Synthetic 1080p video',
    type: 'video',
    x: 0,
    y: 0,
    width: BENCHMARK_WIDTH,
    height: BENCHMARK_HEIGHT,
    rotation: 0,
    opacity: 1,
    effects,
  };
}

function drawSyntheticVideoFrame(
  context: CanvasRenderingContext2D,
  seconds: number,
): void {
  context.fillStyle = '#070b18';
  context.fillRect(0, 0, BENCHMARK_WIDTH, BENCHMARK_HEIGHT);

  const colors = ['#ffffff', '#75d9ff', '#ffbd62', '#ff6fbe', '#a8ff76'];
  for (let index = 0; index < colors.length; index += 1) {
    const x = (seconds * 220 + index * 367) % BENCHMARK_WIDTH;
    const y = 140 + index * 190;
    const radius = 52 + (index % 3) * 22;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fillStyle = colors[index];
    context.fill();
  }
}

export function runPerformanceBenchmark(): Promise<PerformanceBenchmarkResult> {
  if (benchmarkRunning) {
    return Promise.reject(new Error('The performance benchmark is already running.'));
  }

  const sourceCanvas = document.createElement('canvas');
  sourceCanvas.width = BENCHMARK_WIDTH;
  sourceCanvas.height = BENCHMARK_HEIGHT;
  const sourceContext = sourceCanvas.getContext('2d');
  if (!sourceContext) {
    return Promise.reject(new Error('Unable to create the benchmark video canvas.'));
  }

  const layer = createBenchmarkLayer();
  benchmarkRunning = true;
  setPerformanceBenchmarkActive(true);
  resetPerformanceSnapshot();

  return new Promise((resolve, reject) => {
    const startedAt = performance.now();
    let previousFrameAt = startedAt;
    let frameCount = 0;
    let worstFrameMs = 0;
    let worstRenderMs = 0;

    const finish = (result?: PerformanceBenchmarkResult, error?: unknown) => {
      benchmarkRunning = false;
      setPerformanceBenchmarkActive(false);
      if (error !== undefined) {
        reject(error);
      } else if (result) {
        console.info('[BRX Editor performance benchmark]', result);
        resolve(result);
      }
    };

    const tick = (frameAt: number) => {
      try {
        const intervalMs = frameAt - previousFrameAt;
        previousFrameAt = frameAt;
        frameCount += 1;
        worstFrameMs = Math.max(worstFrameMs, intervalMs);

        beginPerformanceFrame();
        const renderStartedAt = performance.now();
        const seconds = (frameAt - startedAt) / 1000;
        drawSyntheticVideoFrame(sourceContext, seconds);
        const rendered = renderLayerEffects(
          layer,
          seconds,
          BENCHMARK_FPS,
          (context) => context.drawImage(sourceCanvas, 0, 0),
          960,
        );
        if (!rendered) {
          throw new Error('The benchmark effects could not be rendered.');
        }

        const renderMs = performance.now() - renderStartedAt;
        worstRenderMs = Math.max(worstRenderMs, renderMs);
        reportCanvasDrawTime(renderMs);
        const targetFrameMs = 1000 / BENCHMARK_FPS;
        reportPerformanceFrame(
          intervalMs,
          renderMs,
          Math.max(0, Math.floor(intervalMs / targetFrameMs) - 1),
        );

        const elapsedMs = performance.now() - startedAt;
        if (elapsedMs >= BENCHMARK_DURATION_MS) {
          const metrics = getPerformanceSnapshot();
          const result = {
            frames: frameCount,
            elapsedMs,
            averageFps: frameCount / (elapsedMs / 1000),
            worstFrameMs,
            worstRenderMs,
            effectPassMs: metrics.effectPassMs,
            glowMs: metrics.glowMs,
            lightStreakMs: metrics.lightStreakMs,
            glowScanMs: metrics.glowScanMs,
          };
          finish(result);
          return;
        }

        requestAnimationFrame(tick);
      } catch (error) {
        finish(undefined, error);
      }
    };

    requestAnimationFrame(tick);
  });
}
