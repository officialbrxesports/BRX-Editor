import { useRef } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';

type DragEvent = ReactPointerEvent<HTMLElement>;

export interface DragHandlers {
  onPointerDown: (e: DragEvent) => void;
  onPointerMove: (e: DragEvent) => void;
  onPointerUp: (e: DragEvent) => void;
  onPointerCancel: (e: DragEvent) => void;
}

/**
 * Pointer-event drag (mouse + touch). Presses that start on a button are ignored,
 * so buttons inside a draggable bar still work.
 */
export function useDragHandlers(
  onStart: (e: DragEvent) => void,
  onMove: (e: DragEvent) => void,
): DragHandlers {
  const active = useRef(false);

  const end = (e: DragEvent) => {
    if (!active.current) return;
    active.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  return {
    onPointerDown: (e) => {
      if (e.button !== 0) return;
      if (e.target instanceof Element && e.target.closest('button')) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      active.current = true;
      onStart(e);
    },
    onPointerMove: (e) => {
      if (active.current) onMove(e);
    },
    onPointerUp: end,
    onPointerCancel: end,
  };
}

interface ResizeHandleProps {
  /** Left edge as a CSS length, e.g. "36.8%". */
  left: string;
  onStart: (e: DragEvent) => void;
  onMove: (e: DragEvent) => void;
}

/** Invisible vertical drag strip placed on an edge. */
export function ResizeHandle({ left, onStart, onMove }: ResizeHandleProps) {
  const handlers = useDragHandlers(onStart, onMove);
  return <div className="resize resize--v" style={{ left }} {...handlers} />;
}
