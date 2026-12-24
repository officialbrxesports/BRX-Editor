import { KEYFRAME_EPSILON } from '../engine/animation';
import type { Animation, LayerField } from '../engine/layerFields';
import { recordCommand, useEditorStore } from './editorStore';

export const same = (a: number, b: number): boolean => Math.abs(a - b) < KEYFRAME_EPSILON;

export function setAnimation(layerId: string, animation: Animation): void {
  useEditorStore.setState((s) => ({
    project: {
      ...s.project,
      layers: s.project.layers.map((l) => (l.id === layerId ? { ...l, animation } : l)),
    },
  }));
}

export function commitAnimation(layerId: string, before: Animation, after: Animation): void {
  if (before === after) return;
  recordCommand('Keyframe', () => setAnimation(layerId, after), () => setAnimation(layerId, before));
}

/** Moves the key at `from` to `to` on all fields; `value` also sets it on `valueField`. */
export function moveKey(
  animation: Animation,
  fields: readonly LayerField[],
  from: number,
  to: number,
  valueField?: LayerField,
  value?: number,
): Animation {
  const next = { ...animation };
  for (const field of fields) {
    const frames = animation[field];
    const key = frames?.find((k) => same(k.time, from));
    if (!frames || !key) continue;
    const moved = {
      ...key,
      time: to,
      value: field === valueField && value !== undefined ? value : key.value,
    };
    next[field] = [...frames.filter((k) => k !== key && !same(k.time, to)), moved].sort(
      (a, b) => a.time - b.time,
    );
  }
  return next;
}
