import { useEffect, useState } from 'react';
import { useSettingsStore } from '../store/settingsStore';
import './touchOverlay.css';

interface Ring {
  key: number;
  x: number;
  y: number;
  released: boolean;
}

const FADE_MS = 250;

/** Draws a ring under every finger / pressed mouse button when "Show Touches" is on. */
export function TouchOverlay() {
  const enabled = useSettingsStore((s) => s.showTouches);
  const [rings, setRings] = useState<Ring[]>([]);

  useEffect(() => {
    if (!enabled) {
      setRings([]);
      return;
    }

    let counter = 0;
    const active = new Map<number, number>(); // pointerId -> ring key
    const timers: number[] = [];

    const onDown = (e: PointerEvent) => {
      counter += 1;
      const key = counter;
      active.set(e.pointerId, key);
      setRings((prev) => [...prev, { key, x: e.clientX, y: e.clientY, released: false }]);
    };

    const onMove = (e: PointerEvent) => {
      const key = active.get(e.pointerId);
      if (key === undefined) return;
      setRings((prev) =>
        prev.map((r) => (r.key === key ? { ...r, x: e.clientX, y: e.clientY } : r)),
      );
    };

    const onUp = (e: PointerEvent) => {
      const key = active.get(e.pointerId);
      if (key === undefined) return;
      active.delete(e.pointerId);
      setRings((prev) => prev.map((r) => (r.key === key ? { ...r, released: true } : r)));
      timers.push(
        window.setTimeout(() => {
          setRings((prev) => prev.filter((r) => r.key !== key));
        }, FADE_MS),
      );
    };

    window.addEventListener('pointerdown', onDown, true);
    window.addEventListener('pointermove', onMove, true);
    window.addEventListener('pointerup', onUp, true);
    window.addEventListener('pointercancel', onUp, true);

    return () => {
      window.removeEventListener('pointerdown', onDown, true);
      window.removeEventListener('pointermove', onMove, true);
      window.removeEventListener('pointerup', onUp, true);
      window.removeEventListener('pointercancel', onUp, true);
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [enabled]);

  return (
    <>
      {rings.map((r) => (
        <div
          key={r.key}
          className={r.released ? 'touch-ring touch-ring--out' : 'touch-ring'}
          style={{ left: r.x, top: r.y }}
        />
      ))}
    </>
  );
}
