import { KEYFRAME_EPSILON } from './animation';
import { LAYER_FIELDS } from './layerFields';
import type { Project } from './project';

/** Rounds a time (seconds) to the nearest frame. */
export function snapToFrame(time: number, fps: number): number {
  return Math.round(time * fps) / fps;
}

/** Time of the frame after the one `time` is in. */
export function nextFrameTime(time: number, fps: number): number {
  return (Math.floor(time * fps + 1e-6) + 1) / fps;
}

/** Time of the frame before `time`. */
export function prevFrameTime(time: number, fps: number): number {
  return (Math.ceil(time * fps - 1e-6) - 1) / fps;
}

/** Times (seconds) of every keyframe of every layer, sorted. */
export function keyframeTimes(project: Project): number[] {
  const times: number[] = [];
  for (const layer of project.layers) {
    for (const field of LAYER_FIELDS) {
      for (const key of layer.animation[field] ?? []) {
        if (!times.some((t) => Math.abs(t - key.time) < KEYFRAME_EPSILON)) times.push(key.time);
      }
    }
  }
  return times.sort((a, b) => a - b);
}
