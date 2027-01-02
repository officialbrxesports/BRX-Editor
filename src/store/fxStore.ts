import { create } from 'zustand';
import { fxField, newEffect, patchFx } from '../engine/fx';
import type { Effect } from '../engine/fx';
import { defOf } from '../engine/fxCatalog';
import type { Animation } from '../engine/layerFields';
import type { Layer } from '../engine/layers';
import { ROW_DEFS } from '../engine/propertyRows';
import { FIELD_SPECS } from '../screens/editor/fieldSpecs';
import { useEditorStore } from './editorStore';
import { editLayer } from './layerEdit';

const RECENT = 'brx-recent-effects';

function loadRecent(): string[] {
  try {
    return (JSON.parse(localStorage.getItem(RECENT) ?? '[]') as string[]).filter((t) => defOf(t));
  } catch {
    return [];
  }
}

/** `page`: null = closed, 'root' = categories, else a category. */
export const useNewProperty = create<{ page: string | null; recent: string[]; added: string | null }>(() => ({
  page: null,
  recent: loadRecent(),
  added: null,
}));

/** Lets DragValue, property menu, Curve and Expression editors work with effect numbers. */
export function registerEffects(effects: readonly Effect[]): void {
  for (const e of effects) {
    for (const p of defOf(e.type)?.numbers ?? []) {
      const field = fxField(e.id, p.key);
      FIELD_SPECS[field] = {
        labelKey: 'propNumber',
        axis: '',
        history: p.label,
        step: p.step,
        decimals: p.max - p.min > 50 ? 0 : 2,
        min: p.min,
        max: p.max,
      };
      ROW_DEFS[field] = {
        fields: [field],
        reset: (l) => patchFx(l, e.id, { [p.key]: p.def }),
      };
    }
  }
}

// Every effect that appears in the project is registered.
useEditorStore.subscribe((s, before) => {
  if (s.project.layers !== before.project.layers) {
    s.project.layers.forEach((l) => registerEffects(l.effects ?? []));
  }
});

const selected = (): Layer | undefined => {
  const { project, selectedId } = useEditorStore.getState();
  return project.layers.find((l) => l.id === selectedId);
};

export function addEffect(type: string): void {
  const layer = selected();
  if (!layer) return;
  const effect = newEffect(type);
  registerEffects([effect]);
  editLayer('Add Effect', layer.id, { effects: [...(layer.effects ?? []), effect] });
  const recent = [type, ...useNewProperty.getState().recent.filter((t) => t !== type)].slice(0, 12);
  try {
    localStorage.setItem(RECENT, JSON.stringify(recent));
  } catch {
    // Storage is full or blocked: the list just is not remembered.
  }
  useNewProperty.setState({ page: null, recent, added: effect.id });
}

let clipboard: { effects: Effect[]; animation: Animation } = { effects: [], animation: {} };

export function copyEffects(layer: Layer, only?: string): void {
  clipboard = {
    effects: (layer.effects ?? []).filter((e) => !only || e.id === only),
    animation: layer.animation,
  };
}

export const canPaste = (): boolean => clipboard.effects.length > 0;

/** Appends copies with new ids, keyframes included. */
export function pasteEffects(layer: Layer): void {
  const animation = { ...layer.animation };
  const effects = clipboard.effects.map((source) => {
    const effect = { ...newEffect(source.type), enabled: source.enabled, values: { ...source.values } };
    for (const p of defOf(source.type)?.numbers ?? []) {
      const keys = clipboard.animation[fxField(source.id, p.key)];
      if (keys) animation[fxField(effect.id, p.key)] = keys;
    }
    return effect;
  });
  registerEffects(effects);
  editLayer('Paste Effects', layer.id, { effects: [...(layer.effects ?? []), ...effects], animation });
}

export function removeEffect(layer: Layer, id: string): void {
  const animation = Object.fromEntries(
    Object.entries(layer.animation).filter(([field]) => !field.startsWith(`fx.${id}.`)),
  ) as Animation;
  editLayer('Delete Effect', layer.id, { effects: (layer.effects ?? []).filter((e) => e.id !== id), animation });
}