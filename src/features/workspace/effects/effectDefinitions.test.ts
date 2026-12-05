import { describe, expect, it } from 'vitest';

import type { LayerEffect } from '../../project/project.types';
import { EFFECT_DEFINITIONS, getDefaultEffectProperties, migrateEffect } from './effectDefinitions';

describe('effect definitions', () => {
  it('keeps the requested precision and defaults for supported effects', () => {
    expect(getDefaultEffectProperties('Glow')).toMatchObject({
      Scattering: 7,
      Threshold: 0.3,
      'Threshold Max': 1,
      Intensity: 1,
      'Glow Color': '#ffffff',
      'Preserve Alpha': false,
    });
    expect(getDefaultEffectProperties('Light Streak')).toMatchObject({
      Threshold: 0.15,
      Intensity: 0.78,
      Blur: 0.31,
      Stretch: 0.93,
      Tint: '#808080',
    });
    expect(getDefaultEffectProperties('Glow Scan')).toMatchObject({
      Channel: 'Luminance',
      Threshold: 0.1,
      Radius: 1.17,
      Scattering: 7.94,
      Intensity: 0.1,
      'Glow Color': '#ffffff',
      'Blend Mode': 'Solid Color',
      'Smooth Enabled': true,
      Smooth: true,
      Smoothness: 0.5,
      Power: 5,
    });
    expect(EFFECT_DEFINITIONS['Glow Scan'].parameters.find((parameter) => parameter.key === 'Intensity')).toMatchObject({
      decimals: 1,
      step: 0.1,
    });
  });

  it('adds missing schema defaults to legacy effects without replacing saved values', () => {
    const legacyEffect: LayerEffect = {
      id: 'legacy-glow',
      name: 'Glow',
      enabled: true,
      properties: { Scattering: 7.123456, Threshold: 0.42 },
    };

    expect(migrateEffect(legacyEffect).properties).toMatchObject({
      Scattering: 7.123456,
      Threshold: 0.42,
      'Threshold Max': 1,
      'Glow Color': '#ffffff',
    });
  });

  it('leaves unknown effect properties intact', () => {
    const effect: LayerEffect = {
      id: 'unknown',
      name: 'Unknown',
      enabled: true,
      properties: { amount: 0.123456, mode: 'custom' },
    };

    expect(migrateEffect(effect).properties).toEqual(effect.properties);
  });
});
