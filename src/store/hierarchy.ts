import { createLayer } from "../engine/layers";
import type { Layer } from "../engine/layers";
import { MAX_DEPTH, depthOf, fitGroups, withDescendants } from "../engine/tree";
import { t } from "../i18n";
import { recordCommand, useEditorStore } from "./editorStore";
import { useHierarchy } from "./levelStore";
import { useTimeStore } from "./timeStore";

export function setLayers(layers: Layer[]): void {
  useEditorStore.setState((s) => ({ project: { ...s.project, layers } }));
}

export function commitLayers(
  label: string,
  before: Layer[],
  after: Layer[],
): void {
  if (before === after) return;
  recordCommand(
    label,
    () => setLayers(after),
    () => setLayers(before),
  );
}

export function enterLevel(level: string | null): void {
  useHierarchy.setState({ level });
  useEditorStore.getState().selectLayer(null);
}

/** Removes the layers and what is inside them; links to them are reset. */
export function deleteLayers(ids: readonly string[]): void {
  const before = useEditorStore.getState().project.layers;
  const gone = withDescendants(before, ids);
  const after = before
    .filter((l) => !gone.has(l.id))
    .map((l) =>
      l.linkTo !== null && gone.has(l.linkTo) ? { ...l, linkTo: null } : l,
    );
  useEditorStore.getState().selectLayer(null);
  commitLayers("Delete Layer", before, after);
}

/** A new Group of the given layers (empty when none are given). */
export function groupLayers(ids: readonly string[]): void {
  const before = useEditorStore.getState().project.layers;
  const { level } = useHierarchy.getState();
  if (depthOf(before, level) >= MAX_DEPTH) return;
  const group = createLayer({
    kind: "group",
    name: t("menuGroup"),
    fillId: null,
    media: null,
  });
  group.parentId = level;
  group.start = useTimeStore.getState().time;
  group.duration = 0;
  const after = before.map((l) =>
    ids.includes(l.id) ? { ...l, parentId: group.id } : l,
  );
  const top = Math.max(
    ...ids.map((id) => before.findIndex((l) => l.id === id)),
    -1,
  );
  after.splice(top < 0 ? after.length : top + 1, 0, group);
  commitLayers("Group", before, fitGroups(after));
  useEditorStore.getState().selectLayer(group.id);
}

// Groups follow their children, and a level that no longer exists is left.
useEditorStore.subscribe(({ project }) => {
  const { level } = useHierarchy.getState();
  if (level !== null && !project.layers.some((l) => l.id === level)) {
    useHierarchy.setState({ level: null });
  }
  const layers = fitGroups(project.layers);
  if (layers !== project.layers) setLayers(layers);
});
