import { STYLE_FIELDS } from '../engine/textStyle';
import { TEXT_DEFAULTS } from '../engine/textProps';
import type { LayerField } from '../engine/layerFields';
import type { TextProps } from '../engine/textProps';
import { recordCommand, useEditorStore } from './editorStore';

/** Live change without history. */
export function previewTextProps(layerId: string, patch: Partial<TextProps>): void {
  useEditorStore.setState((s) => ({
    project: {
      ...s.project,
      layers: s.project.layers.map((l) =>
        l.id === layerId ? { ...l, textProps: { ...l.textProps, ...patch } } : l,
      ),
    },
  }));
}

const TEXT_FIELDS: LayerField[] = ['fontSize', 'spacing', 'dilate', 'marginLeft', 'marginTop', 'marginRight', 'marginBottom', ...STYLE_FIELDS];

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

/** Every text property and its keyframes go back to default; the text itself stays. */
export function resetText(layerId: string): void {
  const layer = useEditorStore.getState().project.layers.find((l) => l.id === layerId);
  if (!layer) return;
  const before = { textProps: layer.textProps, animation: layer.animation, expressions: layer.expressions };
  const animation = { ...layer.animation };
  const expressions = { ...layer.expressions };
  for (const field of TEXT_FIELDS) {
    delete animation[field];
    delete expressions[field];
  }
  const after = { textProps: { text: layer.textProps?.text ?? TEXT_DEFAULTS.text }, animation, expressions };
  const set = (patch: typeof before): void =>
    useEditorStore.setState((s) => ({
      project: {
        ...s.project,
        layers: s.project.layers.map((l) => (l.id === layerId ? { ...l, ...patch } : l)),
      },
    }));
  recordCommand('Reset Text', () => set(after), () => set(before));
}
