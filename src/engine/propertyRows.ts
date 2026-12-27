import {
  ADJUST_FIELDS,
  ADJUST_NUMBERS,
  MAX_SHAPES,
  SHAPE_NUMBERS,
  patchShape,
} from './shapes';
import type { ShapeField, ShapeNumber } from './shapes';
import { STYLE_FIELDS, STYLE_NUMBERS } from './textStyle';
import type { LayerField } from './layerFields';
import { defaultMotionBlur, defaultTransform } from './layers';
import type { Layer } from './layers';

export interface RowDef {
  /** Numbers of this row that can be animated (empty = the row cannot be keyframed yet). */
  fields: readonly LayerField[];
  /** What "Reset" in the property menu puts back. */
  reset: (layer: Layer) => Partial<Layer>;
}

// TODO(next recording): keyframes for Link To, Border, Enable and Direction are not defined.
const SHAPE_ROWS: readonly [string, readonly ShapeNumber[]][] = [
  ['center', ['cx', 'cy']],
  ['size', ['w', 'h']],
  ['rot', ['turns', 'deg']],
  ['arc', ['arcStart', 'arcEnd']],
  ['cut', ['cutW', 'cutH']],
  ['blur', ['blur']],
  ['corner', ['corner']],
  ['sides', ['sides']],
  ['points', ['points']],
  ['inner', ['inner']],
  ['thick', ['thick']],
  ['amount', ['amount']],
  ['freq', ['freq']],
  ['phase', ['phase']],
];

export const ROW_DEFS: Record<string, RowDef> = {
  position: {
    fields: ['posX', 'posY'],
    reset: (l) => ({ transform: { ...l.transform, position: defaultTransform().position } }),
  },
  scale: {
    fields: ['scaleX', 'scaleY'],
    reset: (l) => ({ transform: { ...l.transform, scale: defaultTransform().scale } }),
  },
  pivot: {
    fields: ['pivX', 'pivY'],
    reset: (l) => ({ transform: { ...l.transform, pivot: defaultTransform().pivot } }),
  },
  rotation: {
    fields: ['turns', 'degrees'],
    reset: (l) => ({ transform: { ...l.transform, turns: 0, degrees: 0 } }),
  },
  opacity: {
    fields: ['opacity'],
    reset: (l) => ({ transform: { ...l.transform, opacity: defaultTransform().opacity } }),
  },
  fontSize: {
    fields: ['fontSize'],
    reset: (l) => ({ textProps: { ...l.textProps, fontSize: 0.5 } }),
  },
  spacing: {
    fields: ['spacing'],
    reset: (l) => ({ textProps: { ...l.textProps, spacing: 0 } }),
  },
  dilate: { fields: ['dilate'], reset: (l) => ({ textProps: { ...l.textProps, dilate: 0 } }) },
  marginLeft: { fields: ['marginLeft'], reset: (l) => ({ textProps: { ...l.textProps, marginLeft: 0 } }) },
  marginTop: { fields: ['marginTop'], reset: (l) => ({ textProps: { ...l.textProps, marginTop: 0 } }) },
  marginRight: { fields: ['marginRight'], reset: (l) => ({ textProps: { ...l.textProps, marginRight: 0 } }) },
  marginBottom: { fields: ['marginBottom'], reset: (l) => ({ textProps: { ...l.textProps, marginBottom: 0 } }) },
  ...Object.fromEntries(
    STYLE_FIELDS.map((f): [string, RowDef] => [
      f,
      { fields: [f], reset: (l) => ({ textProps: { ...l.textProps, [f]: STYLE_NUMBERS[f][0] } }) },
    ]),
  ),
  bvLight: {
    fields: ['bvAzim', 'bvElev'],
    reset: (l) => ({ textProps: { ...l.textProps, bvAzim: 0, bvElev: 180 } }),
  },
  volume: { fields: ['volume'], reset: (l) => ({ av: { ...l.av, volume: 100 } }) },
  leftVolume: { fields: ['leftVolume'], reset: (l) => ({ av: { ...l.av, leftVolume: 100 } }) },
  rightVolume: { fields: ['rightVolume'], reset: (l) => ({ av: { ...l.av, rightVolume: 100 } }) },
  beatFlash: { fields: ['beatFlash'], reset: (l) => ({ beatFx: { ...l.beatFx, beatFlash: 0 } }) },
  beatGlow: { fields: ['beatGlow'], reset: (l) => ({ beatFx: { ...l.beatFx, beatGlow: 0 } }) },
  beatGhost: { fields: ['beatGhost'], reset: (l) => ({ beatFx: { ...l.beatFx, beatGhost: 0 } }) },
  beatRgb: { fields: ['beatRgb'], reset: (l) => ({ beatFx: { ...l.beatFx, beatRgb: 0 } }) },
  beatGlitch: { fields: ['beatGlitch'], reset: (l) => ({ beatFx: { ...l.beatFx, beatGlitch: 0 } }) },
  ...Object.fromEntries(
    Array.from({ length: MAX_SHAPES }, (_, i) =>
      SHAPE_ROWS.map(([row, keys]): [string, RowDef] => [
        `s${i}_${row}`,
        {
          fields: keys.map((k) => `s${i}_${k}` as ShapeField),
          reset: (l) =>
            patchShape(l, i, Object.fromEntries(keys.map((k) => [k, SHAPE_NUMBERS[k][0]]))),
        },
      ]),
    ).flat(),
  ),
  ...Object.fromEntries(
    ADJUST_FIELDS.map((f): [string, RowDef] => [
      f,
      { fields: [f], reset: (l) => ({ adjust: { ...l.adjust, [f]: ADJUST_NUMBERS[f][0] } }) },
    ]),
  ),
  textStatic: { fields: [], reset: () => ({}) },
  linkTo: { fields: [], reset: () => ({ linkTo: null }) },
  border: { fields: [], reset: () => ({ border: 'clamp' }) },
  mbEnable: {
    fields: [],
    reset: (l) => ({ motionBlur: { ...l.motionBlur, enabled: defaultMotionBlur().enabled } }),
  },
  mbDispersion: {
    fields: ['mbDispersion'],
    reset: (l) => ({ motionBlur: { ...l.motionBlur, dispersion: defaultMotionBlur().dispersion } }),
  },
  mbAmount: {
    fields: ['mbAmount'],
    reset: (l) => ({ motionBlur: { ...l.motionBlur, amount: defaultMotionBlur().amount } }),
  },
  mbStay: {
    fields: ['mbStay'],
    reset: (l) => ({ motionBlur: { ...l.motionBlur, stay: defaultMotionBlur().stay } }),
  },
  mbSamples: {
    fields: ['mbSamples'],
    reset: (l) => ({ motionBlur: { ...l.motionBlur, samples: defaultMotionBlur().samples } }),
  },
  mbDirection: {
    fields: [],
    reset: (l) => ({ motionBlur: { ...l.motionBlur, direction: defaultMotionBlur().direction } }),
  },
};
