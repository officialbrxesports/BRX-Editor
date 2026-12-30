import type { Layer } from "./layers";

export const MAX_DEPTH = 8;

export const childrenOf = (
  layers: readonly Layer[],
  level: string | null,
): Layer[] => layers.filter((l) => (l.parentId ?? null) === level);

export function depthOf(layers: readonly Layer[], id: string | null): number {
  let depth = 0;
  for (let next = id; next !== null && depth <= MAX_DEPTH; depth += 1) {
    next = layers.find((l) => l.id === next)?.parentId ?? null;
  }
  return depth;
}

/** `id` and everything inside it. */
export function withDescendants(
  layers: readonly Layer[],
  ids: readonly string[],
): Set<string> {
  const out = new Set(ids);
  for (let pass = 0; pass <= MAX_DEPTH; pass += 1) {
    for (const l of layers)
      if (l.parentId && out.has(l.parentId)) out.add(l.id);
  }
  return out;
}

/** Reorders one level: `ids` is its new order; other levels keep their places. */
export function arrange(
  layers: readonly Layer[],
  level: string | null,
  ids: readonly string[],
): Layer[] {
  let next = 0;
  return layers.map((l) => {
    if ((l.parentId ?? null) !== level) return l;
    const id = ids[next++];
    return layers.find((o) => o.id === id) ?? l;
  });
}

/** Moves a layer by `delta` places among its siblings. */
export function shift(
  layers: readonly Layer[],
  id: string,
  delta: number,
): Layer[] {
  const level = layers.find((l) => l.id === id)?.parentId ?? null;
  const ids = childrenOf(layers, level).map((l) => l.id);
  const from = ids.indexOf(id);
  const to = Math.min(ids.length - 1, Math.max(0, from + delta));
  if (from < 0 || to === from) return layers as Layer[];
  ids.splice(to, 0, ...ids.splice(from, 1));
  return arrange(layers, level, ids);
}

/** A Group covers its children in time. Returns the same array when nothing changes. */
export function fitGroups(layers: Layer[]): Layer[] {
  let result = layers;
  for (let pass = 0; pass < MAX_DEPTH; pass += 1) {
    let changed = false;
    const next = result.map((group) => {
      if (group.kind !== "group") return group;
      const inside = childrenOf(result, group.id);
      if (inside.length === 0)
        return group.duration === 0
          ? group
          : ((changed = true), { ...group, duration: 0 });
      const start = Math.min(...inside.map((l) => l.start));
      const duration =
        Math.max(...inside.map((l) => l.start + l.duration)) - start;
      if (start === group.start && duration === group.duration) return group;
      changed = true;
      return { ...group, start, duration };
    });
    if (!changed) break;
    result = next;
  }
  return result;
}
