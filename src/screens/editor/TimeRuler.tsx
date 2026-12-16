import type { PointerEvent as ReactPointerEvent } from 'react';
import { LAYER_RULER_COLOR } from '../../engine/layers';
import { formatTimecode } from '../../engine/timecode';
import { snapToFrame } from '../../engine/timeline';
import { useEditorStore } from '../../store/editorStore';
import { useTimeStore } from '../../store/timeStore';
import { useDragHandlers } from './ResizeHandle';

// Static green marks along the top edge, measured from the reference (x, width in px of 1568).
// TODO(next recording): these become the real render-cache indicator.
const CACHE_MARKS: readonly (readonly [number, number])[] = [
  [0, 12],
  [453, 12],
  [588, 12],
  [661, 12],
  [722, 12],
  [857, 10],
  [882, 12],
  [943, 12],
  [968, 12],
  [992, 12],
  [1053, 36],
  [1140, 10],
  [1176, 24],
  [1225, 10],
];
const REF_WIDTH = 1568;

const LABEL_FRACTIONS = [0, 0.25, 0.5, 0.75, 1] as const;
const TICK_COUNT = 20;

function labelClass(fraction: number): string {
  if (fraction === 0) return 'ruler__label ruler__label--first';
  if (fraction === 1) return 'ruler__label ruler__label--last';
  return 'ruler__label';
}

export function TimeRuler() {
  const fps = useEditorStore((s) => s.project.fps);
  const duration = useEditorStore((s) => s.project.duration);
  // The ruler takes the colour of the selected layer's kind (screenshot 09).
  const tint = useEditorStore((s) => {
    const layer = s.project.layers.find((l) => l.id === s.selectedId);
    return layer ? LAYER_RULER_COLOR[layer.kind] : undefined;
  });

  const time = useTimeStore((s) => s.time);
  const zoom = useTimeStore((s) => s.zoom);
  const viewStart = useTimeStore((s) => s.viewStart);
  const seek = useTimeStore((s) => s.seek);
  const pause = useTimeStore((s) => s.pause);

  const span = duration / zoom;
  const toPercent = (t: number): number => ((t - viewStart) / span) * 100;

  // Press or drag on the ruler to move the playhead (snaps to frames).
  const scrub = (e: ReactPointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const f = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    pause();
    seek(snapToFrame(viewStart + f * span, fps), duration);
  };
  const drag = useDragHandlers(scrub, scrub);

  const ticks = Array.from({ length: TICK_COUNT + 1 }, (_, i) => i);

  return (
    <div className="ruler">
      <div className="ruler__cache">
        {CACHE_MARKS.map(([x, w]) => {
          const left = toPercent((x / REF_WIDTH) * duration);
          const width = (w / REF_WIDTH) * zoom * 100;
          if (left > 100 || left + width < 0) return null;
          return <span key={x} className="ruler__mark" style={{ left: `${left}%`, width: `${width}%` }} />;
        })}
      </div>

      <div className="ruler__body" style={tint ? { background: tint } : undefined} {...drag}>
        <span className="ruler__head" style={{ left: `${toPercent(time)}%` }}>
          <span className="ruler__playhead" />
          <span className="ruler__line" />
        </span>
        {LABEL_FRACTIONS.map((f) => (
          <span key={f} className={labelClass(f)} style={{ left: `${f * 100}%` }}>
            {formatTimecode(viewStart + f * span, fps)}
          </span>
        ))}
        {ticks.map((i) => (
          <span
            key={i}
            className={i % 5 === 0 ? 'ruler__tick ruler__tick--big' : 'ruler__tick'}
            style={{
              left: `${(i / TICK_COUNT) * 100}%`,
              transform: i === TICK_COUNT ? 'translateX(-100%)' : undefined,
            }}
          />
        ))}
      </div>
    </div>
  );
}
