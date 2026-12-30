import { useEffect, useRef, useState } from "react";
import type { MouseEvent, PointerEvent, RefObject } from "react";
import type { ViewRect } from "./SelectionOverlay";

const FIT = { zoom: 1, x: 0, y: 0 };
const clamp = (z: number): number => Math.min(8, Math.max(0.25, z));

/**
 * Editor-only zoom and pan. The result is applied to the view rect that the canvas and the
 * selection overlay share, so handles stay exact; rendering and export are not touched.
 */
export function usePreviewZoom(container: RefObject<HTMLDivElement | null>) {
  const [active, setActive] = useState(false);
  const [state, setState] = useState(FIT);
  // Where the running gesture is, for the "Zooming" label.
  const [gesture, setGesture] = useState<{ x: number; y: number } | null>(null);
  const timer = useRef(0);
  const zooming = (clientX: number, clientY: number) => {
    const r = container.current?.getBoundingClientRect();
    if (!r) return;
    setGesture({ x: clientX - r.left, y: clientY - r.top });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setGesture(null), 2000);
  };
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const space = useRef(false);

  useEffect(() => {
    const element = container.current;
    if (!active || !element) return;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      zooming(e.clientX, e.clientY);
      setState((s) => ({
        ...s,
        zoom: clamp(s.zoom * (e.deltaY > 0 ? 1 / 1.15 : 1.15)),
      }));
    };
    const key = (e: KeyboardEvent) => {
      if (e.code === "Space") space.current = e.type === "keydown";
    };
    element.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("keydown", key);
    window.addEventListener("keyup", key);
    return () => {
      element.removeEventListener("wheel", wheel);
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", key);
    };
  }, [active, container]);

  const middle = () => {
    const [a, b] = [...pointers.current.values()];
    return {
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2,
      distance: Math.max(10, Math.hypot(a.x - b.x, a.y - b.y)),
    };
  };

  const handlers = active
    ? {
        onPointerDownCapture: (e: PointerEvent) => {
          pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (pointers.current.size > 1 || e.button === 1 || space.current) {
            e.stopPropagation();
            e.preventDefault();
          }
        },
        onPointerMoveCapture: (e: PointerEvent) => {
          const last = pointers.current.get(e.pointerId);
          if (!last) return;
          const now = { x: e.clientX, y: e.clientY };
          if (pointers.current.size > 1) {
            const before = middle();
            pointers.current.set(e.pointerId, now);
            const after = middle();
            zooming(after.x, after.y);
            setState((s) => ({
              zoom: clamp((s.zoom * after.distance) / before.distance),
              x: s.x + after.x - before.x,
              y: s.y + after.y - before.y,
            }));
            e.stopPropagation();
            return;
          }
          pointers.current.set(e.pointerId, now);
          if ((e.buttons & 4) !== 0 || (space.current && e.buttons !== 0)) {
            setState((s) => ({
              ...s,
              x: s.x + now.x - last.x,
              y: s.y + now.y - last.y,
            }));
            e.stopPropagation();
          }
        },
        onPointerUpCapture: (e: PointerEvent) =>
          void pointers.current.delete(e.pointerId),
        onPointerCancelCapture: (e: PointerEvent) =>
          void pointers.current.delete(e.pointerId),
        onDoubleClickCapture: (e: MouseEvent) => {
          e.stopPropagation();
          setState(FIT);
        },
      }
    : {};

  const apply = (view: ViewRect): ViewRect => ({
    width: view.width * state.zoom,
    height: view.height * state.zoom,
    left: view.left + (view.width * (1 - state.zoom)) / 2 + state.x,
    top: view.top + (view.height * (1 - state.zoom)) / 2 + state.y,
  });
  const label =
    state === FIT || (state.zoom === 1 && !state.x && !state.y)
      ? "Fit"
      : `${Math.round(state.zoom * 100)}%`;

  const reset = () => {
    setState(FIT);
    setGesture(null);
  };
  const toggle = () => {
    reset();
    setActive((a) => !a);
  };
  return { active, toggle, reset, gesture, handlers, apply, label };
}
