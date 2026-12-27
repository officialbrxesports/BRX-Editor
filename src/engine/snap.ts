import { beatTimes } from './beatEffects';
import { rowKeyframeTimes } from './animation';
import { LAYER_FIELDS } from './layerFields';
import type { Project } from './project';

/** Times that dragging sticks to. `skip` = the layer being dragged. */
export function snapPoints(project: Project, skip: string | null): number[] {
  return [
    ...(project.bookmarks ?? []),
    ...project.layers
      .filter((l) => l.id !== skip)
      .flatMap((l) => [
        l.start,
        l.start + l.duration,
        ...rowKeyframeTimes(l, LAYER_FIELDS),
        ...beatTimes(l).map((b) => b.time),
      ]),
  ];
}

/** How far to move so that one of `edges` lands on a point closer than `reach`. */
export function snapOffset(edges: readonly number[], points: readonly number[], reach: number): number {
  let best = 0;
  let distance = reach;
  for (const edge of edges) {
    for (const point of points) {
      if (Math.abs(point - edge) < distance) {
        distance = Math.abs(point - edge);
        best = point - edge;
      }
    }
  }
  return best;
}
