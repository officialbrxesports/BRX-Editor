import type { LayerEffect } from '../../project/project.types';

export type EffectParameter =
  | { key: string; label: string; type: 'number'; default: number; min?: number; max?: number; step?: number; decimals?: number }
  | { key: string; endKey: string; label: string; type: 'range'; default: [number, number]; min?: number; max?: number; step?: number; decimals?: number }
  | { key: string; label: string; type: 'color'; default: string }
  | { key: string; label: string; type: 'enum'; default: string; options: string[] }
  | { key: string; label: string; type: 'toggle'; default: boolean }
  | { key: string; label: string; type: 'group'; default: boolean; parameters: EffectParameter[] };

export type EffectDefinition = {
  name: string;
  parameters: EffectParameter[];
};

export const EFFECT_DEFINITIONS: Record<string, EffectDefinition> = {
  Glow: {
    name: 'Glow',
    parameters: [
      { key: 'Scattering', label: 'Scattering', type: 'number', default: 7, min: 0, max: 100, step: 0.01, decimals: 2 },
      { key: 'Threshold', endKey: 'Threshold Max', label: 'Threshold', type: 'range', default: [0.3, 1], min: 0, max: 1, step: 0.01, decimals: 2 },
      { key: 'Intensity', label: 'Intensity', type: 'number', default: 1, min: 0, max: 10, step: 0.1, decimals: 1 },
      { key: 'Glow Color', label: 'Glow Color', type: 'color', default: '#ffffff' },
      { key: 'Preserve Alpha', label: 'Preserve Alpha', type: 'toggle', default: false },
    ],
  },
  'Light Streak': {
    name: 'Light Streak',
    parameters: [
      { key: 'Threshold', label: 'Threshold', type: 'number', default: 0.15, min: 0, max: 1, step: 0.01, decimals: 2 },
      { key: 'Intensity', label: 'Intensity', type: 'number', default: 0.78, min: 0, max: 10, step: 0.01, decimals: 2 },
      { key: 'Blur', label: 'Blur', type: 'number', default: 0.31, min: 0, max: 100, step: 0.01, decimals: 2 },
      { key: 'Stretch', label: 'Stretch', type: 'number', default: 0.93, min: 0, max: 12, step: 0.01, decimals: 2 },
      { key: 'Tint', label: 'Tint', type: 'color', default: '#808080' },
    ],
  },
  'Glow Scan': {
    name: 'Glow Scan',
    parameters: [
      { key: 'Channel', label: 'Channel', type: 'enum', default: 'Luminance', options: ['Luminance', 'Red', 'Green', 'Blue', 'Alpha'] },
      { key: 'Threshold', label: 'Threshold', type: 'number', default: 0.10, min: 0, max: 1, step: 0.01, decimals: 2 },
      { key: 'Radius', label: 'Radius', type: 'number', default: 1.17, min: 0, max: 100, step: 0.01, decimals: 2 },
      { key: 'Scattering', label: 'Scattering', type: 'number', default: 7.94, min: 0, max: 100, step: 0.01, decimals: 2 },
      { key: 'Intensity', label: 'Intensity', type: 'number', default: 0.1, min: 0, max: 10, step: 0.1, decimals: 1 },
      { key: 'Glow Color', label: 'Glow Color', type: 'color', default: '#ffffff' },
      { key: 'Blend Mode', label: 'Blend Mode', type: 'enum', default: 'Solid Color', options: ['Solid Color', 'Normal', 'Add', 'Screen', 'Overlay'] },
      { key: 'Smooth Enabled', label: 'Smooth', type: 'group', default: true, parameters: [
        { key: 'Smooth', label: 'Smooth', type: 'toggle', default: true },
        { key: 'Smoothness', label: 'Smoothness', type: 'number', default: 0.5, min: 0, max: 1, step: 0.01, decimals: 2 },
        { key: 'Power', label: 'Power', type: 'number', default: 5, min: 0, max: 20, step: 0.1, decimals: 1 },
      ] },
    ],
  },
};

export function getDefaultEffectProperties(name: string): Record<string, number | boolean | string> {
  const result: Record<string, number | boolean | string> = {};
  const definition = EFFECT_DEFINITIONS[name];
  if (!definition) return result;
  const addParameterDefaults = (parameters: EffectParameter[]) => {
    for (const parameter of parameters) {
      if (parameter.type === 'group') {
        result[parameter.key] = parameter.default;
        addParameterDefaults(parameter.parameters);
      } else if (parameter.type === 'range') {
        result[parameter.key] = parameter.default[0];
        result[parameter.endKey] = parameter.default[1];
      } else {
        result[parameter.key] = parameter.default;
      }
    }
  };
  addParameterDefaults(definition.parameters);
  return result;
}

export function migrateEffect(effect: LayerEffect): LayerEffect {
  return {
    ...effect,
    properties: { ...getDefaultEffectProperties(effect.name), ...effect.properties },
  };
}
