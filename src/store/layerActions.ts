import type { Curve, KeyMode } from '../engine/bezier';
import { KEYFRAME_EPSILON } from '../engine/animation';
import {
  isAnimated,
  snapshotAll,
  toggleAnimation,
  toggleKeyframeAt,
  withoutField,
} from '../engine/animation';
import { editField } from '../engine/animation';
import type { LayerField } from '../engine/layerFields';
import { defaultTransform } from '../engine/layers';
import type { BlurDirection, BorderMode, Layer } from '../engine/layers';
import { ROW_DEFS } from '../engine/propertyRows';
import type { RowDef } from '../engine/propertyRows';
import { snapToFrame } from '../engine/timeline';
import { recordCommand, useEditorStore } from './editorStore';
import { useInspectorUi } from './inspectorUiStore';
import { useTimeStore } from './timeStore';

function setLayers(update: (layers: Layer[]) => Layer[]): void {
  useEditorStore.setState((s) => ({
    project: { ...s.project, layers: update(s.project.layers) },
  }));
}

export function getLayer(id: string): Layer | null {
  return useEditorStore.getState().project.layers.find((l) => l.id === id) ?? null;
}

export function selectedLayer(): Layer | null {
  const { project, selectedId } = useEditorStore.getState();
  return project.layers.find((l) => l.id === selectedId) ?? null;
}

/** Time (seconds) at which keyframes are written: the playhead, rounded to a frame. */
export function keyTime(): number {
  return snapToFrame(useTimeStore.getState().time, useEditorStore.getState().project.fps);
}

/** Live change without history (used while a value is being dragged). */
export function patchLayer(id: string, patch: Partial<Layer>): void {
  setLayers((layers) => layers.map((l) => (l.id === id ? { ...l, ...patch } : l)));
}

/** One undoable change. `apply` is idempotent, so a drag can record what it already applied. */
export function commitLayerChange(
  label: string,
  id: string,
  before: Partial<Layer>,
  after: Partial<Layer>,
): void {
  if (JSON.stringify(before) === JSON.stringify(after)) return;
  recordCommand(
    label,
    () => patchLayer(id, after),
    () => patchLayer(id, before),
  );
}

/** Sets one number at the playhead (a keyframe if it is animated), as one undo step. */
export function commitFieldValue(layerId: string, field: LayerField, value: number, label: string): void {
  const layer = getLayer(layerId);
  if (!layer) return;
  commitLayerChange(label, layerId, snapshotAll(layer), editField(layer, field, value, keyTime()));
}

/** Stopwatch of a property row. */
export function toggleRowAnimation(layerId: string, rowKey: string): void {
  const layer = getLayer(layerId);
  const def: RowDef | undefined = ROW_DEFS[rowKey];
  if (!layer || !def || def.fields.length === 0) return;
  const time = keyTime();
  commitLayerChange('Animation', layerId, snapshotAll(layer), toggleAnimation(layer, def.fields, time));
}

/** "+" of a KeyFrames lane. */
export function toggleRowKeyframe(layerId: string, rowKey: string): void {
  const layer = getLayer(layerId);
  const def: RowDef | undefined = ROW_DEFS[rowKey];
  if (!layer || !def || !isAnimated(layer, def.fields)) return;
  commitLayerChange(
    'Keyframe',
    layerId,
    snapshotAll(layer),
    toggleKeyframeAt(layer, def.fields, keyTime()),
  );
}

/** "Reset" of the property (gear) menu: default value and no keyframes. */
export function resetRow(layerId: string, rowKey: string): void {
  const layer = getLayer(layerId);
  const def: RowDef | undefined = ROW_DEFS[rowKey];
  if (!layer || !def) return;
  let animation = layer.animation;
  for (const field of def.fields) animation = withoutField(animation, field);
  commitLayerChange(
    'Reset',
    layerId,
    { ...snapshotAll(layer), linkTo: layer.linkTo, border: layer.border },
    { ...def.reset(layer), animation },
  );
}

export function resetTransform(): void {
  const layer = selectedLayer();
  if (!layer) return;
  let animation = layer.animation;
  for (const row of ['position', 'scale', 'pivot', 'rotation', 'opacity']) {
    const def: RowDef | undefined = ROW_DEFS[row];
    if (!def) continue;
    for (const field of def.fields) animation = withoutField(animation, field);
  }
  commitLayerChange(
    'Reset',
    layer.id,
    { transform: layer.transform, animation: layer.animation },
    { transform: defaultTransform(), animation },
  );
}

export function toggleScaleLinked(): void {
  const layer = selectedLayer();
  if (!layer) return;
  const tf = layer.transform;
  commitLayerChange(
    'Link Scale',
    layer.id,
    { transform: tf },
    { transform: { ...tf, scaleLinked: !tf.scaleLinked } },
  );
}

/** Move Up = later in the list (drawn above); Move Down = earlier. */
export function moveSelectedLayer(delta: 1 | -1): void {
  const { project, selectedId } = useEditorStore.getState();
  const from = project.layers.findIndex((l) => l.id === selectedId);
  const to = from + delta;
  if (from < 0 || to < 0 || to >= project.layers.length) return;
  const swap = (): void =>
    setLayers((layers) => {
      const next = [...layers];
      const a = next[from];
      next[from] = next[to];
      next[to] = a;
      return next;
    });
  recordCommand('Move Layer', swap, swap);
}

export function copyTransform(): void {
  const layer = selectedLayer();
  if (layer) useInspectorUi.getState().setClipboard(layer.transform);
}

export function pasteTransform(): void {
  const layer = selectedLayer();
  const clip = useInspectorUi.getState().clipboard;
  if (!layer || clip === null) return;
  commitLayerChange('Paste', layer.id, { transform: layer.transform }, { transform: clip });
}

export function setBorder(mode: BorderMode): void {
  const layer = selectedLayer();
  if (!layer) return;
  commitLayerChange('Border', layer.id, { border: layer.border }, { border: mode });
}

export function setLinkTo(target: string | null): void {
  const layer = selectedLayer();
  if (!layer) return;
  commitLayerChange('Link To', layer.id, { linkTo: layer.linkTo }, { linkTo: target });
}

export function setMotionBlurEnabled(enabled: boolean): void {
  const layer = selectedLayer();
  if (!layer) return;
  commitLayerChange(
    'Motion Blur',
    layer.id,
    { motionBlur: layer.motionBlur },
    { motionBlur: { ...layer.motionBlur, enabled } },
  );
}

export function setMotionBlurDirection(direction: BlurDirection): void {
  const layer = selectedLayer();
  if (!layer) return;
  commitLayerChange(
    'Direction',
    layer.id,
    { motionBlur: layer.motionBlur },
    { motionBlur: { ...layer.motionBlur, direction } },
  );
}

/** Sets the easing of the segment starting at `time`, on every channel of the row. */
export function setSegmentCurve(
  layerId: string,
  rowKey: string,
  time: number,
  mode: KeyMode,
  curve?: Curve,
): void {
  const layer = getLayer(layerId);
  const def: RowDef | undefined = ROW_DEFS[rowKey];
  if (!layer || !def) return;
  const before = layer.animation;
  const after = { ...before };
  for (const field of def.fields) {
    after[field] = before[field]?.map((k) =>
      Math.abs(k.time - time) < KEYFRAME_EPSILON ? { ...k, mode, curve } : k,
    );
    if (after[field] === undefined) delete after[field];
  }
  const apply = (animation: typeof before): void =>
    useEditorStore.setState((s) => ({
      project: {
        ...s.project,
        layers: s.project.layers.map((l) => (l.id === layerId ? { ...l, animation } : l)),
      },
    }));
  recordCommand('Curve', () => apply(after), () => apply(before));
}
