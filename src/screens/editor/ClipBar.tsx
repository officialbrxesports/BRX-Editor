import { Waveform } from './Waveform';
import { layerLabel } from '../../engine/textProps';
import { rowKeyframeTimes } from '../../engine/animation';
import { LAYER_FIELDS } from '../../engine/layerFields';
import { useRef } from 'react';
import type { PointerEvent } from 'react';
import { dragClip } from '../../engine/clips';
import type { ClipDrag } from '../../engine/clips';
import type { Layer } from '../../engine/layers';
import { recordCommand, useEditorStore } from '../../store/editorStore';
import { useTimeStore } from '../../store/timeStore';
import { LayerTypeIcon } from './layerIcons';
import { clipColor, timeToPercent } from './timelineMap';

interface Gesture {
  x: number;
  secondsPerPx: number;
  mode: ClipDrag;
  before: Layer;
  after: Layer;
}

function replace(next: Layer): void {
  useEditorStore.setState((s) => ({
    project: { ...s.project, layers: s.project.layers.map((l) => (l.id === next.id ? next : l)) },
  }));
}

export function ClipBar({ layer, span }: { layer: Layer; span: number }) {
  const viewStart = useTimeStore((s) => s.viewStart);
  const selected = useEditorStore((s) => s.selectedId === layer.id);
  const gesture = useRef<Gesture | null>(null);

  const down = (e: PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const track = e.currentTarget.parentElement;
    if (!track || track.clientWidth <= 0) return;
    const edge = (e.target as HTMLElement).dataset.edge;
    const mode: ClipDrag = edge === 'left' || edge === 'right' ? edge : 'move';
    e.currentTarget.setPointerCapture(e.pointerId);
    useTimeStore.getState().pause();
    useEditorStore.getState().selectLayer(layer.id);
    // The scale is frozen for the whole drag, even while the project duration changes.
    const secondsPerPx = span / track.clientWidth;
    gesture.current = { x: e.clientX, secondsPerPx, mode, before: layer, after: layer };
  };

  const move = (e: PointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (!g) return;
    const { fps } = useEditorStore.getState().project;
    g.after = dragClip(g.before, g.mode, (e.clientX - g.x) * g.secondsPerPx, fps);
    replace(g.after);
  };

  const up = () => {
    const g = gesture.current;
    gesture.current = null;
    if (!g) return;
    const { before, after } = g;
    if (before.start === after.start && before.duration === after.duration) return;
    recordCommand('Clip Timing', () => replace(after), () => replace(before));
  };

  return (
    <div
      className={selected ? 'clip clip--on' : 'clip'}
      style={{
        left: `${timeToPercent(layer.start, viewStart, span)}%`,
        width: `${(layer.duration / span) * 100}%`,
        background: clipColor(layer.kind),
      }}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onClick={(e) => e.stopPropagation()}
    >
      {selected ? <span className="clip__handle clip__handle--l" data-edge="left">◂▸</span> : null}
      {rowKeyframeTimes(layer, LAYER_FIELDS).map((k) => (
        <span
          key={k}
          className="clip__dot"
          style={{ left: `${((k - layer.start) / layer.duration) * 100}%` }}
        />
      ))}
      <Waveform layer={layer} />
      {layer.kind === 'audio' ? <span>🔊</span> : null}
      <LayerTypeIcon kind={layer.kind} className="clip__icon" />
      <span className="clip__name">{layerLabel(layer)}</span>
      {selected ? <span className="clip__handle clip__handle--r" data-edge="right">◂▸</span> : null}
    </div>
  );
}
