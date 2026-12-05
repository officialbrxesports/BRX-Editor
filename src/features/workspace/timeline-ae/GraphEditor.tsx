import { useEffect, useMemo, useRef, useState } from 'react';

import type {
  AnimatedPropertyName,
  EditorLayerProperties,
  Keyframe,
  LayerAnimation,
} from '../../project/project.types';
import { evaluateProperty } from '../animation';

import './GraphEditor.css';

// Graph Editor (Part 10A): the animated properties of the selected layer drawn
// as curves, on the same time axis as the lanes. Drag a keyframe to change its
// time and value. "Speed" shows how fast each value changes.

export type GraphKeyframeTarget = {
  layerId: string;
  propertyName: AnimatedPropertyName;
  keyframeId: string;
};

type GraphEditorProps = {
  layer: EditorLayerProperties | null;
  animation: LayerAnimation | undefined;
  pixelsPerSecond: number;
  duration: number;
  fps: number;
  currentTime: number;
  viewportWidth: number;
  height: number;
  selected: GraphKeyframeTarget[];
  propertyLabels?: Partial<Record<AnimatedPropertyName, string>>;
  onSelect: (targets: GraphKeyframeTarget[]) => void;
  onBeginEdit: () => void;
  onUpdateKeyframe: (
    layerId: string,
    propertyName: AnimatedPropertyName,
    keyframeId: string,
    updates: Partial<Pick<Keyframe, 'time' | 'value' | 'interpolation' | 'easing'>>,
    recordHistory?: boolean,
  ) => void;
};

const TOOLBAR_HEIGHT = 30;
const PAD_TOP = 14;
const PAD_BOTTOM = 12;
const AXIS_WIDTH = 46;
const MAX_POINTS = 4000;

const PROPERTY_STYLES: Record<string, { label: string; color: string }> = {
  anchorX: { label: 'Anchor X', color: '#c586ff' },
  anchorY: { label: 'Anchor Y', color: '#9a6bff' },
  positionX: { label: 'Position X', color: '#ff6a6a' },
  positionY: { label: 'Position Y', color: '#5fd35f' },
  scaleX: { label: 'Scale X', color: '#ffb35c' },
  scaleY: { label: 'Scale Y', color: '#ffd95c' },
  rotation: { label: 'Rotation', color: '#5cc8ff' },
  opacity: { label: 'Opacity', color: '#d6d6d6' },
};

function styleOf(name: string) {
  return PROPERTY_STYLES[name] ?? { label: name, color: '#aaaaaa' };
}

function sameTarget(a: GraphKeyframeTarget, b: GraphKeyframeTarget): boolean {
  return (
    a.layerId === b.layerId &&
    a.propertyName === b.propertyName &&
    a.keyframeId === b.keyframeId
  );
}

// A round step for the grid (1, 2, 5, 10 ...).
function niceStep(raw: number): number {
  const power = 10 ** Math.floor(Math.log10(raw));
  const scaled = raw / power;

  return (scaled < 1.5 ? 1 : scaled < 3.5 ? 2 : scaled < 7.5 ? 5 : 10) * power;
}

function formatValue(value: number): string {
  const abs = Math.abs(value);

  return abs >= 100 ? value.toFixed(0) : abs >= 10 ? value.toFixed(1) : value.toFixed(2);
}

type Curve = {
  name: AnimatedPropertyName;
  keyframes: Keyframe[];
  values: number[]; // value (or speed) every `step` seconds
};

export default function GraphEditor({
  layer,
  animation,
  pixelsPerSecond,
  duration,
  fps,
  currentTime,
  viewportWidth,
  height,
  selected,
  propertyLabels = {},
  onSelect,
  onBeginEdit,
  onUpdateKeyframe,
}: GraphEditorProps) {
  const [mode, setMode] = useState<'value' | 'speed'>('value');
  const [onlySelected, setOnlySelected] = useState(false);
  const [autoZoom, setAutoZoom] = useState(true);
  const [snap, setSnap] = useState(true);
  const [hidden, setHidden] = useState<string[]>([]);
  const [manual, setManual] = useState<{ min: number; max: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const frozenRef = useRef<{ min: number; max: number } | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const width = Math.max(1, duration * pixelsPerSecond);
  const plotHeight = Math.max(20, height - TOOLBAR_HEIGHT - PAD_TOP - PAD_BOTTOM);

  // Every animated property of the layer (at least one keyframe).
  const names = useMemo(
    () =>
      animation
        ? (Object.keys(animation.properties) as AnimatedPropertyName[]).filter(
            (name) => animation.properties[name]?.keyframes.length > 0,
          )
        : [],
    [animation],
  );

  const visibleNames = names.filter((name) => {
    if (hidden.includes(name)) return false;

    return (
      !onlySelected ||
      selected.some((target) => target.propertyName === name)
    );
  });
  const getStyle = (name: AnimatedPropertyName) => ({
    ...styleOf(name),
    label: propertyLabels[name] ?? styleOf(name).label,
  });

  // The curves, sampled about every 2 pixels.
  const sampling = useMemo(() => {
    const step = Math.max(2 / Math.max(1, pixelsPerSecond), duration / MAX_POINTS);
    const count = Math.max(2, Math.ceil(duration / step) + 1);
    const curves: Curve[] = [];

    if (animation) {
      for (const name of names) {
        const keyframes = [...animation.properties[name].keyframes].sort(
          (a, b) => a.time - b.time,
        );
        const fallback = keyframes[0]?.value ?? 0;
        const values: number[] = [];

        for (let index = 0; index < count; index += 1) {
          values.push(evaluateProperty(keyframes, index * step, fallback));
        }

        curves.push({ name, keyframes, values });
      }
    }

    return { step, curves };
  }, [animation, names, pixelsPerSecond, duration]);

  // Speed = how fast the value changes (units per second).
  const series = useMemo(() => {
    if (mode === 'value') {
      return sampling.curves;
    }

    return sampling.curves.map((curve) => ({
      ...curve,
      values: curve.values.map((_, index, values) => {
        const before = values[Math.max(0, index - 1)];
        const after = values[Math.min(values.length - 1, index + 1)];

        return Math.abs(after - before) / (2 * sampling.step);
      }),
    }));
  }, [sampling, mode]);

  // The visible value range (auto-zoom, or what you set by hand).
  const computed = useMemo(() => {
    let min = Number.POSITIVE_INFINITY;
    let max = Number.NEGATIVE_INFINITY;

    for (const curve of series) {
      if (!visibleNames.includes(curve.name)) continue;

      for (const value of curve.values) {
        min = Math.min(min, value);
        max = Math.max(max, value);
      }
    }

    if (!Number.isFinite(min) || !Number.isFinite(max)) {
      return { min: 0, max: 100 };
    }

    if (mode === 'speed') {
      min = Math.min(min, 0);
    }

    const pad = Math.max((max - min) * 0.1, 1e-6);

    return max - min < 1e-6
      ? { min: min - 1, max: max + 1 }
      : { min: min - pad, max: max + pad };
  }, [series, visibleNames, mode]);

  const range =
    dragging && frozenRef.current
      ? frozenRef.current
      : !autoZoom && manual
        ? manual
        : computed;

  const span = Math.max(1e-9, range.max - range.min);
  const yOf = (value: number) => PAD_TOP + (1 - (value - range.min) / span) * plotHeight;

  // Alt + wheel zooms the value axis around the pointer.
  useEffect(() => {
    const element = svgRef.current;

    if (!element) {
      return;
    }

    const onWheel = (event: WheelEvent) => {
      if (!event.altKey) return;

      event.preventDefault();

      const bounds = element.getBoundingClientRect();
      const fraction = 1 - (event.clientY - bounds.top - PAD_TOP) / plotHeight;
      const pivot = range.min + fraction * span;
      const factor = Math.exp(event.deltaY * 0.0015);

      setManual({
        min: pivot - (pivot - range.min) * factor,
        max: pivot + (range.max - pivot) * factor,
      });
      setAutoZoom(false);
    };

    element.addEventListener('wheel', onWheel, { passive: false });

    return () => element.removeEventListener('wheel', onWheel);
  }, [plotHeight, range.min, range.max, span]);

  const beginDrag = (
    event: React.PointerEvent<SVGRectElement>,
    target: GraphKeyframeTarget,
  ) => {
    if (event.button !== 0 || !animation) {
      return;
    }

    event.stopPropagation();

    const additive = event.shiftKey || event.ctrlKey || event.metaKey;
    const isSelected = selected.some((item) => sameTarget(item, target));
    let chosen = selected;

    if (additive && isSelected) {
      onSelect(selected.filter((item) => !sameTarget(item, target)));
      return;
    }

    if (!isSelected) {
      chosen = additive ? [...selected, target] : [target];
      onSelect(chosen);
    }

    const originals = chosen.flatMap((item) => {
      const keyframe = animation.properties[item.propertyName]?.keyframes.find(
        (candidate) => candidate.id === item.keyframeId,
      );

      return keyframe ? [{ ...item, time: keyframe.time, value: keyframe.value }] : [];
    });

    const frozen = { min: range.min, max: range.max };
    const frozenSpan = frozen.max - frozen.min;
    const startX = event.clientX;
    const startY = event.clientY;
    const element = event.currentTarget;
    let started = false;

    element.setPointerCapture(event.pointerId);

    const onMove = (moveEvent: globalThis.PointerEvent) => {
      const moveX = moveEvent.clientX - startX;
      const moveY = moveEvent.clientY - startY;

      if (!started) {
        if (Math.abs(moveX) < 3 && Math.abs(moveY) < 3) return;

        started = true;
        frozenRef.current = frozen;
        setDragging(true);
        onBeginEdit();
      }

      let deltaTime = moveX / pixelsPerSecond;
      let deltaValue = (-moveY / plotHeight) * frozenSpan;

      // Shift keeps the move to one direction.
      if (moveEvent.shiftKey) {
        if (Math.abs(moveX) > Math.abs(moveY)) {
          deltaValue = 0;
        } else {
          deltaTime = 0;
        }
      }

      if (snap) {
        deltaTime = Math.round(deltaTime * fps) / fps;
      }

      for (const original of originals) {
        onUpdateKeyframe(
          original.layerId,
          original.propertyName,
          original.keyframeId,
          {
            time: Math.min(duration, Math.max(0, original.time + deltaTime)),
            value: original.value + deltaValue,
          },
          false,
        );
      }
    };

    const onUp = () => {
      element.releasePointerCapture?.(event.pointerId);
      element.removeEventListener('pointermove', onMove);
      element.removeEventListener('pointerup', onUp);
      element.removeEventListener('pointercancel', onUp);
      frozenRef.current = null;
      setDragging(false);
    };

    element.addEventListener('pointermove', onMove);
    element.addEventListener('pointerup', onUp);
    element.addEventListener('pointercancel', onUp);
  };

  const fitSelection = () => {
    if (!animation || selected.length === 0) return;

    const values = selected.flatMap((target) => {
      const keyframe = animation.properties[target.propertyName]?.keyframes.find(
        (candidate) => candidate.id === target.keyframeId,
      );

      return keyframe ? [keyframe.value] : [];
    });

    if (values.length === 0) return;

    const min = Math.min(...values);
    const max = Math.max(...values);
    const pad = Math.max((max - min) * 0.25, 1);

    setManual({ min: min - pad, max: max + pad });
    setAutoZoom(false);
  };

  // Grid lines and the numbers beside them.
  const gridStep = niceStep(span / 5);
  const gridLines: number[] = [];

  for (
    let value = Math.ceil(range.min / gridStep) * gridStep;
    value <= range.max;
    value += gridStep
  ) {
    gridLines.push(value);
  }

  const pathOf = (curve: Curve) =>
    curve.values
      .map((value, index) => {
        const x = index * sampling.step * pixelsPerSecond;

        return (index === 0 ? 'M' : 'L') + x.toFixed(1) + ' ' + yOf(value).toFixed(1);
      })
      .join(' ');

  const empty = !layer || names.length === 0;

  return (
    <div className="graph-editor" style={{ height, marginBottom: -height }}>
      {/* Numbers of the value axis stay at the left edge while the lanes scroll. */}
      <div
        className="graph-axis"
        style={{
          width: AXIS_WIDTH,
          height: height - TOOLBAR_HEIGHT,
          marginBottom: -(height - TOOLBAR_HEIGHT),
        }}
      >
        {gridLines.map((value) => (
          <span key={value} style={{ top: yOf(value) - 6 }}>
            {formatValue(value)}
          </span>
        ))}
      </div>

      <svg
        ref={svgRef}
        className="graph-svg"
        width={width}
        height={height - TOOLBAR_HEIGHT}
      >
        <rect
          x={0}
          y={0}
          width={width}
          height={height - TOOLBAR_HEIGHT}
          fill="transparent"
          onPointerDown={() => onSelect([])}
        />

        {gridLines.map((value) => (
          <line
            key={value}
            x1={0}
            x2={width}
            y1={yOf(value)}
            y2={yOf(value)}
            className={'graph-grid-line' + (Math.abs(value) < 1e-9 ? ' is-zero' : '')}
          />
        ))}

        {!empty &&
          series.map((curve) =>
            visibleNames.includes(curve.name) ? (
              <path
                key={curve.name}
                d={pathOf(curve)}
                className="graph-curve"
                style={{ stroke: getStyle(curve.name).color }}
              />
            ) : null,
          )}

        {!empty &&
          mode === 'value' &&
          series.map((curve) =>
            visibleNames.includes(curve.name)
              ? curve.keyframes.map((keyframe) => {
                  const target: GraphKeyframeTarget = {
                    layerId: layer?.id ?? '',
                    propertyName: curve.name,
                    keyframeId: keyframe.id,
                  };
                  const isSelected = selected.some((item) => sameTarget(item, target));

                  return (
                    <rect
                      key={curve.name + keyframe.id}
                      className={'graph-key' + (isSelected ? ' is-selected' : '')}
                      x={keyframe.time * pixelsPerSecond - 4}
                      y={yOf(keyframe.value) - 4}
                      width={8}
                      height={8}
                      style={{ stroke: getStyle(curve.name).color }}
                      onPointerDown={(event) => beginDrag(event, target)}
                    >
                      <title>
                        {getStyle(curve.name).label} · {keyframe.time.toFixed(2)}s ·{' '}
                        {formatValue(keyframe.value)}
                      </title>
                    </rect>
                  );
                })
              : null,
          )}

        <line
          className="graph-playhead"
          x1={currentTime * pixelsPerSecond}
          x2={currentTime * pixelsPerSecond}
          y1={0}
          y2={height - TOOLBAR_HEIGHT}
        />
      </svg>

      {empty && (
        <div className="graph-empty" style={{ width: viewportWidth }}>
          {layer
            ? 'This layer has no keyframes. Add keyframes to see their curves here.'
            : 'Select a layer to see its animation curves.'}
        </div>
      )}

      <div className="graph-toolbar" style={{ width: viewportWidth, height: TOOLBAR_HEIGHT }}>
        <button
          type="button"
          className={mode === 'value' ? 'is-active' : ''}
          title="Value graph: edit the keyframes"
          onClick={() => setMode('value')}
        >
          Value
        </button>
        <button
          type="button"
          className={mode === 'speed' ? 'is-active' : ''}
          title="Speed graph: how fast each value changes (view only)"
          onClick={() => setMode('speed')}
        >
          Speed
        </button>
        <span className="graph-toolbar-gap" />
        <button
          type="button"
          className={onlySelected ? 'is-active' : ''}
          title="Show only the properties of the selected keyframes"
          onClick={() => setOnlySelected((value) => !value)}
        >
          Selected
        </button>
        <button
          type="button"
          className={autoZoom ? 'is-active' : ''}
          title="Keep the curves in view automatically"
          onClick={() => {
            setAutoZoom((value) => !value);
            setManual(computed);
          }}
        >
          Auto-zoom
        </button>
        <button
          type="button"
          title="Fit all curves in view"
          onClick={() => {
            setAutoZoom(true);
            setManual(null);
          }}
        >
          Fit
        </button>
        <button type="button" title="Fit the selected keyframes in view" onClick={fitSelection}>
          Fit Selection
        </button>
        <button
          type="button"
          className={snap ? 'is-active' : ''}
          title="Snap keyframe times to whole frames"
          onClick={() => setSnap((value) => !value)}
        >
          Snap
        </button>
        <span className="graph-toolbar-gap" />
        {names.map((name) => (
          <button
            type="button"
            key={name}
            className={'graph-chip' + (hidden.includes(name) ? ' is-off' : '')}
            title={'Show or hide ' + getStyle(name).label}
            onClick={() =>
              setHidden((list) =>
                list.includes(name) ? list.filter((item) => item !== name) : [...list, name],
              )
            }
          >
            <i style={{ background: getStyle(name).color }} />
            {getStyle(name).label}
          </button>
        ))}
      </div>
    </div>
  );
}
