import { beatTimes } from '../../../engine/beatEffects';
import { keyframeTimes } from '../../../engine/timeline';
import { useEditorStore } from '../../../store/editorStore';
import { useTimeStore } from '../../../store/timeStore';
import { useTimeline } from '../../../store/timelineStore';

export const ROW = 44;

export function seek(time: number): void {
  useTimeStore.getState().seek(time, useEditorStore.getState().project.duration);
}

/** Previous or next marker, keyframe or beat; the project's start or end when there is none. */
export function jump(direction: -1 | 1): void {
  const { project } = useEditorStore.getState();
  const now = useTimeStore.getState().time;
  const times = [
    ...keyframeTimes(project),
    ...(project.bookmarks ?? []),
    ...project.layers.flatMap((l) => beatTimes(l).map((b) => b.time)),
  ].filter((v) => (v - now) * direction > 1e-4);
  useTimeStore.getState().pause();
  if (times.length === 0) seek(direction < 0 ? 0 : project.duration);
  else seek(direction < 0 ? Math.max(...times) : Math.min(...times));
}

export function togglePlay(): void {
  const clock = useTimeStore.getState();
  if (clock.playing) return clock.pause();
  if (clock.time >= useEditorStore.getState().project.duration - 1e-6) seek(0);
  clock.play();
}

/** Zoom limits: one frame is at most 4 px; the whole project at least fills the width. */
export function zoomTo(pps: number, width: number): void {
  const { fps, duration } = useEditorStore.getState().project;
  const min = Math.min(width / duration, fps * 4);
  useTimeline.setState({ pps: Math.min(fps * 4, Math.max(min, pps)), beforeFit: null });
}

export function fit(width: number): void {
  const { beforeFit, pps } = useTimeline.getState();
  if (beforeFit !== null) return useTimeline.setState({ pps: beforeFit, beforeFit: null });
  const { duration } = useEditorStore.getState().project;
  // Half the width: the playhead is in the middle, so the start and end both show from there.
  useTimeline.setState({ pps: width / 2 / duration, beforeFit: pps });
}
