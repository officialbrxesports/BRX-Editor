import type { Layer, Transform, Vec2 } from './layers';
import { canvasToLocal, layerPosition, localToCanvas, pivotLocal } from './placement';
import type { Rect } from './placement';

export type HandleId = 'move' | 'top' | 'bottom' | 'left' | 'right' | 'scale' | 'rotate';
export type PointHandleId = Exclude<HandleId, 'move'>;

/**
 * Where each handle sits in the layer's local space (screenshots 13, 21):
 * squares at the middle of the four edges, the "scale" mark at the bottom-left corner,
 * the "rotate" mark at the top-right corner.
 */
export function handleLocal(rect: Rect, id: PointHandleId): Vec2 {
  switch (id) {
    case 'top':
      return { x: rect.x + rect.width / 2, y: rect.y };
    case 'bottom':
      return { x: rect.x + rect.width / 2, y: rect.y + rect.height };
    case 'left':
      return { x: rect.x, y: rect.y + rect.height / 2 };
    case 'right':
      return { x: rect.x + rect.width, y: rect.y + rect.height / 2 };
    case 'scale':
      return { x: rect.x, y: rect.y + rect.height };
    case 'rotate':
      return { x: rect.x + rect.width, y: rect.y };
  }
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function rounded(tf: Transform): Transform {
  return {
    ...tf,
    position: { x: round2(tf.position.x), y: round2(tf.position.y) },
    scale: { x: round2(tf.scale.x), y: round2(tf.scale.y) },
    pivot: { x: round2(tf.pivot.x), y: round2(tf.pivot.y) },
  };
}

/**
 * New Transform while a handle (other than rotate) is dragged. `start` is the layer as it was
 * when the drag began; points are in project pixels.
 */
export function dragTransform(
  start: Layer,
  rect: Rect,
  canvasW: number,
  canvasH: number,
  handle: Exclude<HandleId, 'rotate'>,
  startPointer: Vec2,
  pointer: Vec2,
): Transform {
  const tf = start.transform;

  if (handle === 'move') {
    return rounded({
      ...tf,
      position: {
        x: tf.position.x + (pointer.x - startPointer.x) / canvasW,
        y: tf.position.y - (pointer.y - startPointer.y) / canvasH,
      },
    });
  }

  if (handle === 'scale') {
    const pos = layerPosition(start, canvasW, canvasH);
    const handleCanvas = localToCanvas(start, rect, canvasW, canvasH, handleLocal(rect, 'scale'));
    const d0 = Math.hypot(handleCanvas.x - pos.x, handleCanvas.y - pos.y);
    if (d0 < 1e-6) return tf;
    const factor = Math.hypot(pointer.x - pos.x, pointer.y - pos.y) / d0;
    return rounded({
      ...tf,
      scale: { x: tf.scale.x * factor, y: tf.scale.y * factor },
    });
  }

  // Edge handles scale one axis around the pivot (both when Scale is linked).
  const pivot = pivotLocal(start, rect);
  const target = handleLocal(rect, handle);
  const p = canvasToLocal(start, rect, canvasW, canvasH, pointer);
  const horizontal = handle === 'left' || handle === 'right';
  const denominator = horizontal ? target.x - pivot.x : target.y - pivot.y;
  if (Math.abs(denominator) < 1e-6) return tf;

  const ratio = (horizontal ? p.x - pivot.x : p.y - pivot.y) / denominator;
  const value = (horizontal ? tf.scale.x : tf.scale.y) * ratio;

  let scale = tf.scale;
  if (tf.scaleLinked) {
    scale = { x: value, y: value };
  } else if (horizontal) {
    scale = { x: value, y: tf.scale.y };
  } else {
    scale = { x: tf.scale.x, y: value };
  }
  return rounded({ ...tf, scale });
}

/** New Transform after turning the layer `clockwiseDegrees` from where the drag began. */
export function rotateTransform(start: Transform, clockwiseDegrees: number): Transform {
  const total = Math.round(start.turns * 360 + start.degrees - clockwiseDegrees);
  const turns = Math.trunc(total / 360);
  return { ...start, turns, degrees: total - turns * 360 };
}
