import { create } from 'zustand';

export const MIN_ZOOM = 1;
export const MAX_ZOOM = 16;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Moves the visible window only if `time` is outside it ("page flip"). */
function reveal(time: number, viewStart: number, span: number, duration: number): number {
  let start = viewStart;
  if (time < start || time > start + span) start = time;
  return clamp(start, 0, Math.max(0, duration - span));
}

interface TimeState {
  /** Playhead position in seconds. */
  time: number;
  playing: boolean;
  /** 1 = the whole project is visible in the ruler. */
  zoom: number;
  /** Start (seconds) of the part of the project shown in the ruler. */
  viewStart: number;

  reset: () => void;
  seek: (time: number, duration: number) => void;
  play: () => void;
  pause: () => void;
  setZoom: (zoom: number, duration: number) => void;
}

export const useTimeStore = create<TimeState>()((set, get) => ({
  time: 0,
  playing: false,
  zoom: MIN_ZOOM,
  viewStart: 0,

  reset: () => set({ time: 0, playing: false, zoom: MIN_ZOOM, viewStart: 0 }),

  seek: (time, duration) => {
    const next = clamp(time, 0, duration);
    const span = duration / get().zoom;
    set((s) => ({ time: next, viewStart: reveal(next, s.viewStart, span, duration) }));
  },

  play: () => set({ playing: true }),
  pause: () => set({ playing: false }),

  setZoom: (zoom, duration) => {
    const { time, viewStart, zoom: oldZoom } = get();
    const next = clamp(zoom, MIN_ZOOM, MAX_ZOOM);
    const oldSpan = duration / oldZoom;
    const newSpan = duration / next;
    // Keep the playhead at the same place on screen while zooming.
    const relative = clamp((time - viewStart) / oldSpan, 0, 1);
    const start = clamp(time - relative * newSpan, 0, Math.max(0, duration - newSpan));
    set({ zoom: next, viewStart: reveal(time, start, newSpan, duration) });
  },
}));
