import { useEffect, useRef } from 'react';
import type { MouseEvent, PointerEvent } from 'react';

interface LongPressHandlers {
  onPointerDown: (e: PointerEvent) => void;
  onPointerUp: () => void;
  onPointerLeave: () => void;
  onPointerCancel: () => void;
  onContextMenu: (e: MouseEvent) => void;
}

export interface LongPress {
  handlers: LongPressHandlers;
  /** True once after a long press fired, so the following click can be ignored. */
  consumed: () => boolean;
}

export function useLongPress(onLong: () => void, enabled: boolean, ms = 500): LongPress {
  const timer = useRef<number | null>(null);
  const fired = useRef(false);

  const clear = () => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
  };

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  return {
    handlers: {
      onPointerDown: (e) => {
        fired.current = false;
        clear();
        if (!enabled || e.button !== 0) return;
        timer.current = window.setTimeout(() => {
          timer.current = null;
          fired.current = true;
          onLong();
        }, ms);
      },
      onPointerUp: clear,
      onPointerLeave: clear,
      onPointerCancel: clear,
      onContextMenu: (e) => {
        e.preventDefault();
        if (enabled) onLong();
      },
    },
    consumed: () => {
      const was = fired.current;
      fired.current = false;
      return was;
    },
  };
}
