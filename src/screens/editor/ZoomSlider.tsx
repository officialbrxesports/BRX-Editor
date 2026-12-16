import type { PointerEvent as ReactPointerEvent } from 'react';
import { useEditorStore } from '../../store/editorStore';
import { MAX_ZOOM, useTimeStore } from '../../store/timeStore';
import { useDragHandlers } from './ResizeHandle';

const KNOB_FRACTION = 1.2 / 9; // knob width / slider width (1.2em of 9em)

/** Timeline zoom slider: knob at the left = whole project visible (screenshots). */
export function ZoomSlider() {
  const zoom = useTimeStore((s) => s.zoom);
  const setZoom = useTimeStore((s) => s.setZoom);
  const duration = useEditorStore((s) => s.project.duration);

  const apply = (e: ReactPointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const usable = rect.width * (1 - KNOB_FRACTION);
    if (usable <= 0) return;
    const f = Math.min(1, Math.max(0, (e.clientX - rect.left - (rect.width * KNOB_FRACTION) / 2) / usable));
    setZoom(2 ** (f * Math.log2(MAX_ZOOM)), duration);
  };

  const drag = useDragHandlers(apply, apply);
  const frac = Math.log2(zoom) / Math.log2(MAX_ZOOM);

  return (
    <div className="zoom" role="slider" aria-label="Zoom" aria-valuemin={1} aria-valuemax={MAX_ZOOM} aria-valuenow={zoom} {...drag}>
      <span className="zoom__track" />
      <span className="zoom__knob" style={{ left: `calc(${frac} * (100% - 1.2em))` }} />
    </div>
  );
}
