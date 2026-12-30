import { outerMatrix } from "./matrix";
import type { Layer } from "./layers";
import { layerPosition } from "./placement";
import { MAX_DEPTH, depthOf, withDescendants } from "./tree";

interface Size {
  width: number;
  height: number;
}

/** What the groups around a layer at `level` do to it. */
function groupMatrix(
  layers: readonly Layer[],
  level: string | null,
  time: number,
  size: Size,
) {
  const probe = { parentId: level, linkTo: null, id: "" } as Layer;
  return outerMatrix(probe, layers, time, size.width, size.height);
}

/** Moves a layer to another level and keeps it where it is seen (best effort, no shear). */
export function moveToLevel(
  layers: Layer[],
  id: string,
  level: string | null,
  time: number,
  size: Size,
): Layer[] {
  const layer = layers.find((l) => l.id === id);
  if (!layer || (layer.parentId ?? null) === level) return layers;
  if (
    level !== null &&
    (withDescendants(layers, [id]).has(level) ||
      depthOf(layers, level) >= MAX_DEPTH)
  ) {
    return layers;
  }
  const change = groupMatrix(layers, level, time, size)
    .inverse()
    .multiply(groupMatrix(layers, layer.parentId ?? null, time, size));
  const scale = Math.hypot(change.a, change.b) || 1;
  // Rotation is counter-clockwise, canvas angles are clockwise.
  const turn = (-Math.atan2(change.b, change.a) * 180) / Math.PI;
  const tf = layer.transform;
  const at = layerPosition(layer, size.width, size.height);
  const offset = {
    x: at.x - tf.position.x * size.width,
    y: at.y - (1 - tf.position.y) * size.height,
  };
  const to = change.transformPoint(at);
  const position = {
    x: (to.x - offset.x) / size.width,
    y: 1 - (to.y - offset.y) / size.height,
  };
  const animation = { ...layer.animation };
  const adjust = (
    field: keyof typeof animation,
    value: (v: number) => number,
  ) => {
    const frames = animation[field];
    if (frames)
      animation[field] = frames.map((k) => ({ ...k, value: value(k.value) }));
  };
  adjust("posX", (v) => v + position.x - tf.position.x);
  adjust("posY", (v) => v + position.y - tf.position.y);
  adjust("scaleX", (v) => v * scale);
  adjust("scaleY", (v) => v * scale);
  adjust("degrees", (v) => v + turn);
  const moved: Layer = {
    ...layer,
    parentId: level,
    animation,
    transform: {
      ...tf,
      position,
      scale: { x: tf.scale.x * scale, y: tf.scale.y * scale },
      degrees: tf.degrees + turn,
    },
  };
  return layers.map((l) => (l.id === id ? moved : l));
}
