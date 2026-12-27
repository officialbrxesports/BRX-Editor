import type { Layer } from './layers';

export const SHAPE_TYPES = ['ellipse', 'rect', 'round', 'triangle', 'polygon', 'star', 'heart', 'line'] as const;
export type ShapeType = (typeof SHAPE_TYPES)[number];
export const MAX_SHAPES = 8;

/** Numeric shape properties: [default, step, decimals, min, max, label]. */
export const SHAPE_NUMBERS = {
  cx: [0.5, 0.002, 2, -2, 3, 'shCenter'],
  cy: [0.5, 0.002, 2, -2, 3, 'shCenter'],
  w: [0.4, 0.002, 2, 0, 4, 'shSize'],
  h: [0.4, 0.002, 2, 0, 4, 'shSize'],
  turns: [0, 0.02, 0, -100, 100, 'shRotation'],
  deg: [0, 1, 0, -360, 360, 'shRotation'],
  arcStart: [0, 1, 0, -360, 360, 'shArc'],
  arcEnd: [360, 1, 0, -360, 720, 'shArc'],
  cutW: [0, 0.002, 2, 0, 4, 'shCutout'],
  cutH: [0, 0.002, 2, 0, 4, 'shCutout'],
  blur: [0, 0.002, 2, 0, 1, 'shBlur'],
  corner: [0.2, 0.002, 2, 0, 1, 'shCorner'],
  sides: [6, 0.05, 0, 3, 12, 'shSides'],
  points: [5, 0.05, 0, 3, 12, 'shPoints'],
  inner: [0.45, 0.002, 2, 0.05, 1, 'shInner'],
  thick: [0.02, 0.001, 3, 0.001, 1, 'shThick'],
  amount: [0.1, 0.002, 2, 0, 1, 'mbAmount'],
  freq: [4, 0.02, 2, 0, 40, 'shFreq'],
  phase: [0, 0.01, 2, -10, 10, 'shPhase'],
} as const;

export const ADJUST_NUMBERS = {
  adjBright: [0, 0.005, 2, -1, 2, 'adjBrightness'],
  adjContrast: [1, 0.005, 2, 0, 3, 'adjContrast'],
  adjSat: [1, 0.005, 2, 0, 3, 'adjSaturation'],
  adjHue: [0, 1, 0, -360, 360, 'adjHue'],
  adjBlur: [0, 0.002, 2, 0, 1, 'shBlur'],
  adjOpacity: [1, 0.005, 2, 0, 1, 'adjOpacity'],
} as const;

export type ShapeNumber = keyof typeof SHAPE_NUMBERS;
export type AdjustField = keyof typeof ADJUST_NUMBERS;
export type ShapeField = `s${0 | 1 | 2 | 3 | 4 | 5 | 6 | 7}_${ShapeNumber}`;

export type Shape = Record<ShapeNumber, number> & {
  type: ShapeType;
  visible: boolean;
  invert: boolean;
  fill: string;
  innerOn: boolean;
  innerFill: string;
  distOn: boolean;
  linkSize: boolean;
  linkCut: boolean;
};

export type Adjust = Record<AdjustField, number> & {
  /** 'all', 'below' or a layer id. */
  applyTo: string;
};

const numbers = <K extends string>(table: Record<K, readonly unknown[]>): Record<K, number> =>
  Object.fromEntries(Object.keys(table).map((k) => [k, table[k as K][0]])) as Record<K, number>;

export const SHAPE_DEFAULTS: Shape = {
  ...numbers(SHAPE_NUMBERS),
  type: 'ellipse',
  visible: true,
  invert: false,
  fill: '#ffffff',
  innerOn: false,
  innerFill: '#ff0000',
  distOn: false,
  linkSize: false,
  linkCut: false,
};

export const shapeCount = (layer: Layer): number => layer.shapes?.length ?? 0;

export const shapeOf = (layer: Layer, index: number): Shape => ({
  ...SHAPE_DEFAULTS,
  ...layer.shapes?.[index],
});

export const adjustOf = (layer: Layer): Adjust => ({
  ...numbers(ADJUST_NUMBERS),
  applyTo: 'all',
  ...layer.adjust,
});

export const SHAPE_FIELDS = Array.from({ length: MAX_SHAPES }, (_, i) =>
  Object.keys(SHAPE_NUMBERS).map((k) => `s${i}_${k}` as ShapeField),
).flat();
export const ADJUST_FIELDS = Object.keys(ADJUST_NUMBERS) as readonly AdjustField[];

export function parseShapeField(field: string): { index: number; key: ShapeNumber } | null {
  const m = /^s(\d)_(\w+)$/.exec(field);
  return m && m[2] in SHAPE_NUMBERS ? { index: Number(m[1]), key: m[2] as ShapeNumber } : null;
}

export const isAdjustField = (field: string): field is AdjustField => field in ADJUST_NUMBERS;

/** The colour pages are called "shapecolor:<index>:<fill|innerFill>". */
export function parseColorPage(page: string): { index: number; key: 'fill' | 'innerFill' } | null {
  const m = /^shapecolor:(\d):(fill|innerFill)$/.exec(page);
  return m ? { index: Number(m[1]), key: m[2] as 'fill' | 'innerFill' } : null;
}

export function patchShape(layer: Layer, index: number, patch: Partial<Shape>): Partial<Layer> {
  const link = (s: Partial<Shape>): Partial<Shape> => {
    const next = { ...s, ...patch };
    if (next.linkSize && patch.w !== undefined) next.h = patch.w;
    if (next.linkCut && patch.cutW !== undefined) next.cutH = patch.cutW;
    return next;
  };
  return { shapes: (layer.shapes ?? []).map((s, i) => (i === index ? link(s) : s)) };
}

/** Rebuilds the shape list; `order[n]` is the old index of the new shape n (keyframes follow). */
export function reorderShapes(layer: Layer, order: readonly number[]): Partial<Layer> {
  const move = <T>(record: Partial<Record<string, T>>): Record<string, T> => {
    const out: Record<string, T> = {};
    for (const [field, value] of Object.entries(record)) {
      const parsed = parseShapeField(field);
      if (!parsed) out[field] = value as T;
      else {
        order.forEach((old, n) => {
          if (old === parsed.index) out[`s${n}_${parsed.key}`] = value as T;
        });
      }
    }
    return out;
  };
  return {
    shapes: order.map((old) => ({ ...layer.shapes?.[old] })),
    animation: move(layer.animation) as Layer['animation'],
    expressions: move(layer.expressions ?? {}) as Layer['expressions'],
  };
}
