/** Numeric style properties: [default, step, decimals, min, max, label]. All can be keyframed. */
export const STYLE_NUMBERS = {
  olWidth: [0.1, 0.002, 2, 0, 2, 'fxWidth'],
  olSoft: [0, 0.002, 2, 0, 2, 'fxSoft'],
  glOffset: [0.1, 0.002, 2, -1, 2, 'fxOffset'],
  glInner: [0.05, 0.002, 2, 0, 2, 'fxInner'],
  glOuter: [0.5, 0.004, 2, 0, 4, 'fxOuter'],
  glPower: [0.75, 0.004, 2, 0.05, 8, 'fxPower'],
  shX: [0.5, 0.01, 2, -5, 5, 'fxOffsetX'],
  shY: [-0.5, 0.01, 2, -5, 5, 'fxOffsetY'],
  shDilate: [0, 0.005, 2, -2, 2, 'propDilate'],
  shSoft: [0, 0.005, 2, 0, 2, 'fxSoft'],
  bvAmount: [0.5, 0.005, 2, 0, 3, 'mbAmount'],
  bvOffset: [-0.05, 0.002, 2, -1, 1, 'fxOffset'],
  bvWidth: [0.3, 0.002, 2, 0, 2, 'fxWidth'],
  bvRound: [0, 0.005, 2, 0, 1, 'fxRound'],
  bvAzim: [0, 1, 0, -360, 360, 'fxLight'],
  bvElev: [180, 1, 0, -360, 360, 'fxLight'],
  bvSpecPow: [2, 0.02, 2, 0.1, 64, 'fxSpecPow'],
  bvReflect: [5, 0.05, 1, 0, 30, 'fxReflect'],
  bvDiffuse: [0.5, 0.005, 2, 0, 3, 'fxDiffuse'],
  bvAmbient: [0.5, 0.005, 2, 0, 3, 'fxAmbient'],
} as const;

export type StyleField = keyof typeof STYLE_NUMBERS;
export const STYLE_FIELDS = Object.keys(STYLE_NUMBERS) as readonly StyleField[];

export const isStyleField = (field: string): field is StyleField => field in STYLE_NUMBERS;

export type EffectKey = 'olOn' | 'glOn' | 'shOn' | 'bvOn';

export type StyleProps = Record<StyleField, number> &
  Record<EffectKey, boolean> & {
    fontStyle: 'normal' | 'bold' | 'italic' | 'underline' | 'strike';
    olColor: string;
    glColor: string;
    shColor: string;
    bvType: 'outer' | 'inner';
    bvSpecColor: string;
  };

export const STYLE_DEFAULTS: StyleProps = {
  ...(Object.fromEntries(STYLE_FIELDS.map((f) => [f, STYLE_NUMBERS[f][0]])) as Record<StyleField, number>),
  olOn: false,
  glOn: false,
  shOn: false,
  bvOn: false,
  fontStyle: 'normal',
  olColor: '#808080',
  glColor: '#ffff00',
  shColor: '#00000080',
  bvType: 'outer',
  bvSpecColor: '#ffffff',
};
