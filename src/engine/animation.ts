import { fxFields } from './fx';
import { easeAt } from './bezier';
import { runExpression } from './expression';
import { LAYER_FIELDS, readField, writeRaw } from './layerFields';
import type { Animation, Keyframe, LayerField } from './layerFields';
import type { Layer, Transform } from './layers';

export const KEYFRAME_EPSILON = 1e-4;

function sameTime(a: number, b: number): boolean {
  return Math.abs(a - b) < KEYFRAME_EPSILON;
}

export function withFrames(animation: Animation, field: LayerField, frames: Keyframe[]): Animation {
  const next: Animation = { ...animation };
  next[field] = frames;
  return next;
}

export function withoutField(animation: Animation, field: LayerField): Animation {
  const next: Animation = { ...animation };
  delete next[field];
  return next;
}

/** Adds a keyframe, or replaces the one at the same time. */
export function upsertKeyframe(frames: readonly Keyframe[], time: number, value: number): Keyframe[] {
  const rest = frames.filter((k) => !sameTime(k.time, time));
  const old = frames.find((k) => sameTime(k.time, time));
  return [...rest, { ...old, time, value, src: undefined, fx: undefined }].sort((a, b) => a.time - b.time);
}

/**
 * Value between keyframes (linear), or null when there are none.
 * TODO(next recording): Curve Editor easing, Wiggle, Expression and Audio Reactor.
 */
export function interpolate(frames: readonly Keyframe[], time: number): number | null {
  if (frames.length === 0) return null;
  const first = frames[0];
  const last = frames[frames.length - 1];
  if (time <= first.time) return first.value;
  if (time >= last.time) return last.value;
  for (let i = 0; i < frames.length - 1; i += 1) {
    const a = frames[i];
    const b = frames[i + 1];
    if (time >= a.time && time < b.time) {
      const t = (time - a.time) / (b.time - a.time);
      if (a.mode === 'hold') return a.value;
      const p = a.mode === 'bezier' && a.curve ? easeAt(a.curve, t) : t;
      return a.value + (b.value - a.value) * p;
    }
  }
  return last.value;
}

/** The layer as it looks at `time`: animated fields are replaced by their interpolated values. */
export function evaluateLayer(layer: Layer, time: number): Layer {
  let result = layer;
  const fields: readonly LayerField[] = layer.effects ? [...LAYER_FIELDS, ...fxFields(layer)] : LAYER_FIELDS;
  for (const field of fields) {
    const frames = layer.animation[field];
    const lines = layer.expressions?.[field];
    if (frames === undefined && lines === undefined) continue;
    let value = (frames && interpolate(frames, time)) ?? readField(layer, field);
    if (lines) {
      const { start, duration } = layer;
      value = runExpression(lines, { time, value, start, duration }).value;
    }
    result = { ...result, ...writeRaw(result, field, value) };
  }
  return result;
}

/** What changes when a layer is edited (and what undo has to restore). */
export function snapshotAll(layer: Layer): Partial<Layer> {
  return { effects: layer.effects, shapes: layer.shapes, adjust: layer.adjust, beatFx: layer.beatFx, av: layer.av, textProps: layer.textProps, transform: layer.transform, motionBlur: layer.motionBlur, animation: layer.animation };
}

/** Sets a field: a keyframe at `time` if the field is animated, else the plain value. */
function setOne(layer: Layer, field: LayerField, value: number, time: number): Layer {
  const frames = layer.animation[field];
  if (frames === undefined) return { ...layer, ...writeRaw(layer, field, value) };
  return {
    ...layer,
    animation: withFrames(layer.animation, field, upsertKeyframe(frames, time, value)),
  };
}

/** Patch for editing one field; linked Scale moves both axes. */
export function editField(layer: Layer, field: LayerField, value: number, time: number): Partial<Layer> {
  let result = setOne(layer, field, value, time);
  if (layer.transform.scaleLinked && (field === 'scaleX' || field === 'scaleY')) {
    result = setOne(result, field === 'scaleX' ? 'scaleY' : 'scaleX', value, time);
  }
  return snapshotAll(result);
}

const TRANSFORM_FIELDS: readonly LayerField[] = [
  'posX',
  'posY',
  'scaleX',
  'scaleY',
  'pivX',
  'pivY',
  'turns',
  'degrees',
  'opacity',
];

// Differences smaller than this are rounding noise from the handle gestures.
const CHANGE_TOLERANCE = 0.0051;

/** Patch that moves the layer's (evaluated) transform to `next`, keyframing animated fields. */
export function editTransform(raw: Layer, next: Transform, time: number): Partial<Layer> {
  const current = evaluateLayer(raw, time);
  const target: Layer = { ...current, transform: next };
  let result = raw;
  for (const field of TRANSFORM_FIELDS) {
    const value = readField(target, field);
    if (Math.abs(value - readField(current, field)) > CHANGE_TOLERANCE) {
      result = setOne(result, field, value, time);
    }
  }
  return snapshotAll(result);
}

export function isAnimated(layer: Layer, fields: readonly LayerField[]): boolean {
  return fields.length > 0 && fields.every((f) => layer.animation[f] !== undefined);
}

/** Sorted keyframe times of the given fields. */
export function rowKeyframeTimes(layer: Layer, fields: readonly LayerField[]): number[] {
  const times: number[] = [];
  // Effect keyframes show wherever all of the layer's keyframes are asked for.
  const all = fields === LAYER_FIELDS ? [...fields, ...fxFields(layer)] : fields;
  for (const field of all) {
    for (const k of layer.animation[field] ?? []) {
      if (!times.some((t) => sameTime(t, k.time))) times.push(k.time);
    }
  }
  return times.sort((a, b) => a - b);
}

/**
 * Stopwatch: turns animation on (no keyframe yet) or off. Turning it off keeps the value that
 * is shown at `time` as the plain value.
 */
export function toggleAnimation(layer: Layer, fields: readonly LayerField[], time: number): Partial<Layer> {
  if (isAnimated(layer, fields)) {
    const current = evaluateLayer(layer, time);
    let base = layer;
    let animation = layer.animation;
    for (const field of fields) {
      base = { ...base, ...writeRaw(base, field, readField(current, field)) };
      animation = withoutField(animation, field);
    }
    return { effects: base.effects, shapes: base.shapes, adjust: base.adjust, beatFx: base.beatFx, av: base.av, textProps: base.textProps, transform: base.transform, motionBlur: base.motionBlur, animation };
  }
  let animation = layer.animation;
  for (const field of fields) animation = withFrames(animation, field, []);
  return { animation };
}

/** The "+" button: adds keyframes (with the values shown now) at `time`, or removes them if present. */
export function toggleKeyframeAt(layer: Layer, fields: readonly LayerField[], time: number): Partial<Layer> {
  const exists = fields.some((f) => (layer.animation[f] ?? []).some((k) => sameTime(k.time, time)));
  const current = evaluateLayer(layer, time);
  let animation = layer.animation;
  for (const field of fields) {
    const frames = animation[field] ?? [];
    const next = exists
      ? frames.filter((k) => !sameTime(k.time, time))
      : upsertKeyframe(frames, time, readField(current, field));
    animation = withFrames(animation, field, next);
  }
  return { animation };
}