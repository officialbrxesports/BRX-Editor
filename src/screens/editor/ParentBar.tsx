import { t } from "../../i18n";
import { useEditorStore } from "../../store/editorStore";
import { useDrop } from "../../store/dropStore";
import { useHierarchy } from "../../store/levelStore";

/** Shown while dragging inside a group: dropping here moves the layer one level up. */
export function ParentBar() {
  const { dragging, target } = useDrop();
  const level = useHierarchy((s) => s.level);
  const layers = useEditorStore((s) => s.project.layers);
  if (!dragging || level === null) return null;
  const parent = layers.find(
    (l) => l.id === layers.find((o) => o.id === level)?.parentId,
  );
  return (
    <div
      className={target === "parent" ? "pbar is-on" : "pbar"}
      data-drop="parent"
    >
      <span className="pbar__strip" />
      <span className="pbar__text">{`${t("parentBar")}:${parent?.name ?? "Root"}`}</span>
    </div>
  );
}
