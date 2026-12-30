import type { Layer, LayerKind } from "./layers";

export function defaultDuration(kind: LayerKind): number {
  // TODO(next recording): defaults for kinds other than Image and Text.
  return kind === "image" ? 5 + 7 / 30 : 10;
}

export function computeDuration(layers: readonly Layer[]): number {
  // Empty groups have no length and do not count.
  const timed = layers.filter((l) => l.duration > 0);
  return timed.length === 0
    ? 10
    : Math.max(...timed.map((l) => l.start + l.duration));
}

export function activeAt(layer: Layer, time: number): boolean {
  return (
    time >= layer.start - 1e-6 && time < layer.start + layer.duration - 1e-6
  );
}

export type ClipDrag = "move" | "left" | "right";

const snap = (t: number, fps: number): number => Math.round(t * fps) / fps;

/** New timing after dragging a clip by `delta` seconds. */
export function dragClip(
  layer: Layer,
  mode: ClipDrag,
  delta: number,
  fps: number,
): Layer {
  const end = layer.start + layer.duration;
  // Video and audio cannot be extended beyond their source.
  const length = layer.media?.duration;
  const trimIn = layer.av?.trimIn ?? 0;
  if (mode !== "move" && length !== undefined) {
    const d = snap(delta, fps);
    if (mode === "right") {
      const max = (length - trimIn) * layer.stretch;
      return {
        ...layer,
        duration: Math.min(max, Math.max(1 / fps, layer.duration + d)),
      };
    }
    const lowest = Math.max(-trimIn * layer.stretch, -layer.start);
    const cut = Math.min(layer.duration - 1 / fps, Math.max(lowest, d));
    return {
      ...layer,
      start: layer.start + cut,
      duration: layer.duration - cut,
      av: { ...layer.av, trimIn: trimIn + cut / layer.stretch },
    };
  }
  if (mode === "move")
    return { ...layer, start: Math.max(0, snap(layer.start + delta, fps)) };
  if (mode === "right") {
    return {
      ...layer,
      duration: Math.max(1 / fps, snap(layer.duration + delta, fps)),
    };
  }
  const start = Math.min(
    end - 1 / fps,
    Math.max(0, snap(layer.start + delta, fps)),
  );
  return { ...layer, start, duration: end - start };
}

/** The two parts of a layer cut at `time`, or null if `time` is not strictly inside it. */
export function splitLayer(
  layer: Layer,
  time: number,
  newId: string,
): [Layer, Layer] | null {
  const end = layer.start + layer.duration;
  if (time <= layer.start + 1e-6 || time >= end - 1e-6) return null;
  return [
    { ...layer, duration: time - layer.start },
    {
      ...layer,
      id: newId,
      start: time,
      duration: end - time,
      av: layer.media?.duration
        ? {
            ...layer.av,
            trimIn:
              (layer.av?.trimIn ?? 0) + (time - layer.start) / layer.stretch,
          }
        : layer.av,
    },
  ];
}
