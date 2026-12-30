import { hideToastAfter, showToastAt } from "../../store/toastStore";
import { useEditorStore } from "../../store/editorStore";
import { outerMatrix } from "../../engine/matrix";
import { editField } from "../../engine/animation";
import { textOf } from "../../engine/textProps";
import { canvasToLocal } from "../../engine/placement";
import { useInspectorUi } from "../../store/inspectorUiStore";
import { activeAt } from "../../engine/clips";
import { useTimeStore } from "../../store/timeStore";
import { useRef } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { editTransform, snapshotAll } from "../../engine/animation";
import {
  dragTransform,
  handleLocal,
  rotateTransform,
} from "../../engine/handles";
import type { HandleId, PointHandleId } from "../../engine/handles";
import type { Layer, Vec2 } from "../../engine/layers";
import {
  layerPosition,
  layerRect,
  localToCanvas,
} from "../../engine/placement";
import {
  commitLayerChange,
  getLayer,
  keyTime,
  patchLayer,
} from "../../store/layerActions";

export interface ViewRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

type HandleEvent = ReactPointerEvent<SVGElement>;

interface Gesture {
  handle: HandleId | "pivot";
  /** The layer as shown (animation evaluated) when the drag began; handles are measured on it. */
  startLayer: Layer;
  /** What undo has to restore. */
  before: Partial<Layer>;
  startPointer: Vec2;
  prevAngle: number;
  /** Total clockwise angle turned so far (radians), unwrapped. */
  accumulated: number;
}

const POINT_HANDLES: readonly PointHandleId[] = [
  "top",
  "bottom",
  "left",
  "right",
  "scale",
  "rotate",
];

const HISTORY_LABELS: Record<HandleId | "pivot", string> = {
  pivot: "Pivot",
  move: "Position",
  top: "Scale",
  bottom: "Scale",
  left: "Scale",
  right: "Scale",
  scale: "Scale",
  rotate: "Rotation",
};

interface SelectionOverlayProps {
  /** The selected layer as it looks at the playhead (animation evaluated). */
  layer: Layer;
  /** Project size in project pixels. */
  width: number;
  height: number;
  /** Where the project canvas is drawn inside the preview pane (px). */
  view: ViewRect;
}

const SIDES: Partial<
  Record<
    string,
    [
      "marginLeft" | "marginTop" | "marginRight" | "marginBottom",
      "x" | "y",
      1 | -1,
    ]
  >
> = {
  left: ["marginLeft", "x", 1],
  right: ["marginRight", "x", -1],
  top: ["marginTop", "y", 1],
  bottom: ["marginBottom", "y", -1],
};

/**
 * Dashed bounding box with handles around the selected layer (screenshots 13, 21):
 * drag inside to move, squares scale, the bottom-left mark scales evenly, the top-right
 * mark rotates around the pivot. Each drag is one undo step; animated properties get a
 * keyframe at the playhead.
 */
export function SelectionOverlay({
  layer,
  width,
  height,
  view,
}: SelectionOverlayProps) {
  const rootRef = useRef<SVGSVGElement>(null);
  const gesture = useRef<Gesture | null>(null);

  const time = useTimeStore((s) => s.time);
  const rect = layerRect(layer, width, height);
  if (
    !activeAt(layer, time) ||
    rect === null ||
    view.width <= 0 ||
    view.height <= 0
  )
    return null;

  // Groups and link parents move the handles too.
  const project = useEditorStore.getState().project;
  const outer = outerMatrix(layer, project.layers, time, width, height);
  const toScreen = (local: Vec2): Vec2 => {
    const p = outer.transformPoint(local);
    return {
      x: view.left + (p.x * view.width) / width,
      y: view.top + (p.y * view.height) / height,
    };
  };

  const toCanvas = (e: HandleEvent): Vec2 | null => {
    const root = rootRef.current;
    if (!root) return null;
    const r = root.getBoundingClientRect();
    const p = outer.inverse().transformPoint({
      x: ((e.clientX - r.left - view.left) * width) / view.width,
      y: ((e.clientY - r.top - view.top) * height) / view.height,
    });
    return { x: p.x, y: p.y };
  };

  const finish = (e: HandleEvent) => {
    const g = gesture.current;
    gesture.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (!g) return;
    if (g.handle === "pivot") hideToastAfter(600);
    const latest = getLayer(layer.id);
    if (latest) {
      commitLayerChange(
        HISTORY_LABELS[g.handle],
        layer.id,
        g.before,
        snapshotAll(latest),
      );
    }
  };

  const bind = (handle: HandleId | "pivot") => ({
    onPointerDown: (e: HandleEvent) => {
      if (e.button !== 0) return;
      const p = toCanvas(e);
      const base = getLayer(layer.id);
      if (!p || !base) return;
      e.stopPropagation();
      e.currentTarget.setPointerCapture(e.pointerId);
      const pos = layerPosition(layer, width, height);
      gesture.current = {
        handle,
        startLayer: layer,
        before: snapshotAll(base),
        startPointer: p,
        prevAngle: Math.atan2(p.y - pos.y, p.x - pos.x),
        accumulated: 0,
      };
    },
    onPointerMove: (e: HandleEvent) => {
      const g = gesture.current;
      if (!g) return;
      const p = toCanvas(e);
      const base = getLayer(layer.id);
      if (!p || !base) return;

      if (g.handle === "pivot") {
        const startRect = layerRect(g.startLayer, width, height);
        if (!startRect) return;
        const box = startRect.anchor ?? startRect;
        const { position } = g.startLayer.transform;
        const clamp = (v: number) =>
          Math.round(Math.min(3, Math.max(-2, v)) * 100) / 100;
        const pivot = {
          x: clamp(0.5 + (p.x - position.x * width) / box.width),
          y: clamp(0.5 - (p.y - (1 - position.y) * height) / box.height),
        };
        patchLayer(
          layer.id,
          editTransform(base, { ...g.startLayer.transform, pivot }, keyTime()),
        );
        showToastAt(
          `PivotX:${pivot.x.toFixed(2)}  PivotY:${pivot.y.toFixed(2)}`,
          e.clientY,
        );
        return;
      }

      const next0 = g.handle;
      if (next0 === "rotate") {
        const pos = layerPosition(g.startLayer, width, height);
        const angle = Math.atan2(p.y - pos.y, p.x - pos.x);
        let delta = angle - g.prevAngle;
        if (delta > Math.PI) delta -= 2 * Math.PI;
        if (delta < -Math.PI) delta += 2 * Math.PI;
        g.accumulated += delta;
        g.prevAngle = angle;
        const next = rotateTransform(
          g.startLayer.transform,
          (g.accumulated * 180) / Math.PI,
        );
        patchLayer(layer.id, editTransform(base, next, keyTime()));
        return;
      }

      const side = SIDES[g.handle];
      const startRect = layerRect(g.startLayer, width, height);
      if (g.startLayer.kind === "text" && side && startRect) {
        // Text boxes: an edge handle edits its margin.
        const from = canvasToLocal(
          g.startLayer,
          startRect,
          width,
          height,
          g.startPointer,
        );
        const to = canvasToLocal(g.startLayer, startRect, width, height, p);
        const [field, axis, sign] = side;
        const value =
          textOf(g.startLayer)[field] +
          (sign * (to[axis] - from[axis])) / (width / 10);
        patchLayer(
          layer.id,
          editField(base, field, Math.round(value * 10) / 10, keyTime()),
        );
        return;
      }

      const next = dragTransform(
        g.startLayer,
        rect,
        width,
        height,
        next0,
        g.startPointer,
        p,
      );
      patchLayer(layer.id, editTransform(base, next, keyTime()));
    },
    onPointerUp: finish,
    onPointerCancel: finish,
  });

  const corners = [
    { x: rect.x, y: rect.y },
    { x: rect.x + rect.width, y: rect.y },
    { x: rect.x + rect.width, y: rect.y + rect.height },
    { x: rect.x, y: rect.y + rect.height },
  ].map((p) => toScreen(localToCanvas(layer, rect, width, height, p)));
  const pivotAt = toScreen(layerPosition(layer, width, height));
  const points = corners.map((c) => `${c.x},${c.y}`).join(" ");

  return (
    <svg
      className={layer.kind === "text" ? "sel sel--text" : "sel"}
      ref={rootRef}
    >
      <polygon
        className="sel__move"
        points={points}
        {...bind("move")}
        onDoubleClick={() => {
          if (layer.kind === "text")
            useInspectorUi.getState().setTextEdit(layer.id);
        }}
      />
      <polygon className="sel__box" points={points} />
      {POINT_HANDLES.map((id) => {
        const at = toScreen(
          localToCanvas(layer, rect, width, height, handleLocal(rect, id)),
        );
        return (
          <g
            key={id}
            className={`sel__h sel__h--${id}`}
            transform={`translate(${at.x} ${at.y})`}
            {...bind(id)}
          >
            <rect
              x="-0.8em"
              y="-0.8em"
              width="1.6em"
              height="1.6em"
              fill="transparent"
            />
            {id === "scale" ? (
              <>
                <rect
                  className="sel__corner"
                  x="-0.45em"
                  y="-0.45em"
                  width="0.9em"
                  height="0.9em"
                />
                <rect
                  className="sel__sq"
                  x="-0.2em"
                  y="-0.2em"
                  width="0.4em"
                  height="0.4em"
                />
              </>
            ) : id === "rotate" ? (
              <>
                <circle className="sel__ring" r="0.45em" />
                <circle className="sel__dot" r="0.16em" />
              </>
            ) : (
              <rect
                className="sel__sq"
                x="-0.32em"
                y="-0.32em"
                width="0.64em"
                height="0.64em"
              />
            )}
          </g>
        );
      })}
      {/* The pivot marker keeps its screen size and never turns. */}
      <g
        className="sel__pivot"
        transform={`translate(${pivotAt.x} ${pivotAt.y})`}
        {...bind("pivot")}
      >
        <circle r="14" fill="transparent" />
        <path
          d="M0 -12V-8M0 8V12M-12 0H-8M8 0H12"
          className="sel__pivot-edge"
        />
        <circle r="7" className="sel__pivot-edge" />
        <path d="M0 -12V-8M0 8V12M-12 0H-8M8 0H12" />
        <circle r="7" />
      </g>
    </svg>
  );
}
