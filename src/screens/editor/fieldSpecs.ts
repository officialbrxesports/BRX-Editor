import {
  ADJUST_FIELDS,
  ADJUST_NUMBERS,
  SHAPE_FIELDS,
  SHAPE_NUMBERS,
} from "../../engine/shapes";
import type { AdjustField, ShapeField, ShapeNumber } from "../../engine/shapes";
import { STYLE_FIELDS, STYLE_NUMBERS } from "../../engine/textStyle";
import type { StyleField } from "../../engine/textStyle";
import { t } from "../../i18n";
import type { TKey } from "../../i18n";
import { readField } from "../../engine/layerFields";
import type { LayerField } from "../../engine/layerFields";
import type { Layer } from "../../engine/layers";

export interface FieldSpec {
  labelKey: TKey;
  axis: "" | "X" | "Y";
  /** Undo-history label. */
  history: string;
  /** Value change per horizontal pixel dragged. */
  step: number;
  decimals: number;
  min: number;
  max: number;
}

// TODO(next recording): drag sensitivities and ranges are not measurable from screenshots.
export const FIELD_SPECS: Record<LayerField, FieldSpec> = {
  fontSize: {
    labelKey: "propFontSize",
    axis: "",
    history: "Font Size",
    step: 0.004,
    decimals: 2,
    min: 0.01,
    max: 5,
  },
  spacing: {
    labelKey: "propSpacing",
    axis: "",
    history: "Spacing",
    step: 0.1,
    decimals: 0,
    min: -20,
    max: 100,
  },
  dilate: {
    labelKey: "propDilate",
    axis: "",
    history: "Dilate",
    step: 0.005,
    decimals: 2,
    min: -2,
    max: 2,
  },
  marginLeft: {
    labelKey: "optLeft",
    axis: "",
    history: "Left",
    step: 0.02,
    decimals: 1,
    min: -50,
    max: 50,
  },
  marginTop: {
    labelKey: "optTop",
    axis: "",
    history: "Top",
    step: 0.02,
    decimals: 1,
    min: -50,
    max: 50,
  },
  marginRight: {
    labelKey: "optRight",
    axis: "",
    history: "Right",
    step: 0.02,
    decimals: 1,
    min: -50,
    max: 50,
  },
  marginBottom: {
    labelKey: "optBottom",
    axis: "",
    history: "Bottom",
    step: 0.02,
    decimals: 1,
    min: -50,
    max: 50,
  },
  ...(Object.fromEntries(
    STYLE_FIELDS.map((f) => {
      const [, step, decimals, min, max, labelKey] = STYLE_NUMBERS[f];
      return [
        f,
        { labelKey, axis: "", history: "Style", step, decimals, min, max },
      ];
    }),
  ) as Record<StyleField, FieldSpec>),
  volume: {
    labelKey: "propVolume",
    axis: "",
    history: "Volume",
    step: 0.5,
    decimals: 0,
    min: 0,
    max: 200,
  },
  leftVolume: {
    labelKey: "propVolume",
    axis: "",
    history: "Volume",
    step: 0.5,
    decimals: 0,
    min: 0,
    max: 200,
  },
  rightVolume: {
    labelKey: "propVolume",
    axis: "",
    history: "Volume",
    step: 0.5,
    decimals: 0,
    min: 0,
    max: 200,
  },
  beatFlash: {
    labelKey: "beatFlash",
    axis: "",
    history: "Beat Effect",
    step: 0.005,
    decimals: 2,
    min: 0,
    max: 1,
  },
  beatGlow: {
    labelKey: "fxGlow",
    axis: "",
    history: "Beat Effect",
    step: 0.005,
    decimals: 2,
    min: 0,
    max: 1,
  },
  beatGhost: {
    labelKey: "beatGhost",
    axis: "",
    history: "Beat Effect",
    step: 0.005,
    decimals: 2,
    min: 0,
    max: 1,
  },
  beatRgb: {
    labelKey: "beatRgb",
    axis: "",
    history: "Beat Effect",
    step: 0.005,
    decimals: 2,
    min: 0,
    max: 1,
  },
  beatGlitch: {
    labelKey: "beatGlitch",
    axis: "",
    history: "Beat Effect",
    step: 0.005,
    decimals: 2,
    min: 0,
    max: 1,
  },
  ...(Object.fromEntries(
    [
      ...SHAPE_FIELDS.map(
        (f) => [f, SHAPE_NUMBERS[f.slice(3) as ShapeNumber]] as const,
      ),
      ...ADJUST_FIELDS.map((f) => [f, ADJUST_NUMBERS[f]] as const),
    ].map(([f, [, step, decimals, min, max, labelKey]]) => [
      f,
      { labelKey, axis: "", history: "Shape", step, decimals, min, max },
    ]),
  ) as Record<ShapeField | AdjustField, FieldSpec>),
  posX: {
    labelKey: "propPosition",
    axis: "X",
    history: "Position",
    step: 0.004,
    decimals: 2,
    min: -100,
    max: 100,
  },
  posY: {
    labelKey: "propPosition",
    axis: "Y",
    history: "Position",
    step: 0.004,
    decimals: 2,
    min: -100,
    max: 100,
  },
  scaleX: {
    labelKey: "propScale",
    axis: "X",
    history: "Scale",
    step: 0.004,
    decimals: 2,
    min: -100,
    max: 100,
  },
  scaleY: {
    labelKey: "propScale",
    axis: "Y",
    history: "Scale",
    step: 0.004,
    decimals: 2,
    min: -100,
    max: 100,
  },
  pivX: {
    labelKey: "propPivot",
    axis: "X",
    history: "Pivot",
    step: 0.004,
    decimals: 2,
    min: -2,
    max: 3,
  },
  pivY: {
    labelKey: "propPivot",
    axis: "Y",
    history: "Pivot",
    step: 0.004,
    decimals: 2,
    min: -2,
    max: 3,
  },
  turns: {
    labelKey: "propRotation",
    axis: "",
    history: "Rotation",
    step: 0.03,
    decimals: 0,
    min: -100,
    max: 100,
  },
  degrees: {
    labelKey: "propRotation",
    axis: "",
    history: "Rotation",
    step: 0.5,
    decimals: 0,
    min: -3600,
    max: 3600,
  },
  opacity: {
    labelKey: "propOpacity",
    axis: "",
    history: "Opacity",
    step: 0.004,
    decimals: 2,
    min: 0,
    max: 1,
  },
  mbDispersion: {
    labelKey: "mbDispersion",
    axis: "",
    history: "Dispersion",
    step: 0.004,
    decimals: 2,
    min: 0,
    max: 100,
  },
  mbAmount: {
    labelKey: "mbAmount",
    axis: "",
    history: "Amount",
    step: 0.02,
    decimals: 2,
    min: 0,
    max: 100,
  },
  mbStay: {
    labelKey: "mbStay",
    axis: "",
    history: "Stay",
    step: 0.004,
    decimals: 2,
    min: 0,
    max: 100,
  },
  mbSamples: {
    labelKey: "mbSamples",
    axis: "",
    history: "Samples",
    step: 1,
    decimals: 0,
    min: 1,
    max: 1024,
  },
};

export function clampField(field: LayerField, value: number): number {
  const spec = FIELD_SPECS[field];
  const limited = Math.min(spec.max, Math.max(spec.min, value));
  return spec.decimals === 0
    ? Math.round(limited)
    : Math.round(limited * 100) / 100;
}

export function formatNumber(value: number, decimals: number): string {
  const factor = 10 ** decimals;
  const rounded = Math.round(value * factor) / factor;
  return (rounded === 0 ? 0 : rounded).toFixed(decimals);
}

export function formatField(layer: Layer, field: LayerField): string {
  return formatNumber(readField(layer, field), FIELD_SPECS[field].decimals);
}

/** Text of the drag toast, e.g. "ScaleX:0.82", "PivotY:0.81" or "Rotation:-28". */
export function toastText(layer: Layer, field: LayerField): string {
  const spec = FIELD_SPECS[field];
  if (field === "turns" || field === "degrees") {
    const total = layer.transform.turns * 360 + layer.transform.degrees;
    return `${t(spec.labelKey)}:${formatNumber(total, 0)}`;
  }
  return `${t(spec.labelKey)}${spec.axis}:${formatField(layer, field)}`;
}
