import { useRef } from 'react';
import type { PointerEvent } from 'react';
import { rowKeyframeTimes } from '../../../engine/animation';
import { dragClip } from '../../../engine/clips';
import { LAYER_FIELDS } from '../../../engine/layerFields';
import type { Layer } from '../../../engine/layers';
import { snapOffset, snapPoints } from '../../../engine/snap';
import { layerLabel } from '../../../engine/textProps';
import { withDescendants } from '../../../engine/tree';
import { useEditorStore } from '../../../store/editorStore';
import { commitLayers, enterLevel, setLayers } from '../../../store/hierarchy';
import { useSettingsStore } from '../../../store/settingsStore';
import { useTimeStore } from '../../../store/timeStore';
import { useTimeline } from '../../../store/timelineStore';
import { Waveform } from '../Waveform';
import { clipColor } from './colors';
import { ROW, seek } from './points';

type Mode = 'move' | 'left' | 'right';

interface Gesture {
  x: number;
  time: number;
  mode: Mode;
  before: Layer[];
  layer: Layer;
  dragging: boolean;
  timer: number;
  scroll: number;
}

export function toggleMulti(id: string): void {
  const { selectedIds } = useTimeline.getState();
  const single = useEditorStore.getState().selectedId;
  const base = selectedIds.length > 0 || !single ? selectedIds : [single];
  useTimeline.setState({
    selectedIds: base.includes(id) && selectedIds.length > 0 ? base.filter((i) => i !== id) : [...new Set([...base, id])],
  });
  useEditorStore.getState().selectLayer(null);
}

export function Clip({ layer, top, handles }: { layer: Layer; top: number; handles: boolean }) {
  const pps = useTimeline((s) => s.pps);
  const selected = useEditorStore((s) => s.selectedId === layer.id);
  const multi = useTimeline((s) => s.selectedIds.includes(layer.id));
  const gesture = useRef<Gesture | null>(null);

  const apply = (x: number) => {
    const g = gesture.current;
    if (!g) return;
    const { project } = useEditorStore.getState();
    const snap = useSettingsStore.getState().snap;
    let delta = (x - g.x) / pps + (useTimeStore.getState().time - g.time);
    if (snap) {
      const moved = dragClip(g.layer, g.mode, delta, project.fps);
      const end = moved.start + moved.duration;
      const edges = g.mode === 'left' ? [moved.start] : g.mode === 'right' ? [end] : [moved.start, end];
      const points = [...snapPoints({ ...project, layers: g.before }, g.layer.id), useTimeStore.getState().time];
      delta += snapOffset(edges, points, 6 / pps);
    }
    const after = dragClip(g.layer, g.mode, delta, project.fps);
    // A group takes its children along.
    const inside = g.layer.kind === 'group' ? withDescendants(g.before, [g.layer.id]) : null;
    const by = after.start - g.layer.start;
    setLayers(
      g.before.map((l) =>
        l.id === after.id ? after : inside?.has(l.id) ? { ...l, start: Math.max(0, l.start + by) } : l,
      ),
    );
    useTimeline.setState({ drag: { mode: g.mode, before: g.layer, after } });
  };

  const down = (e: PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    useTimeStore.getState().pause();
    const edge = (e.target as HTMLElement).dataset.edge;
    const mode: Mode = edge === 'left' || edge === 'right' ? edge : 'move';
    gesture.current = {
      x: e.clientX,
      time: useTimeStore.getState().time,
      mode,
      before: useEditorStore.getState().project.layers,
      layer,
      dragging: false,
      scroll: 0,
      timer: window.setTimeout(() => {
        gesture.current = null;
        toggleMulti(layer.id);
      }, 450),
    };
  };

  const move = (e: PointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (!g) return;
    if (!g.dragging && Math.abs(e.clientX - g.x) < 6) return;
    window.clearTimeout(g.timer);
    // A group's length comes from its children, so it cannot be trimmed.
    if (g.layer.kind === 'group' && g.mode !== 'move') return;
    g.dragging = true;
    apply(e.clientX);
    // Scroll the timeline while the finger is near an edge.
    const rect = e.currentTarget.closest('.tld-area')?.getBoundingClientRect();
    window.clearInterval(g.scroll);
    if (!rect) return;
    const x = e.clientX;
    const way = x < rect.left + 40 ? -1 : x > rect.right - 40 ? 1 : 0;
    if (way !== 0) {
      g.scroll = window.setInterval(() => {
        seek(useTimeStore.getState().time + (way * 6) / pps);
        apply(x);
      }, 30);
    }
  };

  const up = () => {
    const g = gesture.current;
    gesture.current = null;
    useTimeline.setState({ drag: null });
    if (!g) return;
    window.clearTimeout(g.timer);
    window.clearInterval(g.scroll);
    if (g.dragging) {
      commitLayers('Clip Timing', g.before, useEditorStore.getState().project.layers);
    } else if (useTimeline.getState().selectedIds.length > 0) toggleMulti(layer.id);
    else useEditorStore.getState().selectLayer(layer.id);
  };

  const dots = rowKeyframeTimes(layer, LAYER_FIELDS);
  const thumb = layer.kind === 'image' || layer.kind === 'video' ? layer.media?.url : undefined;

  return (
    <div
      className={`tld-clip${selected || multi ? ' is-on' : ''}${layer.visible ? '' : ' is-hidden'}`}
      style={{
        left: layer.start * pps,
        width: Math.max(4, layer.duration * pps),
        top,
        height: ROW - 6,
        backgroundColor: clipColor(layer.kind),
        backgroundImage: thumb ? `url(${thumb})` : undefined,
        ['--x' as string]: `${layer.start * pps}px`,
        ['--w' as string]: `${layer.duration * pps}px`,
      }}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onDoubleClick={() => layer.kind === 'group' && enterLevel(layer.id)}
    >
      <Waveform layer={layer} />
      <span className="tld-clip__name">{layerLabel(layer)}</span>
      {dots.map((k) => (
        <i key={k} className="tld-clip__dot" style={{ left: (k - layer.start) * pps }} />
      ))}
      {handles ? (
        <>
          <button type="button" className="tld-trim tld-trim--l" data-edge="left" aria-label="Trim start">â€¹</button>
          <button type="button" className="tld-trim tld-trim--r" data-edge="right" aria-label="Trim end">â€º</button>
        </>
      ) : null}
    </div>
  );
}
