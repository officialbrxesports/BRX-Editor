import { describe, expect, it, vi } from 'vitest';

import type {
  AnimatedPropertyName,
  EditorLayerProperties,
  Keyframe,
  LayerAnimation,
} from '../project/project.types';
import {
  deletePropertyKeyframes,
  formatRotation,
  getScaleChange,
  getStopwatchArm,
  isPropertyAnimated,
  setPivot,
} from './transformProperties';

const layer: EditorLayerProperties = {
  id: 'layer-1',
  name: 'Layer',
  type: 'solid',
  x: 960,
  y: 540,
  width: 1920,
  height: 1080,
  rotation: 0,
  opacity: 100,
};

const names: AnimatedPropertyName[] = [
  'positionX',
  'positionY',
  'scaleX',
  'scaleY',
  'rotation',
  'opacity',
  'anchorX',
  'anchorY',
];

function keyframe(id: string, time: number): Keyframe {
  return { id, time, value: 1, interpolation: 'linear' };
}

function makeAnimation(
  keyframes: Partial<Record<AnimatedPropertyName, Keyframe[]>>,
): LayerAnimation {
  return {
    layerId: 'layer-1',
    properties: Object.fromEntries(
      names.map((name) => [name, { name, keyframes: keyframes[name] ?? [] }]),
    ) as LayerAnimation['properties'],
  };
}

describe('isPropertyAnimated', () => {
  it('is true only when a real keyframe exists', () => {
    const animation = makeAnimation({ positionX: [keyframe('k1', 1)] });

    expect(isPropertyAnimated(animation, ['positionX', 'positionY'])).toBe(true);
    expect(isPropertyAnimated(animation, ['opacity'])).toBe(false);
    expect(isPropertyAnimated(undefined, ['positionX'])).toBe(false);
  });
});

describe('getStopwatchArm', () => {
  it('writes the current position for the keyframe', () => {
    expect(getStopwatchArm('Position', layer)).toEqual({
      updates: { x: 960, y: 540 },
      keyframeProperties: ['positionX', 'positionY'],
    });
  });

  it('uses the layer centre when the anchor is not set', () => {
    expect(getStopwatchArm('Anchor Point', layer).updates).toEqual({
      anchorX: 960,
      anchorY: 540,
    });
  });

  it('defaults scale to 100', () => {
    expect(getStopwatchArm('Scale', layer).updates).toEqual({
      scaleX: 100,
      scaleY: 100,
    });
  });

  it('does nothing for an unknown label', () => {
    expect(getStopwatchArm('Nope', layer)).toEqual({
      updates: {},
      keyframeProperties: [],
    });
  });
});

describe('setPivot', () => {
  it.each([
    { rotation: 0, scaleX: 100, scaleY: 100 },
    { rotation: 37, scaleX: 180, scaleY: 65 },
  ])('keeps rendered corners stationary at rotation $rotation', (transform) => {
    const source = { ...layer, anchorX: 210, anchorY: 90, ...transform };
    const updated = setPivot(source, 330, 145);
    const angle = source.rotation * Math.PI / 180;
    const corner = { x: 80, y: 30 };
    const rendered = (item: EditorLayerProperties) => {
      const dx = (corner.x - (item.anchorX ?? item.width / 2)) * ((item.scaleX ?? 100) / 100);
      const dy = (corner.y - (item.anchorY ?? item.height / 2)) * ((item.scaleY ?? 100) / 100);
      return { x: item.x + dx * Math.cos(angle) - dy * Math.sin(angle), y: item.y + dx * Math.sin(angle) + dy * Math.cos(angle) };
    };
    expect(rendered({ ...source, ...updated }).x).toBeCloseTo(rendered(source).x, 6);
    expect(rendered({ ...source, ...updated }).y).toBeCloseTo(rendered(source).y, 6);
  });
});

describe('getScaleChange', () => {
  it('keeps proportions when linked', () => {
    const wide = { ...layer, scaleX: 100, scaleY: 50 };
    const change = getScaleChange('scaleX', 200, wide, true, false);

    expect(change.updates).toEqual({ scaleX: 200, scaleY: 100 });
    expect(change.keyframeProperties).toBeUndefined();
  });

  it('changes one axis when not linked', () => {
    const change = getScaleChange('scaleY', 80, layer, false, true);

    expect(change.updates).toEqual({ scaleY: 80 });
    expect(change.keyframeProperties).toEqual(['scaleY']);
  });

  it('writes both keyframes when linked and animated', () => {
    const change = getScaleChange('scaleX', 120, layer, true, true);

    expect(change.keyframeProperties).toEqual(['scaleX', 'scaleY']);
  });

  it('does not divide by zero', () => {
    const flat = { ...layer, scaleX: 0, scaleY: 40 };

    expect(getScaleChange('scaleX', 30, flat, true, false).updates).toEqual({
      scaleX: 30,
      scaleY: 30,
    });
  });

  it('keeps proportions when the linked scale is negative', () => {
    const mirrored = { ...layer, scaleX: -100, scaleY: 50 };

    expect(getScaleChange('scaleX', -200, mirrored, true, false).updates).toEqual({
      scaleX: -200,
      scaleY: 100,
    });
  });
});

describe('formatRotation', () => {
  it('shows turns and degrees', () => {
    expect(formatRotation(0)).toBe('0x+0.0°');
    expect(formatRotation(370)).toBe('1x+10.0°');
  });
});

describe('negative rotation values', () => {
  it('keeps negative turns and degrees in the displayed value', () => {
    expect(formatRotation(-10).startsWith('0x-10.0')).toBe(true);
    expect(formatRotation(-370).startsWith('-1x-10.0')).toBe(true);
  });
});

describe('deletePropertyKeyframes', () => {
  it('takes one undo snapshot and deletes without extra history', () => {
    const animation = makeAnimation({
      positionX: [keyframe('k1', 0), keyframe('k2', 1)],
      positionY: [keyframe('k3', 0)],
    });
    const beginEdit = vi.fn(() => () => undefined);
    const deleteKeyframe = vi.fn();

    deletePropertyKeyframes(
      'layer-1',
      animation,
      ['positionX', 'positionY'],
      beginEdit,
      deleteKeyframe,
    );

    expect(beginEdit).toHaveBeenCalledTimes(1);
    expect(deleteKeyframe).toHaveBeenCalledTimes(3);
    expect(deleteKeyframe).toHaveBeenCalledWith('layer-1', 'positionX', 'k1', false);
    expect(deleteKeyframe).toHaveBeenCalledWith('layer-1', 'positionY', 'k3', false);
  });

  it('does nothing when there are no keyframes', () => {
    const beginEdit = vi.fn(() => () => undefined);
    const deleteKeyframe = vi.fn();

    deletePropertyKeyframes('layer-1', makeAnimation({}), ['opacity'], beginEdit, deleteKeyframe);

    expect(beginEdit).not.toHaveBeenCalled();
    expect(deleteKeyframe).not.toHaveBeenCalled();
  });
});
