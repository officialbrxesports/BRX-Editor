import { useState } from 'react';
import {
  Diamond,
  FlipHorizontal,
  FlipVertical,
  Image,
  Layers3,
  Lock,
  Link2,
  Settings2,
  RotateCw,
  SlidersHorizontal,
  Unlock,
} from 'lucide-react';
import type { AnimatedPropertyName, EditorLayerProperties, Keyframe, LayerAnimation } from '../../project/project.types';
import { getProperties, type PropertyDefinition } from '../timeline-ae/TimelinePropertyData';
import { evaluateProperty, frameNumber } from '../animation';
import {
  formatRotation,
  getScaleChange,
  isPropertyAnimated,
  setPivot,
} from '../transformProperties';
import NumberScrubField from './NumberScrubField';
import './PropertiesExtras.css';
import { recordComponentRender } from './renderStats';


type PropertiesPanelProps = {
  selectedLayer?: EditorLayerProperties | null;
  /** Animation (keyframes) of the selected layer. */
  animation?: LayerAnimation;
  onChange?: (
    updates: Partial<EditorLayerProperties>,
  ) => void;
  onLiveChange?: (
    updates: Partial<EditorLayerProperties>,
    keyframeProperties?: AnimatedPropertyName[],
  ) => void;
  onBeginEdit?: () => () => void;
  onFlip?: (axis: 'horizontal' | 'vertical') => void;
  /** Deletes all keyframes of these properties (one undo step). */
  onDeleteKeyframes?: (propertyNames: AnimatedPropertyName[]) => void;
  onDeleteKeyframe?: (propertyName: AnimatedPropertyName, keyframeId: string) => void;
  onUpdateKeyframe?: (
    propertyName: AnimatedPropertyName,
    keyframeId: string,
    updates: Partial<Pick<Keyframe, 'time' | 'value' | 'interpolation' | 'easing'>>,
  ) => void;
  currentTime?: number;
  duration?: number;
  fps?: number;
  onSeekTime?: (time: number) => void;
  onResetTransform?: () => void;
  onResetProperty?: (propertyNames: AnimatedPropertyName[]) => void;
  onOpenGraphCanvas?: (propertyName: AnimatedPropertyName) => void;
};

const ANIMATION_FIELD: Record<AnimatedPropertyName, keyof EditorLayerProperties> = {
  positionX: 'x',
  positionY: 'y',
  scaleX: 'scaleX',
  scaleY: 'scaleY',
  rotation: 'rotation',
  opacity: 'opacity',
  anchorX: 'anchorX',
  anchorY: 'anchorY',
};

function getLayerPropertyValue(
  layer: EditorLayerProperties,
  name: AnimatedPropertyName,
): number {
  const value = layer[ANIMATION_FIELD[name]];
  if (typeof value === 'number') return value;
  if (name === 'anchorX') return layer.width / 2;
  if (name === 'anchorY') return layer.height / 2;
  if (name === 'scaleX' || name === 'scaleY') return 100;
  return 0;
}

type NumberFieldOptions = {
  label: string;
  value: number;
  field: keyof EditorLayerProperties;
  unit?: string;
  min?: number;
  max?: number;
  rate?: number;
  format?: (value: number) => string;
  /** Set when this field is also an animated Transform property. */
  animationName?: AnimatedPropertyName;
};

export default function PropertiesPanel({
  selectedLayer = null,
  animation,
  onChange,
  onLiveChange,
  onBeginEdit = () => () => {},
  onFlip,
  onDeleteKeyframe,
  onUpdateKeyframe,
  currentTime = 0,
  fps = 30,
  onSeekTime,
  onResetTransform,
  onResetProperty,
  onOpenGraphCanvas,
}: PropertiesPanelProps) {
  recordComponentRender('properties');
  const [scaleLinked, setScaleLinked] = useState(true);
  const [openSettingsFor, setOpenSettingsFor] = useState<string | null>(null);
  if (!selectedLayer) {
    return (
      <aside className="properties-panel">
        <div className="panel-header">
          <h3>Properties</h3>
        </div>

        <div className="properties-empty">
          <div className="properties-empty-icon">
            <Layers3 size={27} />
          </div>

          <h3>No Layer Selected</h3>
          <p>
            Select a layer in the timeline to edit its properties.
          </p>
        </div>
      </aside>
    );
  }

  const locked = Boolean(selectedLayer.locked);

  const update = (
    key: keyof EditorLayerProperties,
    value: number | string | boolean,
  ) => {
    onChange?.({ [key]: value });
  };

  // Fields that are not animated (Width, Height, 3D values) are plain fields.
  const renderNumberField = (options: NumberFieldOptions) => {
    const { label, value, field, unit, min, max, rate = 1, format, animationName } = options;
    const animated = animationName
      ? isPropertyAnimated(animation, [animationName])
      : false;
    const displayValue = animated && animationName
      ? valueAtPlayhead(animationName)
      : value;

    return (
      <div className="property-field" key={field}>
        <span>{label}</span>
        <div className="property-input-wrap">
          <NumberScrubField
            label={label}
            value={displayValue}
            unit={unit}
            rate={rate}
            min={min}
            max={max}
            format={format}
            disabled={locked}
            onBeginEdit={onBeginEdit}
            onChange={(next) =>
              onLiveChange?.(
                { [field]: next },
                animated && animationName ? [animationName] : undefined,
              )
            }
          />
        </div>
      </div>
    );
  };

  const valueAtPlayhead = (propertyName: AnimatedPropertyName) =>
    evaluateProperty(
      animation?.properties[propertyName]?.keyframes ?? [],
      currentTime,
      getLayerPropertyValue(selectedLayer, propertyName),
    );

  const renderProperty = (property: PropertyDefinition) => {
    const animated = isPropertyAnimated(animation, property.animationNames);
    const keyframesAtPlayhead = property.animationNames.flatMap((name) =>
      animation?.properties[name]?.keyframes
        .filter((keyframe) => frameNumber(keyframe.time, fps) === frameNumber(currentTime, fps))
        .map((keyframe) => ({ name, id: keyframe.id })) ?? [],
    );
    const toggleKeyframe = (event: React.MouseEvent<HTMLButtonElement>) => {
      if (event.detail > 1) return;
      if (keyframesAtPlayhead.length > 0) {
        onBeginEdit();
        keyframesAtPlayhead.forEach(({ name, id }) => onDeleteKeyframe?.(name, id));
        return;
      }
      const updates: Partial<EditorLayerProperties> = {};
      for (const name of property.animationNames) {
        Object.assign(updates, { [ANIMATION_FIELD[name]]: valueAtPlayhead(name) });
      }
      onBeginEdit();
      onLiveChange?.(updates, property.animationNames);
    };

    return (
      <div className="pp-prop" key={property.label}>
        <button type="button" className="pp-property-settings" title={`${property.label} settings`} aria-label={`${property.label} settings`} disabled={locked} aria-expanded={openSettingsFor === property.label} onClick={() => setOpenSettingsFor((current) => current === property.label ? null : property.label)}>
          <Settings2 size={12} />
        </button>
        <span className="pp-prop-name">
          <span className="pp-prop-label">{property.label}</span>
          <button type="button" className={`pp-keyframe-button ${keyframesAtPlayhead.length ? 'is-active' : ''}`} title={keyframesAtPlayhead.length ? `Delete ${property.label} keyframe at playhead` : `Add ${property.label} keyframe`} aria-label={keyframesAtPlayhead.length ? `Delete ${property.label} keyframe at playhead` : `Add ${property.label} keyframe`} disabled={locked} onClick={toggleKeyframe}>
            <Diamond size={12} />
          </button>
        </span>
        <div className="pp-prop-values">
          {property.label === 'Pivot' && (
            <>
              <span className="pp-axis">
                <span>X</span>
                <NumberScrubField label="Pivot X" value={animated ? valueAtPlayhead('anchorX') : selectedLayer.anchorX ?? selectedLayer.width / 2} unit="px" disabled={locked} onBeginEdit={onBeginEdit} onChange={(anchorX) => {
                  const atPlayhead = animated ? { ...selectedLayer, anchorX: valueAtPlayhead('anchorX'), anchorY: valueAtPlayhead('anchorY'), x: valueAtPlayhead('positionX'), y: valueAtPlayhead('positionY') } : selectedLayer;
                  const names: AnimatedPropertyName[] = [];
                  if (animation?.properties.anchorX.keyframes.length) names.push('anchorX');
                  if (animation?.properties.positionX.keyframes.length) names.push('positionX');
                  if (animation?.properties.positionY.keyframes.length) names.push('positionY');
                  onLiveChange?.(setPivot(atPlayhead, anchorX, atPlayhead.anchorY ?? atPlayhead.height / 2), names);
                }} />
              </span>
              <span className="pp-axis">
                <span>Y</span>
                <NumberScrubField label="Pivot Y" value={animated ? valueAtPlayhead('anchorY') : selectedLayer.anchorY ?? selectedLayer.height / 2} unit="px" disabled={locked} onBeginEdit={onBeginEdit} onChange={(anchorY) => {
                  const atPlayhead = animated ? { ...selectedLayer, anchorX: valueAtPlayhead('anchorX'), anchorY: valueAtPlayhead('anchorY'), x: valueAtPlayhead('positionX'), y: valueAtPlayhead('positionY') } : selectedLayer;
                  const names: AnimatedPropertyName[] = [];
                  if (animation?.properties.anchorY.keyframes.length) names.push('anchorY');
                  if (animation?.properties.positionX.keyframes.length) names.push('positionX');
                  if (animation?.properties.positionY.keyframes.length) names.push('positionY');
                  onLiveChange?.(setPivot(atPlayhead, atPlayhead.anchorX ?? atPlayhead.width / 2, anchorY), names);
                }} />
              </span>
            </>
          )}
          {property.label === 'Position' && (
            <>
              <span className="pp-axis">
                <span>X</span>
                <NumberScrubField label="Position X" value={animated ? valueAtPlayhead('positionX') : selectedLayer.x} unit="px" disabled={locked} onBeginEdit={onBeginEdit} onChange={(x) => onLiveChange?.({ x }, animated ? ['positionX'] : undefined)} />
              </span>
              <span className="pp-axis">
                <span>Y</span>
                <NumberScrubField label="Position Y" value={animated ? valueAtPlayhead('positionY') : selectedLayer.y} unit="px" disabled={locked} onBeginEdit={onBeginEdit} onChange={(y) => onLiveChange?.({ y }, animated ? ['positionY'] : undefined)} />
              </span>
            </>
          )}
          {property.label === 'Scale' && (
            <>
              <span className="pp-axis">
                <span>X</span>
                <NumberScrubField
                  label="Scale X"
                  value={animated ? valueAtPlayhead('scaleX') : selectedLayer.scaleX ?? 100}
                  unit="%"
                  disabled={locked}
                  onBeginEdit={onBeginEdit}
                  onChange={(scaleX) => {
                    const layerAtPlayhead = animated
                      ? { ...selectedLayer, scaleX: valueAtPlayhead('scaleX'), scaleY: valueAtPlayhead('scaleY') }
                      : selectedLayer;
                    const change = getScaleChange('scaleX', scaleX, layerAtPlayhead, scaleLinked, animated);
                    onLiveChange?.(change.updates, change.keyframeProperties);
                  }}
                />
              </span>
              <span className="pp-axis">
                <span>Y</span>
                <NumberScrubField
                  label="Scale Y"
                  value={animated ? valueAtPlayhead('scaleY') : selectedLayer.scaleY ?? 100}
                  unit="%"
                  disabled={locked}
                  onBeginEdit={onBeginEdit}
                  onChange={(scaleY) => {
                    const layerAtPlayhead = animated
                      ? { ...selectedLayer, scaleX: valueAtPlayhead('scaleX'), scaleY: valueAtPlayhead('scaleY') }
                      : selectedLayer;
                    const change = getScaleChange('scaleY', scaleY, layerAtPlayhead, scaleLinked, animated);
                    onLiveChange?.(change.updates, change.keyframeProperties);
                  }}
                />
              </span>
              <button
                type="button"
                className={`pp-scale-link ${scaleLinked ? 'is-linked' : ''}`}
                title={scaleLinked ? 'Unlock scale proportions' : 'Lock scale proportions'}
                aria-label={scaleLinked ? 'Unlock scale proportions' : 'Lock scale proportions'}
                aria-pressed={scaleLinked}
                disabled={locked}
                onClick={() => setScaleLinked((linked) => !linked)}
              ><Link2 size={12} /></button>
            </>
          )}
          {property.label === 'Rotation' && (
            <NumberScrubField
              label="Rotation"
              value={animated ? valueAtPlayhead('rotation') : selectedLayer.rotation}
              disabled={locked}
              format={formatRotation}
              onBeginEdit={onBeginEdit}
              onChange={(rotation) => onLiveChange?.({ rotation }, animated ? ['rotation'] : undefined)}
            />
          )}
          {property.label === 'Opacity' && (
            <NumberScrubField label="Opacity" value={animated ? valueAtPlayhead('opacity') : selectedLayer.opacity} unit="%" min={0} max={100} disabled={locked} onBeginEdit={onBeginEdit} onChange={(opacity) => onLiveChange?.({ opacity }, animated ? ['opacity'] : undefined)} />
          )}
        </div>
        {openSettingsFor === property.label && <div className="pp-property-popover">
          <strong>{property.label} Keyframes</strong>
          <label>Interpolation
            <select value={animation?.properties[property.animationNames[0]]?.keyframes.find((frame) => frameNumber(frame.time, fps) === frameNumber(currentTime, fps))?.interpolation ?? 'linear'} disabled={locked || !animated} onChange={(event) => {
              const interpolation = event.currentTarget.value as Keyframe['interpolation'];
              onBeginEdit();
              property.animationNames.forEach((name) => animation?.properties[name]?.keyframes.filter((frame) => frameNumber(frame.time, fps) === frameNumber(currentTime, fps)).forEach((frame) => onUpdateKeyframe?.(name, frame.id, { interpolation })));
            }}>
              {['linear', 'hold', 'ease-in', 'ease-out', 'ease-in-out', 'bounce', 'elastic'].map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
          </label>
          <div className="pp-property-popover-actions">
            <button type="button" disabled={!animated} onClick={() => {
              const frames = property.animationNames.flatMap((name) => animation?.properties[name]?.keyframes.map((frame) => ({ name, frame })) ?? []).filter(({ frame }) => frame.time < currentTime).sort((a, b) => b.frame.time - a.frame.time);
              if (frames[0]) onSeekTime?.(frames[0].frame.time);
            }}>Previous</button>
            <button type="button" disabled={!animated} onClick={() => {
              const frames = property.animationNames.flatMap((name) => animation?.properties[name]?.keyframes.map((frame) => ({ name, frame })) ?? []).filter(({ frame }) => frame.time > currentTime).sort((a, b) => a.frame.time - b.frame.time);
              if (frames[0]) onSeekTime?.(frames[0].frame.time);
            }}>Next</button>
          </div>
          <button type="button" disabled={!animated} onClick={() => {
            const propertyName = property.animationNames[0];
            onOpenGraphCanvas?.(propertyName);
            window.dispatchEvent(new CustomEvent('brx-open-graph-canvas', { detail: { layerId: selectedLayer.id, propertyName } }));
          }}>Open in Graph Canvas</button>
          <button type="button" className="is-danger" disabled={!animated} onClick={() => {
            if (window.confirm(`Delete all ${property.label} keyframes?`)) onResetProperty?.(property.animationNames);
          }}>Delete all keyframes</button>
        </div>}
      </div>
      );
  };

  return (
    <aside className="properties-panel">
      <div className="panel-header">
        <h3>Properties</h3>

        <span className="selected-layer-badge">
          Selected
        </span>
      </div>

      <div className="properties-layer-info">
        <div className="layer-preview-icon">
          <Image size={19} />
        </div>

        <div className="layer-info-text">
          <strong>{selectedLayer.name}</strong>
          <span>{selectedLayer.type}</span>
        </div>

        <button
          className="panel-icon-button"
          type="button"
          title={selectedLayer.locked ? 'Unlock layer' : 'Lock layer'}
          onClick={() =>
            update('locked', !selectedLayer.locked)
          }
        >
          {selectedLayer.locked ? (
            <Lock size={17} />
          ) : (
            <Unlock size={17} />
          )}
        </button>
      </div>

      <div className="property-section">
        <div className="pp-reset-row">
          <button
            type="button"
            className="pp-reset-button"
            title="Reset transform to defaults"
            disabled={locked}
            onClick={() => onResetTransform?.()}
          >
            Reset
          </button>
        </div>

        <div className="pp-property-list">
          {getProperties(selectedLayer).map(renderProperty)}
        </div>

        <div className="property-grid">
          {renderNumberField({ label: 'Width', value: selectedLayer.width, field: 'width', unit: 'px' })}

          {renderNumberField({ label: 'Height', value: selectedLayer.height, field: 'height', unit: 'px' })}
          <div className="property-flip-row">
            <button
              type="button"
              className="property-flip-button"
              title="Flip Horizontal (mirror left-right)"
              aria-label="Flip Horizontal"
              disabled={selectedLayer.locked}
              onClick={() => onFlip?.('horizontal')}
            >
              <FlipHorizontal size={14} />
              <span>Flip H</span>
            </button>
            <button type="button" className="pp-keyframe-button" title="Add/update horizontal flip keyframe" aria-label="Add/update horizontal flip keyframe" disabled={locked} onClick={() => {
              onBeginEdit();
              onLiveChange?.({ scaleX: valueAtPlayhead('scaleX') }, ['scaleX']);
            }}><Diamond size={12} /></button>
            <button
              type="button"
              className="property-flip-button"
              title="Flip Vertical (mirror top-bottom)"
              aria-label="Flip Vertical"
              disabled={selectedLayer.locked}
              onClick={() => onFlip?.('vertical')}
            >
              <FlipVertical size={14} />
              <span>Flip V</span>
            </button>
            <button type="button" className="pp-keyframe-button" title="Add/update vertical flip keyframe" aria-label="Add/update vertical flip keyframe" disabled={locked} onClick={() => {
              onBeginEdit();
              onLiveChange?.({ scaleY: valueAtPlayhead('scaleY') }, ['scaleY']);
            }}><Diamond size={12} /></button>
          </div>
          {(selectedLayer.type === 'image' || selectedLayer.type === 'video') && (
            <div className="property-field property-border-field">
              <span>Border Mode</span>
              <select
                className="property-select"
                aria-label="Border Mode"
                title="What is drawn outside the layer rectangle"
                value={selectedLayer.borderMode ?? 'clamp'}
                disabled={selectedLayer.locked}
                onChange={(event) => update('borderMode', event.currentTarget.value)}
              >
                <option value="clamp">Clamp</option>
                <option value="extend">Extend</option>
                <option value="mirror">Mirror</option>
              </select>
            </div>
          )}
          {selectedLayer.threeDLayer && renderNumberField({ label: 'Position Z', value: selectedLayer.z ?? 0, field: 'z', unit: 'px' })}
          {selectedLayer.threeDLayer && renderNumberField({ label: 'Scale Z', value: selectedLayer.scaleZ ?? 100, field: 'scaleZ', unit: '%' })}
        </div>
      </div>

      {(selectedLayer.type === 'adjustment' || selectedLayer.adjustmentLayer) && (
        <div className="property-section">
          <div className="property-section-heading">
            <SlidersHorizontal size={16} />
            <h4>Adjustment Layer</h4>
          </div>
          <div className="property-field">
            <span>Apply To</span>
            <select
              className="property-select"
              aria-label="Apply To"
              value={selectedLayer.applyTo ?? 'all-below'}
              disabled={selectedLayer.locked}
              onChange={(event) => update('applyTo', event.currentTarget.value)}
            >
              <option value="all-below">All Layers Below</option>
              <option value="layer-below">Layer Below</option>
            </select>
          </div>
        </div>
      )}

      {selectedLayer.threeDLayer && (
        <div className="property-section">
          <div className="property-section-heading">
            <RotateCw size={16} />
            <h4>3D Orientation &amp; Rotation</h4>
          </div>
          <div className="property-grid">
            {renderNumberField({ label: 'Orientation X', value: selectedLayer.orientationX ?? 0, field: 'orientationX', unit: '°' })}
            {renderNumberField({ label: 'Orientation Y', value: selectedLayer.orientationY ?? 0, field: 'orientationY', unit: '°' })}
            {renderNumberField({ label: 'Orientation Z', value: selectedLayer.orientationZ ?? 0, field: 'orientationZ', unit: '°' })}
            {renderNumberField({ label: 'X Rotation', value: selectedLayer.rotationX ?? 0, field: 'rotationX', unit: '°' })}
            {renderNumberField({ label: 'Y Rotation', value: selectedLayer.rotationY ?? 0, field: 'rotationY', unit: '°' })}
            {renderNumberField({ label: 'Z Rotation', value: selectedLayer.rotation, field: 'rotation', unit: '°', animationName: 'rotation' })}
          </div>
        </div>
      )}
    </aside>
  );
}
