import { useEffect, useRef } from 'react';
import type { PointerEvent, RefObject } from 'react';
import { useEditorStore } from '../../../store/editorStore';
import { useSettingsStore } from '../../../store/settingsStore';
import { useTimeStore } from '../../../store/timeStore';
import { useTimeline } from '../../../store/timelineStore';
import { seek, zoomTo } from './points';

/** Scrubbing with inertia, pinch and wheel on the ruler and the empty parts of the rows. */
export function useScrub(area: RefObject<HTMLDivElement | null>, onSnap: (snapped: boolean) => void) {
  const pointers = useRef(new Map<number, number>());
  const start = useRef({ x: 0, time: 0, lastX: 0, lastT: 0, speed: 0, span: 0, pps: 0 });
  const frame = useRef(0);

  const go = (time: number) => {
    const { bookmarks = [] } = useEditorStore.getState().project;
    const reach = 6 / useTimeline.getState().pps;
    const near = useSettingsStore.getState().snap ? bookmarks.find((b) => Math.abs(b - time) < reach) : undefined;
    onSnap(near !== undefined);
    seek(near ?? time);
  };

  useEffect(() => {
    const element = area.current;
    if (!element) return;
    const wheel = (e: WheelEvent) => {
      const { pps } = useTimeline.getState();
      if (e.ctrlKey) {
        e.preventDefault();
        zoomTo(pps * (e.deltaY > 0 ? 1 / 1.15 : 1.15), element.clientWidth);
      } else if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey) {
        e.preventDefault();
        useTimeStore.getState().pause();
        go(useTimeStore.getState().time + (e.deltaX || e.deltaY) / pps);
      }
    };
    element.addEventListener('wheel', wheel, { passive: false });
    return () => {
      element.removeEventListener('wheel', wheel);
      cancelAnimationFrame(frame.current);
    };
  });

  const span = () => {
    const [a, b] = [...pointers.current.values()];
    return Math.max(20, Math.abs(a - b));
  };

  const end = (e: PointerEvent) => {
    if (!pointers.current.delete(e.pointerId) || pointers.current.size > 0) return;
    let speed = start.current.speed;
    if (e.timeStamp - start.current.lastT > 80 || Math.abs(speed) < 0.2) return;
    let last = performance.now();
    const glide = (now: number) => {
      const dt = now - last;
      last = now;
      go(useTimeStore.getState().time - (speed * dt) / useTimeline.getState().pps);
      speed *= Math.pow(0.995, dt);
      if (Math.abs(speed) > 0.05) frame.current = requestAnimationFrame(glide);
    };
    frame.current = requestAnimationFrame(glide);
  };

  return {
    onPointerDown: (e: PointerEvent) => {
      cancelAnimationFrame(frame.current);
      if ((e.target as Element).closest('button, .tld-clip')) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      useTimeStore.getState().pause();
      pointers.current.set(e.pointerId, e.clientX);
      const s = start.current;
      Object.assign(s, { x: e.clientX, lastX: e.clientX, lastT: e.timeStamp, speed: 0, time: useTimeStore.getState().time });
      if (pointers.current.size === 2) Object.assign(s, { span: span(), pps: useTimeline.getState().pps });
    },
    onPointerMove: (e: PointerEvent) => {
      if (!pointers.current.has(e.pointerId)) return;
      pointers.current.set(e.pointerId, e.clientX);
      const s = start.current;
      if (pointers.current.size > 1) {
        zoomTo((s.pps * span()) / s.span, area.current?.clientWidth ?? 300);
        return;
      }
      s.speed = (e.clientX - s.lastX) / Math.max(1, e.timeStamp - s.lastT);
      s.lastX = e.clientX;
      s.lastT = e.timeStamp;
      go(s.time - (e.clientX - s.x) / useTimeline.getState().pps);
    },
    onPointerUp: end,
    onPointerCancel: end,
  };
}
