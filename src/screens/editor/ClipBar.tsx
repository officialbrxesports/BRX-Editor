import { useDrop } from "../../store/dropStore";
import { finishDrop, hoverDrop } from "./groupDrop";
import { snapOffset, snapPoints } from "../../engine/snap";
import { useSettingsStore } from "../../store/settingsStore";
import { useTimelineUi } from "../../store/timelineUiStore";
import { shift } from "../../engine/tree";
import { commitLayers, enterLevel, setLayers } from "../../store/hierarchy";
import { Waveform } from "./Waveform";
import { layerLabel } from "../../engine/textProps";
import { rowKeyframeTimes } from "../../engine/animation";
import { LAYER_FIELDS } from "../../engine/layerFields";
import { useRef } from "react";
import type { PointerEvent } from "react";
import { dragClip } from "../../engine/clips";
import type { ClipDrag } from "../../engine/clips";
import type { Layer } from "../../engine/layers";
import { useEditorStore } from "../../store/editorStore";
import { useTimeStore } from "../../store/timeStore";
import { LayerTypeIcon } from "./layerIcons";
import { clipColor, timeToPercent } from "./timelineMap";

interface Gesture {
  x: number;
  y: number;
  layers: Layer[];
  secondsPerPx: number;
  mode: ClipDrag;
  before: Layer;
  after: Layer;
}

export function ClipBar({ layer, span }: { layer: Layer; span: number }) {
  const viewStart = useTimeStore((s) => s.viewStart);
  const over = useDrop((s) => s.target === layer.id);
  const single = useEditorStore((s) => s.selectedId === layer.id);
  const all = useTimelineUi((s) => s.selectAll);
  const selected = single || all;
  const gesture = useRef<Gesture | null>(null);

  const down = (e: PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const track = e.currentTarget.parentElement;
    if (!track || track.clientWidth <= 0) return;
    const edge = (e.target as HTMLElement).dataset.edge;
    const mode: ClipDrag = edge === "left" || edge === "right" ? edge : "move";
    e.currentTarget.setPointerCapture(e.pointerId);
    useTimeStore.getState().pause();
    useEditorStore.getState().selectLayer(layer.id);
    // The scale is frozen for the whole drag, even while the project duration changes.
    const secondsPerPx = span / track.clientWidth;
    if (layer.kind === "group" && mode !== "move") return;
    const layers = useEditorStore.getState().project.layers;
    gesture.current = {
      y: e.clientY,
      layers,
      x: e.clientX,
      secondsPerPx,
      mode,
      before: layer,
      after: layer,
    };
  };

  const move = (e: PointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (!g) return;
    const { fps } = useEditorStore.getState().project;
    // A group's time comes from its children, so it only moves up and down.
    if (g.before.kind !== "group") {
      const snap = useSettingsStore.getState().snap;
      // With Snap off the step is far below a frame.
      const grid = snap ? fps : fps * 1000;
      let delta = (e.clientX - g.x) * g.secondsPerPx;
      if (snap) {
        const moved = dragClip(g.before, g.mode, delta, fps);
        const end = moved.start + moved.duration;
        const edges =
          g.mode === "left"
            ? [moved.start]
            : g.mode === "right"
              ? [end]
              : [moved.start, end];
        const points = snapPoints(
          useEditorStore.getState().project,
          g.before.id,
        );
        delta += snapOffset(edges, points, 8 * g.secondsPerPx);
      }
      g.after = dragClip(g.before, g.mode, delta, grid);
    }
    if (g.mode === "move" && hoverDrop(e.clientX, e.clientY, g.before.id)) {
      setLayers(g.layers);
      return;
    }
    // A whole lane up or down changes the layer order (lanes show the top layer first).
    const rows = g.mode === "move" ? Math.trunc((e.clientY - g.y) / 34) : 0;
    setLayers(
      shift(
        g.layers.map((l) => (l.id === g.after.id ? g.after : l)),
        g.after.id,
        -rows,
      ),
    );
  };

  const up = () => {
    const g = gesture.current;
    gesture.current = null;
    if (!g) return;
    if (finishDrop(g.before.id, g.layers)) return;
    const now = useEditorStore.getState().project.layers;
    const same =
      now.length === g.layers.length && now.every((l, i) => l === g.layers[i]);
    if (!same) commitLayers("Clip", g.layers, now);
  };

  return (
    <div
      className={`${selected ? "clip clip--on" : "clip"}${layer.kind === "group" ? " clip--group" : ""}${over ? " is-drop" : ""}`}
      data-drop={layer.kind === "group" ? layer.id : undefined}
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
      onDoubleClick={() => layer.kind === "group" && enterLevel(layer.id)}
    >
      {selected ? (
        <span className="clip__handle clip__handle--l" data-edge="left">
          ◂▸
        </span>
      ) : null}
      {rowKeyframeTimes(layer, LAYER_FIELDS).map((k) => (
        <span
          key={k}
          className="clip__dot"
          style={{ left: `${((k - layer.start) / layer.duration) * 100}%` }}
        />
      ))}
      <Waveform layer={layer} />
      {layer.kind === "audio" ? <span>🔊</span> : null}
      {layer.kind === "group" ? <span>📁</span> : null}
      <LayerTypeIcon kind={layer.kind} className="clip__icon" />
      <span className="clip__name">{layerLabel(layer)}</span>
      {selected ? (
        <span className="clip__handle clip__handle--r" data-edge="right">
          ◂▸
        </span>
      ) : null}
    </div>
  );
}
