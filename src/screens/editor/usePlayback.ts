import { useEffect } from 'react';
import { useEditorStore } from '../../store/editorStore';
import { useTimeStore } from '../../store/timeStore';

/** Advances the playhead in real time while "playing" is on; stops at the end of the project. */
export function usePlayback(): void {
  const playing = useTimeStore((s) => s.playing);

  useEffect(() => {
    if (!playing) return;

    let frame = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const { duration } = useEditorStore.getState().project;
      const time = useTimeStore.getState();
      const next = time.time + (now - last) / 1000;
      last = now;

      if (next >= duration) {
        time.seek(duration, duration);
        time.pause();
        return;
      }
      time.seek(next, duration);
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing]);
}
