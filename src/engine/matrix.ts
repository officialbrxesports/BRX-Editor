import { evaluateLayer } from './animation';
import type { Layer } from './layers';
import { layerAngle, layerPosition, layerRect, pivotLocal } from './placement';

/** The layer's own transform: its local space -> canvas. */
function own(layer: Layer, time: number, width: number, height: number): DOMMatrix {
  const now = evaluateLayer(layer, time);
  const rect = layerRect(now, width, height);
  if (!rect) return new DOMMatrix();
  const pos = layerPosition(now, width, height);
  const pivot = pivotLocal(now, rect);
  return new DOMMatrix()
    .translate(pos.x, pos.y)
    .rotate((layerAngle(now) * 180) / Math.PI)
    .scale(now.transform.scale.x, now.transform.scale.y)
    .translate(-pivot.x, -pivot.y);
}

/** What the Link To parents add in front of the layer's own transform. */
export function linkMatrix(
  layer: Layer,
  all: readonly Layer[],
  time: number,
  width: number,
  height: number,
): DOMMatrix {
  let matrix = new DOMMatrix();
  const seen = new Set([layer.id]);
  let next = layer.linkTo;
  while (next !== null && !seen.has(next)) {
    seen.add(next);
    const parent = all.find((l) => l.id === next);
    if (!parent) break;
    matrix = own(parent, time, width, height).multiply(matrix);
    next = parent.linkTo;
  }
  return matrix;
}

/** Everything outside the layer's own transform: its groups and its link parents. */
export function outerMatrix(
  layer: Layer,
  all: readonly Layer[],
  time: number,
  width: number,
  height: number,
  depth = 0,
): DOMMatrix {
  const link = linkMatrix(layer, all, time, width, height);
  const group = all.find((l) => l.id === layer.parentId);
  if (!group || depth > 8) return link;
  return outerMatrix(group, all, time, width, height, depth + 1)
    .multiply(own(group, time, width, height))
    .multiply(link);
}
