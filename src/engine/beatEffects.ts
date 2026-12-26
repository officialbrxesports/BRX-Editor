import { interpolate } from './animation';
import type { BeatField } from './beatFields';
import { readField } from './layerFields';
import type { Animation, Keyframe, LayerField } from './layerFields';
import type { Layer } from './layers';

export const EFFECTS = ['scale', 'jump', 'random', 'flash', 'glow', 'ghost', 'rgb', 'glitch', 'velocity'] as const;
export type BeatEffect = (typeof EFFECTS)[number];

export interface BeatTime {
  /** Project seconds. */
  time: number;
  strength: number;
}

/** Project times of the beats that fall inside the layer's clip. */
export function beatTimes(layer: Layer): BeatTime[] {
  const trimIn = layer.av?.trimIn ?? 0;
  return (layer.beats ?? [])
    .map((b) => ({ time: layer.start + (b.time - trimIn) * layer.stretch, strength: b.strength }))
    .filter((b) => b.time >= layer.start && b.time < layer.start + layer.duration);
}

const FIELD_OF: Partial<Record<BeatEffect, BeatField>> = {
  flash: 'beatFlash',
  glow: 'beatGlow',
  ghost: 'beatGhost',
  rgb: 'beatRgb',
  glitch: 'beatGlitch',
};

/** Stable pseudo random number in -1 ... 1. */
const random = (seed: number): number => {
  const v = Math.sin(seed * 12.9898) * 43758.5453;
  return (v - Math.floor(v)) * 2 - 1;
};

/** New animation of `target`; earlier Beat Tool keys on the same fields are replaced. */
export function generateEffect(
  target: Layer,
  beats: readonly BeatTime[],
  effect: BeatEffect,
  duration: number,
  amount: number,
  fps: number,
): { animation: Animation; count: number } {
  const animation = { ...target.animation };
  let count = 0;
  const frame = 1 / fps;
  const snap = (t: number) => Math.round(t * fps) / fps;
  const single = FIELD_OF[effect];
  const fields: LayerField[] = single
    ? [single]
    : effect === 'jump' ? ['posY'] : effect === 'random' ? ['posX', 'posY'] : ['scaleX', 'scaleY'];

  fields.forEach((field, axis) => {
    const own = (animation[field] ?? []).filter((k) => k.src !== 'beat');
    const made = new Map<number, Keyframe>();
    const base = (t: number) => (own.length > 0 ? interpolate(own, t) : null) ?? readField(target, field);
    const put = (time: number, value: number, mode: Keyframe['mode'] = 'linear') => {
      const t = snap(Math.max(0, time));
      // The person's own keys are never overwritten.
      if (own.some((k) => Math.abs(k.time - t) < frame / 2)) return;
      const curve: Keyframe['curve'] = mode === 'bezier' ? [0, 0, 0.58, 1] : undefined;
      made.set(t, { time: t, value, mode, curve, src: 'beat', fx: effect });
    };

    beats.forEach((beat, i) => {
      const t = snap(beat.time);
      const next = beats[i + 1] ? snap(beats[i + 1].time) : Infinity;
      const end = Math.max(t + frame, Math.min(t + duration, next - 2 * frame));
      const rest = base(t);
      if (effect === 'random') {
        if (i === 0) put(t - frame, rest, 'hold');
        put(t, rest + random(i * 2 + axis + 1) * amount * 0.15, 'hold');
        return;
      }
      put(t - frame, single ? 0 : rest, 'linear');
      if (effect === 'glitch') {
        for (let n = 0; n < 4; n += 1) {
          const at = t + (n * duration) / 4;
          if (at < end) put(at, amount * Math.abs(random(i * 4 + n + 1)), 'hold');
        }
        put(end, 0, 'hold');
        return;
      }
      const peak = single
        ? amount
        : effect === 'jump'
          ? rest + amount * 0.15 // positions grow upwards
          : rest * (1 + amount * (effect === 'velocity' ? beat.strength : 1));
      put(t, peak, 'bezier');
      put(end, single ? 0 : base(end), 'hold');
    });

    count += made.size;
    const merged = [...own, ...made.values()].sort((a, b) => a.time - b.time);
    if (merged.length > 0) animation[field] = merged;
    else delete animation[field];
  });
  return { animation, count };
}
