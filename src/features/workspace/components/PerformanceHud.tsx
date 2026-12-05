import { useSyncExternalStore } from 'react';

import {
  getPerformanceHudEnabled,
  getPerformanceSnapshot,
  subscribePerformanceHud,
  subscribePerformanceSnapshot,
} from './renderStats';

import './PerformanceHud.css';

function formatMs(value: number): string {
  return `${value.toFixed(1)} ms`;
}

function PerformanceReadout() {
  const metrics = useSyncExternalStore(
    subscribePerformanceSnapshot,
    getPerformanceSnapshot,
  );
  const fps = metrics.frameTimeMs > 0 ? 1000 / metrics.frameTimeMs : 0;

  return (
    <aside className="performance-hud" aria-label="Performance HUD">
      <strong>PERFORMANCE</strong>
      <span>Frame {formatMs(metrics.frameTimeMs)} / {fps.toFixed(1)} fps</span>
      <span>Dropped frames {metrics.droppedFrames}</span>
      <span>JS render {formatMs(metrics.jsTimeMs)}</span>
      <span title="Inclusive synchronous Canvas2D layer-draw wall time; asynchronous GPU time is not exposed">
        Canvas2D layer draw {formatMs(metrics.canvasDrawMs)}
      </span>
      <span>
        Effects (last frame) {formatMs(metrics.effectPassMs)}
        {' '}· Glow {formatMs(metrics.glowMs)}
        {' '}· Streak {formatMs(metrics.lightStreakMs)}
        {' '}· Scan {formatMs(metrics.glowScanMs)}
      </span>
      <span>
        React renders/s · Preview {metrics.previewRendersPerSecond.toFixed(1)}
        {' '}· Timeline {metrics.timelineRendersPerSecond.toFixed(1)}
        {' '}· Properties {metrics.propertiesRendersPerSecond.toFixed(1)}
      </span>
      <span>
        Video seeks {metrics.videoSeeks}
        {' '}· while playing {metrics.videoSeeksDuringPlayback}
      </span>
    </aside>
  );
}

export default function PerformanceHud() {
  const enabled = useSyncExternalStore(
    subscribePerformanceHud,
    getPerformanceHudEnabled,
  );

  return enabled ? <PerformanceReadout /> : null;
}
