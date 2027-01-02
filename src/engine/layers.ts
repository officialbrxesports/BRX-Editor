import type { Effect } from './fx';
import type { Adjust, Shape } from './shapes';
import type { Beat } from './beats';
import type { BeatField } from './beatFields';
import type { AvProps } from './avProps';
import type { TextProps } from './textProps';
import type { LayerField } from './layerFields';
import { defaultDuration } from './clips';
import { createId } from './ids';
import type { Animation } from './layerFields';
import type { MediaInfo } from './media';

export const LAYER_KINDS = ['group', 'text', 'text3d', 'adjustment', 'fill', 'image', 'video', 'audio', 'shape'] as const;
export type LayerKind = (typeof LAYER_KINDS)[number];

export const FILL_IDS = [
  'solid',
  'gradient',
  'fourColor',
  'radialRays',
  'glowingRays',
  'grid',
  'checker',
  'cardWipe',
  'stripes',
  'dots',
  'speedLine',
  'heartSpread',
] as const;
export type FillId = (typeof FILL_IDS)[number];

export interface Vec2 {
  x: number;
  y: number;
}

export interface Transform {
  /** Normalised canvas position, (0.5, 0.5) = centre. */
  position: Vec2;
  scale: Vec2;
  scaleLinked: boolean;
  /** Normalised position inside the layer, (0.5, 0.5) = centre. */
  pivot: Vec2;
  /** The Rotation row shows "turns x degrees"; total rotation = turns * 360 + degrees. */
  turns: number;
  degrees: number;
  opacity: number;
}

export const BORDER_MODES = ['clamp', 'extend', 'mirror'] as const;
export type BorderMode = (typeof BORDER_MODES)[number];

export const BLUR_DIRECTIONS = ['backward', 'forward'] as const;
export type BlurDirection = (typeof BLUR_DIRECTIONS)[number];

export interface MotionBlur {
  enabled: boolean;
  dispersion: number;
  amount: number;
  stay: number;
  samples: number;
  direction: BlurDirection;
}

export interface Layer {
  id: string;
  /** Seconds on the project timeline. */
  start: number;
  duration: number;
  /** 1 = 100% (used by Video later). */
  stretch: number;
  effects?: Effect[];
  shapes?: Partial<Shape>[];
  adjust?: Partial<Adjust>;
  /** Id of the Group layer this one lives in. */
  parentId?: string | null;
  /** The person gave the layer its own name. */
  renamed?: boolean;
  /** Detected beats, in source seconds. */
  beats?: Beat[];
  beatFx?: Partial<Record<BeatField, number>>;
  av?: Partial<AvProps>;
  textProps?: Partial<TextProps>;
  /** Expression lines per field. */
  expressions?: Partial<Record<LayerField, string[]>>;
  kind: LayerKind;
  name: string;
  visible: boolean;
  /** Only set for kind === 'fill'. */
  fillId: FillId | null;
  /** Only set for kind === 'image'. */
  media: MediaInfo | null;
  transform: Transform;
  /** Id of the layer this one is linked to, or null. */
  linkTo: string | null;
  border: BorderMode;
  motionBlur: MotionBlur;
  /** Keyframes of animated properties. */
  animation: Animation;
}

export function defaultTransform(): Transform {
  return {
    position: { x: 0.5, y: 0.5 },
    scale: { x: 1, y: 1 },
    scaleLinked: true,
    pivot: { x: 0.5, y: 0.5 },
    turns: 0,
    degrees: 0,
    opacity: 1,
  };
}

// Assumption: Motion Blur starts Off; the other values are the ones shown in screenshot 22.
export function defaultMotionBlur(): MotionBlur {
  return {
    enabled: false,
    dispersion: 0,
    amount: 3,
    stay: 0,
    samples: 128,
    direction: 'backward',
  };
}

export function createLayerId(): string {
  return `layer-${createId()}`;
}

interface LayerSpec {
  kind: LayerKind;
  name: string;
  fillId: FillId | null;
  media: MediaInfo | null;
}

export function createLayer(spec: LayerSpec): Layer {
  return {
    id: createLayerId(),
    start: 0,
    duration: defaultDuration(spec.kind),
    stretch: 1,
    kind: spec.kind,
    name: spec.name,
    visible: true,
    fillId: spec.fillId,
    media: spec.media,
    transform: defaultTransform(),
    linkTo: null,
    border: 'clamp',
    motionBlur: defaultMotionBlur(),
    animation: {},
  };
}

// Ruler colour while a layer is selected (measured from the recordings).
// TODO(next recording): colours of the other layer kinds.
export const LAYER_RULER_COLOR: Partial<Record<LayerKind, string>> = {
  text3d: '#4b5a16',
  image: '#125c30',
};