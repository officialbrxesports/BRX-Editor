import type { Layer, LayerKind } from './layers';

export function defaultDuration(kind: LayerKind): number {
  // TODO(next recording): defaults for kinds other than Image and Text.
  return kind === 'image' ? 5 + 7 / 30 : 10;
}

export function computeDuration(layers: readonly Layer[]): number {
  return layers.length === 0 ? 10 : Math.max(...layers.map((l) => l.start + l.duration));
}

export function activeAt(layer: Layer, time: number): boolean {
  return time >= layer.start - 1e-6 && time < layer.start + layer.duration - 1e-6;
}

export type ClipDrag = 'move' | 'left' | 'right';

const snap = (t: number, fps: number): number => Math.round(t * fps) / fps;

/** New timing after dragging a clip by `delta` seconds. */
export function dragClip(layer: Layer, mode: ClipDrag, delta: number, fps: number): Layer {
  const end = layer.start + layer.duration;
  if (mode === 'move') return { ...layer, start: Math.max(0, snap(layer.start + delta, fps)) };
  if (mode === 'right') {
    return { ...layer, duration: Math.max(1 / fps, snap(layer.duration + delta, fps)) };
  }
  const start = Math.min(end - 1 / fps, Math.max(0, snap(layer.start + delta, fps)));
  return { ...layer, start, duration: end - start };
}

/** The two parts of a layer cut at `time`, or null if `time` is not strictly inside it. */
export function splitLayer(layer: Layer, time: number, newId: string): [Layer, Layer] | null {
  const end = layer.start + layer.duration;
  if (time <= layer.start + 1e-6 || time >= end - 1e-6) return null;
  return [
    { ...layer, duration: time - layer.start },
    { ...layer, id: newId, start: time, duration: end - time },
  ];
}
