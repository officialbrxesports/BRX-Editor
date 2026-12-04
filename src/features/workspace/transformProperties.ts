import type {
  AnimatedPropertyName,
  EditorLayerProperties,
  LayerAnimation,
} from '../project/project.types';

// Shared by the timeline rows and the Properties panel, so both places
// behave exactly the same for the five Transform properties
// (Anchor Point, Position, Scale, Rotation, Opacity).

export type StopwatchArm = {
  /** Current values, written back so the first keyframe holds them. */
  updates: Partial<EditorLayerProperties>;
  /** The animated properties that get a keyframe at the playhead. */
  keyframeProperties: AnimatedPropertyName[];
};

export type ScaleChange = {
  updates: Partial<EditorLayerProperties>;
  keyframeProperties: AnimatedPropertyName[] | undefined;
};

export const KEYFRAME_GROUPS: Record<string, AnimatedPropertyName[]> = {
  position: ['positionX', 'positionY'],
  scale: ['scaleX', 'scaleY'],
  pivot: ['anchorX', 'anchorY'],
  rotation: ['rotation'],
  opacity: ['opacity'],
};

export function getKeyframeGroup(propertyName: AnimatedPropertyName): string {
  return Object.entries(KEYFRAME_GROUPS).find(([, names]) => names.includes(propertyName))?.[0]
    ?? propertyName;
}

export function getGroupKeyframesAt(
  animation: LayerAnimation | undefined,
  group: string,
  frame: number,
  fps: number,
): Array<{ propertyName: AnimatedPropertyName; keyframeId: string }> {
  const names = KEYFRAME_GROUPS[group] ?? [];
  return names.flatMap((propertyName) =>
    (animation?.properties[propertyName]?.keyframes ?? [])
      .filter((keyframe) => Math.round(keyframe.time * fps) === frame)
      .map((keyframe) => ({ propertyName, keyframeId: keyframe.id })),
  );
}

/** Keep rendered pixels fixed while moving the layer's local pivot. */
export function setPivot(
  layer: EditorLayerProperties,
  anchorX: number,
  anchorY: number,
): Partial<EditorLayerProperties> {
  const oldX = layer.anchorX ?? layer.width / 2;
  const oldY = layer.anchorY ?? layer.height / 2;
  const dx = (anchorX - oldX) * ((layer.scaleX ?? 100) / 100);
  const dy = (anchorY - oldY) * ((layer.scaleY ?? 100) / 100);
  const radians = (layer.rotation * Math.PI) / 180;

  return {
    anchorX,
    anchorY,
    x: layer.x + dx * Math.cos(radians) - dy * Math.sin(radians),
    y: layer.y + dx * Math.sin(radians) + dy * Math.cos(radians),
  };
}

type DeleteKeyframe = (
  layerId: string,
  propertyName: AnimatedPropertyName,
  keyframeId: string,
  recordHistory?: boolean,
) => void;

/** A property counts as animated when it has at least one real keyframe. */
export function isPropertyAnimated(
  animation: LayerAnimation | undefined,
  propertyNames: AnimatedPropertyName[],
): boolean {
  return propertyNames.some(
    (name) => (animation?.properties[name]?.keyframes.length ?? 0) > 0,
  );
}

/** What turning a stopwatch ON writes at the playhead. */
export function getStopwatchArm(
  label: string,
  layer: EditorLayerProperties,
): StopwatchArm {
  switch (label) {
    case 'Anchor Point':
    case 'Pivot':
      return {
        updates: {
          anchorX: layer.anchorX ?? layer.width / 2,
          anchorY: layer.anchorY ?? layer.height / 2,
        },
        keyframeProperties: ['anchorX', 'anchorY'],
      };
    case 'Position':
      return {
        updates: { x: layer.x, y: layer.y },
        keyframeProperties: ['positionX', 'positionY'],
      };
    case 'Scale':
      return {
        updates: {
          scaleX: layer.scaleX ?? 100,
          scaleY: layer.scaleY ?? 100,
        },
        keyframeProperties: ['scaleX', 'scaleY'],
      };
    case 'Rotation':
      return {
        updates: { rotation: layer.rotation },
        keyframeProperties: ['rotation'],
      };
    case 'Opacity':
      return {
        updates: { opacity: layer.opacity },
        keyframeProperties: ['opacity'],
      };
    default:
      return { updates: {}, keyframeProperties: [] };
  }
}

/** Turning a stopwatch OFF deletes keyframes, so it always asks first. */
export function confirmDeleteKeyframes(label: string): boolean {
  return window.confirm(`Delete all ${label} keyframes?`);
}

/**
 * Scale change for one axis. With the chain on, the other axis keeps the
 * same proportion. Keyframes are only written for animated properties.
 */
export function getScaleChange(
  axis: 'scaleX' | 'scaleY',
  next: number,
  layer: EditorLayerProperties,
  linked: boolean,
  animated: boolean,
): ScaleChange {
  const own = layer[axis] ?? 100;
  const updates: Partial<EditorLayerProperties> =
    axis === 'scaleX' ? { scaleX: next } : { scaleY: next };

  if (linked) {
    if (axis === 'scaleX') {
      updates.scaleY = own === 0 ? next : ((layer.scaleY ?? 100) * next) / own;
    } else {
      updates.scaleX = own === 0 ? next : ((layer.scaleX ?? 100) * next) / own;
    }
  }

  let keyframeProperties: AnimatedPropertyName[] | undefined;

  if (animated) {
    keyframeProperties = linked ? ['scaleX', 'scaleY'] : [axis];
  }

  return { updates, keyframeProperties };
}

/** Rotation as turns + degrees, e.g. 370 -> "1x+10.0°". */
export function formatRotation(value: number): string {
  return `${Math.trunc(value / 360)}x${value % 360 >= 0 ? '+' : ''}${(value % 360).toFixed(1)}°`;
}

/**
 * Deletes every keyframe of the given properties as ONE undo step.
 * (One snapshot first, then the deletes without history.)
 */
export function deletePropertyKeyframes(
  layerId: string,
  animation: LayerAnimation | undefined,
  propertyNames: AnimatedPropertyName[],
  beginEdit: () => () => void,
  deleteKeyframe: DeleteKeyframe,
): void {
  const targets = propertyNames.flatMap(
    (propertyName) =>
      animation?.properties[propertyName]?.keyframes.map((keyframe) => ({
        propertyName,
        keyframeId: keyframe.id,
      })) ?? [],
  );

  if (targets.length === 0) return;

  beginEdit();
  targets.forEach(({ propertyName, keyframeId }) =>
    deleteKeyframe(layerId, propertyName, keyframeId, false),
  );
}
