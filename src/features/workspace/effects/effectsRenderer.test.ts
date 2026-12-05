import { describe, expect, it, vi } from 'vitest';

import type { EditorLayerProperties } from '../../project/project.types';
import { getGlowMask, getLightStreakScale, renderLayerEffects } from './effectsRenderer';

function createLayer(overrides: Partial<EditorLayerProperties> = {}): EditorLayerProperties {
  return {
    id: 'glow-test',
    name: 'Glow test',
    type: 'solid',
    x: 0,
    y: 0,
    width: 100,
    height: 100,
    rotation: 0,
    opacity: 100,
    ...overrides,
  };
}

describe('Glow rendering helpers', () => {
  it('ramps the bright-pass mask across the threshold range', () => {
    expect(getGlowMask(0.15, [0.3, 1])).toBe(0);
    expect(getGlowMask(0.65, [0.3, 1])).toBeCloseTo(0.5);
    expect(getGlowMask(1, [0.3, 1])).toBe(1);
  });

  it('maps streak stretch to a visible horizontal multiplier', () => {
    expect(getLightStreakScale(0)).toBe(1);
    expect(getLightStreakScale(0.93)).toBeCloseTo(1.8525);
    expect(getLightStreakScale(12)).toBe(12);
  });

  it('does not allocate or draw a buffer when no effect is enabled', () => {
    const drawSource = vi.fn();
    const layer = createLayer({
      effects: [{
        id: 'glow',
        name: 'Glow',
        enabled: false,
        properties: {},
      }],
    });

    expect(renderLayerEffects(layer, 0, 30, drawSource)).toBeUndefined();
    expect(drawSource).not.toHaveBeenCalled();
  });

  it('honors the layer-wide effects switch', () => {
    const drawSource = vi.fn();
    const layer = createLayer({
      effectsEnabled: false,
      effects: [{
        id: 'glow',
        name: 'Glow',
        enabled: true,
        properties: {},
      }],
    });

    expect(renderLayerEffects(layer, 0, 30, drawSource)).toBeUndefined();
    expect(drawSource).not.toHaveBeenCalled();
  });
});
