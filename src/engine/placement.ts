import { shapeRect } from "./shapeRender";
import type { Layer, Vec2 } from "./layers";
import { textBox } from "./textLayout";

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
  /** Box the pivot refers to, when it differs from the rect (text margins). */
  anchor?: Rect;
}

/**
 * Coordinate conventions (from screenshot 21): Position and Pivot are normalised with
 * x to the right and y UP; Rotation is counter-clockwise. "Local" space is the layer's own
 * untransformed rectangle in project pixels (y down, like the canvas).
 */

/** The untransformed area a layer covers in the project canvas, or null if it has none yet. */
export function layerRect(
  layer: Layer,
  canvasW: number,
  canvasH: number,
): Rect | null {
  if (
    (layer.kind === "image" || layer.kind === "video") &&
    layer.media !== null
  ) {
    const fit = Math.min(
      canvasW / layer.media.width,
      canvasH / layer.media.height,
    );
    const width = layer.media.width * fit;
    const height = layer.media.height * fit;
    return {
      x: (canvasW - width) / 2,
      y: (canvasH - height) / 2,
      width,
      height,
    };
  }
  // A group is the picture of its children, as large as the canvas.
  if (layer.kind === "group")
    return { x: 0, y: 0, width: canvasW, height: canvasH };
  if (layer.kind === "shape") return shapeRect(layer, canvasW, canvasH);
  if (layer.kind === "text") {
    return textBox(layer, canvasW, canvasH);
  }
  // TODO(next recording): fill size/parameters; for now a fill covers the whole canvas.
  if (layer.kind === "fill" && layer.fillId !== null) {
    return { x: 0, y: 0, width: canvasW, height: canvasH };
  }
  return null;
}

/**
 * Where the pivot point is in project pixels. Position is the place of the box's centre, and
 * the pivot lies (P - C) away from it (canvas y is down, so normalised y is flipped).
 */
export function layerPosition(
  layer: Layer,
  canvasW: number,
  canvasH: number,
): Vec2 {
  const { position } = layer.transform;
  const at = { x: position.x * canvasW, y: (1 - position.y) * canvasH };
  const rect = layerRect(layer, canvasW, canvasH);
  if (!rect) return at;
  const box = rect.anchor ?? rect;
  const pivot = pivotLocal(layer, rect);
  return {
    x: at.x + pivot.x - (box.x + box.width / 2),
    y: at.y + pivot.y - (box.y + box.height / 2),
  };
}

/** Pivot in local space. */
export function pivotLocal(layer: Layer, rect: Rect): Vec2 {
  const { pivot } = layer.transform;
  const box = rect.anchor ?? rect;
  return {
    x: box.x + pivot.x * box.width,
    y: box.y + (1 - pivot.y) * box.height,
  };
}

/** Canvas rotation angle in radians (canvas rotate() is clockwise, Rotation is counter-clockwise). */
export function layerAngle(layer: Layer): number {
  const { turns, degrees } = layer.transform;
  return -((turns * 360 + degrees) * Math.PI) / 180;
}

export function localToCanvas(
  layer: Layer,
  rect: Rect,
  canvasW: number,
  canvasH: number,
  point: Vec2,
): Vec2 {
  const pivot = pivotLocal(layer, rect);
  const pos = layerPosition(layer, canvasW, canvasH);
  const { scale } = layer.transform;
  const dx = (point.x - pivot.x) * scale.x;
  const dy = (point.y - pivot.y) * scale.y;
  const angle = layerAngle(layer);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return { x: pos.x + dx * cos - dy * sin, y: pos.y + dx * sin + dy * cos };
}

export function canvasToLocal(
  layer: Layer,
  rect: Rect,
  canvasW: number,
  canvasH: number,
  point: Vec2,
): Vec2 {
  const pivot = pivotLocal(layer, rect);
  const pos = layerPosition(layer, canvasW, canvasH);
  const { scale } = layer.transform;
  const angle = layerAngle(layer);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const dx = point.x - pos.x;
  const dy = point.y - pos.y;
  const rx = dx * cos + dy * sin;
  const ry = -dx * sin + dy * cos;
  const sx = Math.abs(scale.x) < 1e-6 ? 1e-6 : scale.x;
  const sy = Math.abs(scale.y) < 1e-6 ? 1e-6 : scale.y;
  return { x: pivot.x + rx / sx, y: pivot.y + ry / sy };
}
