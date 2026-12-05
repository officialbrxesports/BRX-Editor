import type { Keyframe } from '../project/project.types';

/** Frame-grid utilities shared by transform and effect animation. */
export function frameNumber(time: number, fps: number): number {
  return Math.round(time * Math.max(1, fps));
}

export function snapTimeToFrame(time: number, fps: number): number {
  const safeFps = Math.max(1, fps);
  return frameNumber(time, safeFps) / safeFps;
}

/** Deduplicate by frame index, keeping the last keyframe encountered. */
export function normalizeKeyframesByFrame(keyframes: Keyframe[], fps: number): Keyframe[] {
  const byFrame = new Map<number, Keyframe>();
  for (const keyframe of keyframes) {
    if (!Number.isFinite(keyframe.time) || !Number.isFinite(keyframe.value)) continue;
    const frame = frameNumber(keyframe.time, fps);
    byFrame.set(frame, { ...keyframe, time: frame / Math.max(1, fps) });
  }
  return [...byFrame.entries()].sort(([a], [b]) => a - b).map(([, keyframe]) => keyframe);
}

/** Insert/update exactly one keyframe on a frame, preserving its id and easing. */
export function upsertKeyframeByFrame(
  keyframes: Keyframe[],
  keyframe: Keyframe,
  fps: number,
): Keyframe[] {
  const normalized = normalizeKeyframesByFrame(keyframes, fps);
  const frame = frameNumber(keyframe.time, fps);
  const existing = normalized.find((item) => frameNumber(item.time, fps) === frame);
  const next = { ...existing, ...keyframe, time: frame / Math.max(1, fps), id: existing?.id ?? keyframe.id };
  return [...normalized.filter((item) => frameNumber(item.time, fps) !== frame), next].sort((a, b) => a.time - b.time);
}

function cubicCoordinate(t: number, p1: number, p2: number): number {
  const inverse = 1 - t;
  return 3 * inverse * inverse * t * p1 + 3 * inverse * t * t * p2 + t * t * t;
}

/** Solve cubic-bezier x(t)=progress, then return y(t), with a bisection fallback. */
export function cubicBezierProgress(
  progress: number,
  easing: { x1: number; y1: number; x2: number; y2: number },
): number {
  const x = Math.max(0, Math.min(1, progress));
  const { x1, y1, x2, y2 } = easing;
  let t = x;
  for (let i = 0; i < 8; i += 1) {
    const error = cubicCoordinate(t, x1, x2) - x;
    const inverse = 1 - t;
    const derivative = 3 * inverse * inverse * x1 + 6 * inverse * t * (x2 - x1) + 3 * t * t * (1 - x2);
    if (Math.abs(error) < 1e-7) return cubicCoordinate(t, y1, y2);
    if (Math.abs(derivative) < 1e-7) break;
    const next = t - error / derivative;
    if (next < 0 || next > 1) break;
    t = next;
  }
  let low = 0;
  let high = 1;
  for (let i = 0; i < 30; i += 1) {
    t = (low + high) / 2;
    const solvedX = cubicCoordinate(t, x1, x2);
    if (Math.abs(solvedX - x) < 1e-7) break;
    if (solvedX < x) low = t;
    else high = t;
  }
  return cubicCoordinate(t, y1, y2);
}

// "Bounce" and "Elastic" settle on the next keyframe like an ease-out.
function easeOutBounce(x: number): number {
  const n1 = 7.5625;
  const d1 = 2.75;

  if (x < 1 / d1) return n1 * x * x;
  if (x < 2 / d1) return n1 * (x - 1.5 / d1) * (x - 1.5 / d1) + 0.75;
  if (x < 2.5 / d1) return n1 * (x - 2.25 / d1) * (x - 2.25 / d1) + 0.9375;

  return n1 * (x - 2.625 / d1) * (x - 2.625 / d1) + 0.984375;
}

function easeOutElastic(x: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;

  return 2 ** (-10 * x) * Math.sin(((x * 10 - 0.75) * (2 * Math.PI)) / 3) + 1;
}

export function evaluateProperty(
  keyframes: Keyframe[],
  time: number,
  fallback: number,
  fps = 30,
): number {
  if (!Number.isFinite(time)) return fallback;

  const sorted = normalizeKeyframesByFrame(keyframes, fps);

  if (sorted.length === 0) return fallback;

  const normalized = sorted;

  if (time <= normalized[0].time) return normalized[0].value;
  const last = normalized[normalized.length - 1];
  if (time >= last.time) return last.value;

  for (let index = 0; index < normalized.length - 1; index += 1) {
    const from = normalized[index];
    const to = normalized[index + 1];
    if (time < from.time || time > to.time) continue;

    const duration = to.time - from.time;
    if (duration <= 0 || from.interpolation === 'hold') return from.value;

    const rawProgress = Math.max(0, Math.min(1, (time - from.time) / duration));
    let progress = rawProgress;
    if (from.easing) {
      progress = cubicBezierProgress(rawProgress, from.easing);
    } else switch (from.interpolation) {
      case 'ease-in':
        progress = rawProgress * rawProgress;
        break;
      case 'ease-out':
        progress = 1 - (1 - rawProgress) ** 2;
        break;
      case 'ease-in-out':
        progress = rawProgress < 0.5
          ? 2 * rawProgress * rawProgress
          : 1 - ((-2 * rawProgress + 2) ** 2) / 2;
        break;
      case 'bounce':
        progress = easeOutBounce(rawProgress);
        break;
      case 'elastic':
        progress = easeOutElastic(rawProgress);
        break;
      case 'linear':
      default:
        progress = rawProgress;
    }

    return from.value + (to.value - from.value) * progress;
  }

  return fallback;
}

/** Evaluate both ends of a range from one frame-snapped keyframe group. */
export function evaluateRangeProperty(
  keyframes: Keyframe[],
  time: number,
  fallback: [number, number],
  fps = 30,
): [number, number] {
  const endKeyframes = keyframes.map((keyframe) => ({
    ...keyframe,
    value: typeof keyframe.endValue === 'number' && Number.isFinite(keyframe.endValue)
      ? keyframe.endValue
      : fallback[1],
  }));
  return [
    evaluateProperty(keyframes, time, fallback[0], fps),
    evaluateProperty(endKeyframes, time, fallback[1], fps),
  ];
}

export function parseColorChannels(color: string): [number, number, number] {
  const match = /^#?([0-9a-f]{6})$/i.exec(color);
  if (!match) return [255, 255, 255];
  const value = Number.parseInt(match[1], 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

export function formatColorChannels(red: number, green: number, blue: number): string {
  const channel = (value: number) => Math.round(Math.max(0, Math.min(255, value))).toString(16).padStart(2, '0');
  return `#${channel(red)}${channel(green)}${channel(blue)}`;
}

export function evaluateColorProperty(
  keyframes: Keyframe[],
  time: number,
  fallback: string,
  fps = 30,
): string {
  const fallbackChannels = parseColorChannels(fallback);
  const channels = [
    evaluateProperty(keyframes, time, fallbackChannels[0], fps),
    evaluateProperty(keyframes.map((keyframe) => ({
      ...keyframe,
      value: typeof keyframe.endValue === 'number' && Number.isFinite(keyframe.endValue)
        ? keyframe.endValue
        : fallbackChannels[1],
    })), time, fallbackChannels[1], fps),
    evaluateProperty(keyframes.map((keyframe) => ({
      ...keyframe,
      value: typeof keyframe.thirdValue === 'number' && Number.isFinite(keyframe.thirdValue)
        ? keyframe.thirdValue
        : fallbackChannels[2],
    })), time, fallbackChannels[2], fps),
  ];
  return formatColorChannels(channels[0], channels[1], channels[2]);
}
