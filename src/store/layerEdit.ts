import type { Layer } from '../engine/layers';
import { recordCommand, useEditorStore } from './editorStore';

/** One undoable change of a layer's properties. */
export function editLayer(label: string, id: string, patch: Partial<Layer>): void {
  const layer = useEditorStore.getState().project.layers.find((l) => l.id === id);
  if (!layer) return;
  const before = Object.fromEntries(
    Object.keys(patch).map((k) => [k, layer[k as keyof Layer]]),
  ) as Partial<Layer>;
  const set = (values: Partial<Layer>) => () =>
    useEditorStore.setState((s) => ({
      project: {
        ...s.project,
        layers: s.project.layers.map((l) => (l.id === id ? { ...l, ...values } : l)),
      },
    }));
  recordCommand(label, set(patch), set(before));
}
