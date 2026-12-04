import { describe, expect, it } from 'vitest';

import type { Keyframe } from '../project/project.types';
import { cubicBezierProgress, evaluateProperty, normalizeKeyframesByFrame, upsertKeyframeByFrame } from './animation';

const keyframes = (
  interpolation: Keyframe['interpolation'] = 'linear',
): Keyframe[] => [
  { id: 'a', time: 0, value: 10, interpolation },
  { id: 'b', time: 2, value: 30, interpolation: 'linear' },
];

describe('evaluateProperty', () => {
  it('supports cubic bezier easing, linear curves, and y overshoot', () => {
    expect(cubicBezierProgress(0.35, { x1: 0, y1: 0, x2: 1, y2: 1 })).toBeCloseTo(0.35, 6);
    expect(cubicBezierProgress(0.5, { x1: 0.42, y1: 0, x2: 0.58, y2: 1 })).toBeCloseTo(0.5, 5);
    expect(cubicBezierProgress(0.5, { x1: 0, y1: 2, x2: 1, y2: 2 })).toBeGreaterThan(1);
  });

  it('prefers easing data on a keyframe while retaining hold behavior', () => {
    const curved = keyframes();
    curved[0].easing = { x1: 0, y1: 0, x2: 0.1, y2: 1 };
    expect(evaluateProperty(curved, 0.5, 0)).toBeGreaterThan(15);
    expect(evaluateProperty(keyframes('hold'), 1, 0)).toBe(10);
  });
  it('uses the fallback for invalid time or no keyframes', () => {
    expect(evaluateProperty([], 1, 7)).toBe(7);
    expect(evaluateProperty(keyframes(), Number.NaN, 7)).toBe(7);
  });

  it('holds endpoint values outside the keyed range', () => {
    expect(evaluateProperty(keyframes(), -1, 0)).toBe(10);
    expect(evaluateProperty(keyframes(), 3, 0)).toBe(30);
  });

  it('linearly interpolates and sorts without mutating input', () => {
    const unordered = keyframes().reverse();
    expect(evaluateProperty(unordered, 1, 0)).toBe(20);
    expect(unordered[0].id).toBe('b');
  });

  it('supports hold and all ease curves', () => {
    expect(evaluateProperty(keyframes('hold'), 1, 0)).toBe(10);
    expect(evaluateProperty(keyframes('ease-in'), 1, 0)).toBe(15);
    expect(evaluateProperty(keyframes('ease-out'), 1, 0)).toBe(25);
    expect(evaluateProperty(keyframes('ease-in-out'), 0.5, 0)).toBe(12.5);
    expect(evaluateProperty(keyframes('ease-in-out'), 1.5, 0)).toBe(27.5);
  });

  it('uses the last keyframe at duplicate times and ignores invalid keys', () => {
    const duplicate = [
      { id: 'bad', time: Number.NaN, value: 80, interpolation: 'linear' },
      { id: 'first', time: 1, value: 10, interpolation: 'linear' },
      { id: 'last', time: 1, value: 20, interpolation: 'linear' },
      { id: 'end', time: 2, value: 30, interpolation: 'linear' },
    ] satisfies Keyframe[];
    expect(evaluateProperty(duplicate, 1, 0)).toBe(20);
  });
});

describe('frame-grid keyframes', () => {
  it('keeps one keyframe when the same frame is added twice', () => {
    const once = upsertKeyframeByFrame([], { id: 'first', time: 2 / 30, value: 1, interpolation: 'linear' }, 30);
    const twice = upsertKeyframeByFrame(once, { id: 'second', time: 2 / 30, value: 2, interpolation: 'linear' }, 30);
    expect(twice).toHaveLength(1);
    expect(twice[0]).toMatchObject({ id: 'first', value: 2, time: 2 / 30 });
  });

  it('merges distinct float times that snap to the same frame', () => {
    const first = upsertKeyframeByFrame([], { id: 'a', time: 0.33331, value: 1, interpolation: 'linear' }, 30);
    const merged = upsertKeyframeByFrame(first, { id: 'b', time: 0.33335, value: 7, interpolation: 'linear' }, 30);
    expect(merged).toHaveLength(1);
    expect(merged[0]).toMatchObject({ id: 'a', value: 7, time: 1 / 3 });
  });

  it('deduplicates saved keyframes on load, keeping the last one per frame', () => {
    const loaded = normalizeKeyframesByFrame([
      { id: 'old', time: 0.5, value: 2, interpolation: 'linear' },
      { id: 'last', time: 0.50001, value: 9, interpolation: 'ease-out' },
    ], 30);
    expect(loaded).toHaveLength(1);
    expect(loaded[0]).toMatchObject({ id: 'last', value: 9, interpolation: 'ease-out' });
  });
});
