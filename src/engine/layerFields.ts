import { isFxField, patchFx, readFx } from './fx';
import type { FxField } from './fx';
import {
  ADJUST_FIELDS,
  SHAPE_FIELDS,
  adjustOf,
  isAdjustField,
  parseShapeField,
  patchShape,
  shapeOf,
} from './shapes';
import { BEAT_FIELDS, isBeatField } from './beatFields';
import { avOf } from './avProps';
import { STYLE_FIELDS, isStyleField } from './textStyle';
import { textOf } from './textProps';
import type { Curve, KeyMode } from './bezier';
import type { Layer } from './layers';

/** Every number the Inspector lets the user drag (and animate). */
export const LAYER_FIELDS = [
  ...SHAPE_FIELDS,
  ...ADJUST_FIELDS,
  ...BEAT_FIELDS,
  'volume',
  'leftVolume',
  'rightVolume',
  ...STYLE_FIELDS,
  'fontSize',
  'spacing',
  'dilate',
  'marginLeft',
  'marginTop',
  'marginRight',
  'marginBottom',
  'posX',
  'posY',
  'scaleX',
  'scaleY',
  'pivX',
  'pivY',
  'turns',
  'degrees',
  'opacity',
  'mbDispersion',
  'mbAmount',
  'mbStay',
  'mbSamples',
] as const;
export type LayerField = (typeof LAYER_FIELDS)[number] | FxField;

export interface Keyframe {
  /** Seconds. */
  time: number;
  value: number;
  /** Set on keys written by the Beat Tool (and which effect wrote them). */
  src?: 'beat';
  fx?: string;
  /** Shape of the segment starting here; missing = linear (old projects). */
  mode?: KeyMode;
  curve?: Curve;
}

/**
 * Keyframes per field. A field that is present (even with an empty list) is "animated"
 * (its stopwatch is on); a field that is missing uses the plain value stored in the layer.
 */
export type Animation = Partial<Record<LayerField, Keyframe[]>>;

export function readField(layer: Layer, field: LayerField): number {
  if (isFxField(field)) return readFx(layer, field);
  const tf = layer.transform;
  const mb = layer.motionBlur;
  const shape = parseShapeField(field);
  if (shape) return shapeOf(layer, shape.index)[shape.key];
  if (isAdjustField(field)) return adjustOf(layer)[field];
  if (isBeatField(field)) return layer.beatFx?.[field] ?? 0;
  if (isStyleField(field)) return textOf(layer)[field];
  if (field === 'volume' || field === 'leftVolume' || field === 'rightVolume') return avOf(layer)[field];
  switch (field) {
    case 'fontSize':
      return textOf(layer).fontSize;
    case 'spacing':
      return textOf(layer).spacing;
    case 'dilate':
      return textOf(layer).dilate;
    case 'marginLeft':
      return textOf(layer).marginLeft;
    case 'marginTop':
      return textOf(layer).marginTop;
    case 'marginRight':
      return textOf(layer).marginRight;
    case 'marginBottom':
      return textOf(layer).marginBottom;
    case 'posX':
      return tf.position.x;
    case 'posY':
      return tf.position.y;
    case 'scaleX':
      return tf.scale.x;
    case 'scaleY':
      return tf.scale.y;
    case 'pivX':
      return tf.pivot.x;
    case 'pivY':
      return tf.pivot.y;
    case 'turns':
      return tf.turns;
    case 'degrees':
      return tf.degrees;
    case 'opacity':
      return tf.opacity;
    case 'mbDispersion':
      return mb.dispersion;
    case 'mbAmount':
      return mb.amount;
    case 'mbStay':
      return mb.stay;
    case 'mbSamples':
      return mb.samples;
    default:
      return 0;
  }
}

/** Sets the plain (non-animated) value of one field. Linked Scale is NOT applied here. */
export function writeRaw(layer: Layer, field: LayerField, value: number): Partial<Layer> {
  if (isFxField(field)) {
    const [, id, key] = field.split('.');
    return patchFx(layer, id, { [key]: value });
  }
  if (field === 'volume' || field === 'leftVolume' || field === 'rightVolume') {
    return { av: { ...layer.av, [field]: value } };
  }
  const shape = parseShapeField(field);
  if (shape) return patchShape(layer, shape.index, { [shape.key]: value });
  if (isAdjustField(field)) return { adjust: { ...layer.adjust, [field]: value } };
  if (isBeatField(field)) return { beatFx: { ...layer.beatFx, [field]: value } };
  if (isStyleField(field)) return { textProps: { ...layer.textProps, [field]: value } };
  const tf = layer.transform;
  const mb = layer.motionBlur;
  switch (field) {
    case 'fontSize':
    case 'spacing':
    case 'dilate':
    case 'marginLeft':
    case 'marginTop':
    case 'marginRight':
    case 'marginBottom':
      return { textProps: { ...layer.textProps, [field]: value } };
    case 'posX':
      return { transform: { ...tf, position: { ...tf.position, x: value } } };
    case 'posY':
      return { transform: { ...tf, position: { ...tf.position, y: value } } };
    case 'scaleX':
      return { transform: { ...tf, scale: { ...tf.scale, x: value } } };
    case 'scaleY':
      return { transform: { ...tf, scale: { ...tf.scale, y: value } } };
    case 'pivX':
      return { transform: { ...tf, pivot: { ...tf.pivot, x: value } } };
    case 'pivY':
      return { transform: { ...tf, pivot: { ...tf.pivot, y: value } } };
    case 'turns':
      return { transform: { ...tf, turns: value } };
    case 'degrees':
      return { transform: { ...tf, degrees: value } };
    case 'opacity':
      return { transform: { ...tf, opacity: value } };
    case 'mbDispersion':
      return { motionBlur: { ...mb, dispersion: value } };
    case 'mbAmount':
      return { motionBlur: { ...mb, amount: value } };
    case 'mbStay':
      return { motionBlur: { ...mb, stay: value } };
    case 'mbSamples':
      return { motionBlur: { ...mb, samples: value } };
    default:
      return {};
  }
}