import { snapOffset, snapPoints } from '../../engine/snap';
import { useSettingsStore } from '../../store/settingsStore';
import { beatTimes } from '../../engine/beatEffects';
import { rowKeyframeTimes } from '../../engine/animation';
import { LAYER_FIELDS } from '../../engine/layerFields';
import { clipColor, timeToPercent } from './timelineMap';
import type { PointerEvent as ReactPointerEvent } from 'react';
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
  const layers = useEditorStore((s) => s.project.layers);
  const selectedId = useEditorStore((s) => s.selectedId);
  const playing = useTimeStore((s) => s.playing);
  const time = useTimeStore((s) => s.time);
  const zoom = useTimeStore((s) => s.zoom);
  const viewStart = useTimeStore((s) => s.viewStart);
  const seek = useTimeStore((s) => s.seek);
  const pause = useTimeStore((s) => s.pause);

  const span = duration / zoom;
  const toPercent = (t: number): number => timeToPercent(t, viewStart, span);

  // Press or drag on the ruler to move the playhead (snaps to frames).
  const scrub = (e: ReactPointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const f = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    pause();
    const raw = viewStart + f * span;
    if (!useSettingsStore.getState().snap) {
      seek(raw, duration);
      return;
    }
    const points = snapPoints(useEditorStore.getState().project, null);
    const width = e.currentTarget.getBoundingClientRect().width || 1;
    const stick = snapOffset([raw], points, (8 * span) / width);
    seek(stick !== 0 ? raw + stick : snapToFrame(raw, fps), duration);
  };
  const drag = useDragHandlers(scrub, scrub);

  const selected = layers.find((l) => l.id === selectedId);
  const bands = selected ? [selected] : layers;

  const keyTimes = selected ? rowKeyframeTimes(selected, LAYER_FIELDS) : [];

  const bookmarks = useEditorStore((s) => s.project.bookmarks);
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

      <div className="ruler__body" {...drag}>
        {bands.map((l) => (
          <span
            key={l.id}
            className="ruler__band"
            style={{
              left: `${toPercent(l.start)}%`,
              width: `${(l.duration / span) * 100}%`,
              background: clipColor(l.kind),
              opacity: selected ? 1 : 0.75,
            }}
          />
        ))}
        {[...(bookmarks ?? []), ...layers.flatMap((l) => beatTimes(l).map((b) => b.time))].map((m, i) => (
          <span key={i} className="ruler__beat" style={{ left: `${toPercent(m)}%` }} />
        ))}
        {keyTimes.map((k) => (
          <span
            key={k}
            className={Math.abs(k - time) < 0.001 ? 'ruler__key is-here' : 'ruler__key'}
            style={{ left: `${toPercent(k)}%` }}
          />
        ))}
        <span className={playing ? 'ruler__head is-playing' : 'ruler__head'} style={{ left: `${toPercent(time)}%` }}>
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
