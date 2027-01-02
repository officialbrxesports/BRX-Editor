import { patchFx, valueOf } from '../engine/fx';
import type { Layer } from '../engine/layers';
import { parseColorPage, patchShape, shapeOf } from '../engine/shapes';
import { textOf } from '../engine/textProps';
import { useEditorStore } from './editorStore';
import { editLayer } from './layerEdit';
import { previewTextProps, setTextProps } from './textActions';

type TextColor = 'color' | 'gradStart' | 'gradEnd' | 'olColor' | 'glColor' | 'shColor' | 'bvSpecColor';

const layerById = (id: string) => useEditorStore.getState().project.layers.find((l) => l.id === id);

function fxColor(layer: Layer, key: string): { id: string; param: string; value: string } | null {
  const [kind, id, param] = key.split('.');
  const effect = kind === 'fxcolor' ? layer.effects?.find((e) => e.id === id) : undefined;
  return effect ? { id, param, value: String(valueOf(effect, param)) } : null;
}

export function colorOf(layer: Layer, key: string): string {
  const fx = fxColor(layer, key);
  if (fx) return fx.value;
  const shape = parseColorPage(key);
  return shape ? shapeOf(layer, shape.index)[shape.key] : textOf(layer)[key as TextColor];
}

/** Live change without history. */
export function paintColor(id: string, key: string, value: string): void {
  const target = layerById(id);
  const fx = target && fxColor(target, key);
  if (target && fx) {
    const patch = patchFx(target, fx.id, { [fx.param]: value });
    useEditorStore.setState((s) => ({
      project: { ...s.project, layers: s.project.layers.map((l) => (l.id === id ? { ...l, ...patch } : l)) },
    }));
    return;
  }
  const shape = parseColorPage(key);
  const layer = layerById(id);
  if (!shape) previewTextProps(id, { [key]: value });
  else if (layer) {
    const patch = patchShape(layer, shape.index, { [shape.key]: value });
    useEditorStore.setState((s) => ({
      project: { ...s.project, layers: s.project.layers.map((l) => (l.id === id ? { ...l, ...patch } : l)) },
    }));
  }
}

export function commitColor(id: string, key: string, value: string): void {
  const target = layerById(id);
  const fx = target && fxColor(target, key);
  if (target && fx) {
    editLayer('Color', id, patchFx(target, fx.id, { [fx.param]: value }));
    return;
  }
  const shape = parseColorPage(key);
  const layer = layerById(id);
  if (!shape) setTextProps(id, { [key]: value });
  else if (layer) editLayer('Color', id, patchShape(layer, shape.index, { [shape.key]: value }));
}