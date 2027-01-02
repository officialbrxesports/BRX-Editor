import { createId } from './ids';
import { defOf } from './fxCatalog';
import type { Layer } from './layers';

export interface Effect {
  id: string;
  type: string;
  enabled: boolean;
  /** Numbers, colours and choices by parameter key; missing = the default. */
  values: Record<string, number | string>;
}

export type FxField = `fx.${string}`;

export const isFxField = (field: string): field is FxField => field.startsWith('fx.');
export const fxField = (id: string, key: string): FxField => `fx.${id}.${key}`;

export const newEffect = (type: string): Effect => ({ id: createId(), type, enabled: true, values: {} });

/** The keyframable fields of the layer's effects. */
export const fxFields = (layer: Layer): FxField[] =>
  (layer.effects ?? []).flatMap((e) => (defOf(e.type)?.numbers ?? []).map((p) => fxField(e.id, p.key)));

export function valueOf(effect: Effect, key: string): number | string {
  const def = defOf(effect.type);
  return (
    effect.values[key] ??
    def?.numbers.find((p) => p.key === key)?.def ??
    def?.colors?.find((c) => c[0] === key)?.[2] ??
    def?.choices?.find((c) => c[0] === key)?.[2][0] ??
    0
  );
}

export function readFx(layer: Layer, field: FxField): number {
  const [, id, key] = field.split('.');
  const effect = layer.effects?.find((e) => e.id === id);
  return effect ? Number(valueOf(effect, key)) : 0;
}

export function patchFx(layer: Layer, id: string, values: Effect['values']): Partial<Layer> {
  return {
    effects: (layer.effects ?? []).map((e) => (e.id === id ? { ...e, values: { ...e.values, ...values } } : e)),
  };
}