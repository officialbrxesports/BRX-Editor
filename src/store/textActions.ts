import type { TextProps } from '../engine/textProps';
import { recordCommand, useEditorStore } from './editorStore';

export function setTextProps(layerId: string, patch: Partial<TextProps>): void {
  const layer = useEditorStore.getState().project.layers.find((l) => l.id === layerId);
  if (!layer) return;
  const before = layer.textProps;
  const set = (textProps: Partial<TextProps> | undefined): void =>
    useEditorStore.setState((s) => ({
      project: {
        ...s.project,
        layers: s.project.layers.map((l) => (l.id === layerId ? { ...l, textProps } : l)),
      },
    }));
  recordCommand('Text', () => set({ ...before, ...patch }), () => set(before));
}
