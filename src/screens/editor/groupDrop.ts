import { moveToLevel } from "../../engine/reparent";
import type { Layer } from "../../engine/layers";
import { useEditorStore } from "../../store/editorStore";
import { commitLayers, setLayers } from "../../store/hierarchy";
import { useDrop } from "../../store/dropStore";
import { useHierarchy } from "../../store/levelStore";
import { useTimeStore } from "../../store/timeStore";

/** Finds what is under the finger while layer `id` is dragged. True when it is a drop target. */
export function hoverDrop(x: number, y: number, id: string): boolean {
  let target: string | null = null;
  for (const element of document.elementsFromPoint(x, y)) {
    const node = element.closest<HTMLElement>("[data-drop]");
    if (node && node.dataset.drop !== id) {
      target = node.dataset.drop ?? null;
      break;
    }
  }
  useDrop.setState({ dragging: true, target });
  return target !== null;
}

/** Finishes a drag; returns true when the layer was moved to another level. */
export function finishDrop(id: string, before: Layer[]): boolean {
  const { target } = useDrop.getState();
  useDrop.setState({ dragging: false, target: null });
  if (target === null) return false;
  const { level } = useHierarchy.getState();
  const parent = before.find((l) => l.id === level)?.parentId ?? null;
  const { project, selectLayer } = useEditorStore.getState();
  const after = moveToLevel(
    before,
    id,
    target === "parent" ? parent : target,
    useTimeStore.getState().time,
    project,
  );
  setLayers(before);
  if (after === before) return false;
  commitLayers("Move to Group", before, after);
  selectLayer(null);
  return true;
}
