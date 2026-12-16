import { useRef } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { editField, evaluateLayer, snapshotAll } from '../../engine/animation';
import { readField } from '../../engine/layerFields';
import type { LayerField } from '../../engine/layerFields';
import type { Layer } from '../../engine/layers';
import { useEditorStore } from '../../store/editorStore';
import { useInspectorUi } from '../../store/inspectorUiStore';
import { commitLayerChange, getLayer, keyTime, patchLayer } from '../../store/layerActions';
import { useTimeStore } from '../../store/timeStore';
import { hideToastAfter, showToastAt } from '../../store/toastStore';
import { FIELD_SPECS, clampField, formatField, toastText } from './fieldSpecs';

interface DragState {
  startX: number;
  startValue: number;
  before: Partial<Layer>;
  moved: boolean;
}

const DRAG_THRESHOLD = 4;
const TOAST_LINGER_MS = 400; // Assumption: how long the toast stays after the finger lifts.

interface DragValueProps {
  layerId: string;
  field: LayerField;
  /** Row to highlight while dragging. */
  rowKey: string;
  className?: string;
}

/**
 * A number you drag left/right to change (tap opens a numeric dialog). It shows the value at
 * the playhead; editing an animated property writes a keyframe there.
 */
export function DragValue({ layerId, field, rowKey, className }: DragValueProps) {
  const raw = useEditorStore((s) => s.project.layers.find((l) => l.id === layerId) ?? null);
  const time = useTimeStore((s) => s.time);
  const drag = useRef<DragState | null>(null);

  if (raw === null) return null;
  const layer = evaluateLayer(raw, time);
  const spec = FIELD_SPECS[field];

  const finish = (e: ReactPointerEvent<HTMLSpanElement>, cancelled: boolean) => {
    const state = drag.current;
    drag.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (!state) return;
    useInspectorUi.getState().setDragRow(null);
    if (state.moved) {
      const latest = getLayer(layerId);
      if (latest) commitLayerChange(spec.history, layerId, state.before, snapshotAll(latest));
      hideToastAfter(TOAST_LINGER_MS);
    } else if (!cancelled) {
      useInspectorUi.getState().openValueDialog(layerId, field);
    }
  };

  return (
    <span
      className={className ?? 'tcell tcell--drag'}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = {
          startX: e.clientX,
          startValue: readField(layer, field),
          before: snapshotAll(raw),
          moved: false,
        };
      }}
      onPointerMove={(e) => {
        const state = drag.current;
        if (!state) return;
        const dx = e.clientX - state.startX;
        if (!state.moved) {
          if (Math.abs(dx) < DRAG_THRESHOLD) return;
          state.moved = true;
          useInspectorUi.getState().setDragRow(rowKey);
        }
        const current = getLayer(layerId);
        if (!current) return;
        const next = clampField(field, state.startValue + dx * spec.step);
        patchLayer(layerId, editField(current, field, next, keyTime()));
        const updated = getLayer(layerId);
        if (updated) {
          const shown = evaluateLayer(updated, useTimeStore.getState().time);
          showToastAt(toastText(shown, field), e.clientY);
        }
      }}
      onPointerUp={(e) => finish(e, false)}
      onPointerCancel={(e) => finish(e, true)}
    >
      {formatField(layer, field)}
    </span>
  );
}
