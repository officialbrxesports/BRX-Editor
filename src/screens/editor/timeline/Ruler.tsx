import { useMemo } from 'react';
import type { PointerEvent, RefObject } from 'react';
import { beatTimes } from '../../../engine/beatEffects';
import { formatTimecode } from '../../../engine/timecode';
import { useEditorStore } from '../../../store/editorStore';
import { useTimeline } from '../../../store/timelineStore';
import { recordCommand } from '../../../store/editorStore';
import { seek } from './points';

function setMarkers(list: number[], next: number[]): void {
  const put = (bookmarks: number[]) => () =>
    useEditorStore.setState((s) => ({ project: { ...s.project, bookmarks } }));
  recordCommand('Marker', put(next), put(list));
}

/** Tap = jump, drag = move, long press = delete. */
function markerGesture(mark: number, e: PointerEvent<HTMLButtonElement>): void {
  e.stopPropagation();
  const button = e.currentTarget;
  const { pps } = useTimeline.getState();
  const { bookmarks = [], fps } = useEditorStore.getState().project;
  const x = e.clientX;
  let moved = 0;
  const timer = window.setTimeout(() => {
    done();
    setMarkers(bookmarks, bookmarks.filter((b) => b !== mark));
  }, 600);
  const move = (m: globalThis.PointerEvent) => {
    moved = m.clientX - x;
    if (Math.abs(moved) > 5) {
      window.clearTimeout(timer);
      button.style.transform = `translateX(${moved}px)`;
    }
  };
  const done = () => {
    window.clearTimeout(timer);
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    button.style.transform = '';
  };
  const up = () => {
    done();
    if (Math.abs(moved) <= 5) return seek(mark);
    const to = Math.max(0, Math.round((mark + moved / pps) * fps) / fps);
    setMarkers(bookmarks, bookmarks.map((b) => (b === mark ? to : b)).sort((a, b) => a - b));
  };
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
}

const STEPS = [0.1, 0.2, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300];

export function Ruler({ content }: { content: RefObject<HTMLDivElement | null> }) {
  const pps = useTimeline((s) => s.pps);
  const { duration, fps, bookmarks, layers } = useEditorStore((s) => s.project);
  const step = STEPS.find((s) => s * pps >= 80) ?? 600;
  const labels = useMemo(
    () => Array.from({ length: Math.min(600, Math.floor(duration / step) + 1) }, (_, i) => i * step),
    [duration, step],
  );
  const beats = useMemo(() => layers.flatMap((l) => beatTimes(l).map((b) => b.time)), [layers]);

  return (
    <div className="tld-ruler">
      <div className="tld-content" ref={content}>
        <div className="tld-ticks" style={{ width: duration * pps, backgroundSize: `${(step * pps) / 5}px 100%` }} />
        {labels.map((v) => (
          <span key={v} className="tld-label" style={{ left: v * pps }}>{formatTimecode(v, fps)}</span>
        ))}
        {beats.map((b, i) => (
          <i key={i} className="tld-beat" style={{ left: b * pps }} />
        ))}
        {(bookmarks ?? []).map((m) => (
          <button type="button" key={m} className="tld-mark" aria-label="Marker" style={{ left: m * pps }} onPointerDown={(e) => markerGesture(m, e)}>â–¼</button>
        ))}
      </div>
    </div>
  );
}
