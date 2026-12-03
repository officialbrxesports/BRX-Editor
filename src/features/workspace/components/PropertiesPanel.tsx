import { useEffect, useRef, useState } from 'react';
import {
  FlipHorizontal,
  FlipVertical,
  Image,
  Layers3,
  Lock,
  Link2,
  RotateCw,
  SlidersHorizontal,
  Settings2,
  Timer,
  Unlock,
} from 'lucide-react';
import type {
  AnimatedPropertyName,
  EditorLayerProperties,
  LayerAnimation,
} from '../../project/project.types';
import { getProperties, type PropertyDefinition } from '../timeline-ae/TimelinePropertyData';
import {
  confirmDeleteKeyframes,
  formatRotation,
  getScaleChange,
  getStopwatchArm,
  isPropertyAnimated,
} from '../transformProperties';
import NumberScrubField from './NumberScrubField';
import './PropertiesExtras.css';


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
  onResetTransform?: () => void;
  onResetProperty?: (propertyNames: AnimatedPropertyName[]) => void;
  onOpenCurveEditor?: (property: PropertyDefinition) => void;
};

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

const SLIDER_KEYS = new Set([
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'PageUp',
  'PageDown',
  'Home',
  'End',
]);

export default function PropertiesPanel({
  selectedLayer = null,
  animation,
  onChange,
  onLiveChange,
  onBeginEdit = () => () => {},
  onFlip,
  onDeleteKeyframes,
  onResetTransform,
  onResetProperty,
  onOpenCurveEditor,
}: PropertiesPanelProps) {
  const [scaleLinked, setScaleLinked] = useState(true);
  const [openPropertyMenu, setOpenPropertyMenu] = useState<string | null>(null);
  // The opacity slider takes ONE undo snapshot per drag (or key press).
  const opacityEditing = useRef(false);

  useEffect(() => {
    if (!openPropertyMenu) return;

    const closeOnOutsideClick = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Element) || !target.closest('.pp-property-menu-wrap')) {
        setOpenPropertyMenu(null);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenPropertyMenu(null);
    };

    document.addEventListener('pointerdown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [openPropertyMenu]);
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

    return (
      <div className="property-field" key={field}>
        <span>{label}</span>
        <div className="property-input-wrap">
          <NumberScrubField
            label={label}
            value={value}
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

  // Same rule as the timeline: animated = the property has real keyframes.
  const toggleStopwatch = (property: PropertyDefinition) => {
    if (isPropertyAnimated(animation, property.animationNames)) {
      if (!confirmDeleteKeyframes(property.label)) return;
      onDeleteKeyframes?.(property.animationNames);
      return;
    }

    const arm = getStopwatchArm(property.label, selectedLayer);
    onBeginEdit();
    onLiveChange?.(arm.updates, arm.keyframeProperties);
  };

  const renderProperty = (property: PropertyDefinition) => {
    const animated = isPropertyAnimated(animation, property.animationNames);

    return (
      <div className="pp-prop" key={property.label}>
        <div className="pp-prop-head">
          <button
            type="button"
            className={`property-stopwatch ${animated ? 'is-armed' : ''}`}
            title={animated ? 'Stop keyframing this property' : 'Enable keyframing for this property'}
            aria-label={`${animated ? 'Disable' : 'Enable'} ${property.label} keyframing`}
            aria-pressed={animated}
            disabled={locked}
            onClick={() => toggleStopwatch(property)}
          >
            <Timer size={12} />
          </button>
          <div
            className="pp-property-menu-wrap"
          >
            <button
              type="button"
              className="property-stopwatch pp-property-menu-button"
              title={`${property.label} options`}
              aria-label={`${property.label} options`}
              aria-haspopup="menu"
              aria-expanded={openPropertyMenu === property.label}
              disabled={locked}
              onClick={() => setOpenPropertyMenu((current) => current === property.label ? null : property.label)}
            >
              <Settings2 size={12} />
            </button>
            {openPropertyMenu === property.label && (
              <div className="pp-property-menu" role="menu" aria-label={`${property.label} options`}>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onResetProperty?.(property.animationNames);
                    setOpenPropertyMenu(null);
                  }}
                >
                  Reset
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onOpenCurveEditor?.(property);
                    setOpenPropertyMenu(null);
                  }}
                >
                  Curve Editor
                </button>
              </div>
            )}
          </div>
          <span className="pp-prop-label">{property.label}</span>
          {property.label === 'Scale' && (
            <button
              type="button"
              className={`property-stopwatch ${scaleLinked ? 'is-armed' : ''}`}
              title={scaleLinked ? 'Unlock scale proportions' : 'Lock scale proportions'}
              aria-label={scaleLinked ? 'Unlock scale proportions' : 'Lock scale proportions'}
              aria-pressed={scaleLinked}
              disabled={locked}
              onClick={() => setScaleLinked((linked) => !linked)}
            >
              <Link2 size={12} />
            </button>
          )}
        </div>

        <div className="pp-prop-values">
          {property.label === 'Anchor Point' && (
            <>
              <span className="pp-axis">
                <span>X</span>
                <NumberScrubField label="Anchor X" value={selectedLayer.anchorX ?? selectedLayer.width / 2} unit="px" disabled={locked} onBeginEdit={onBeginEdit} onChange={(anchorX) => onLiveChange?.({ anchorX }, animated ? ['anchorX'] : undefined)} />
              </span>
              <span className="pp-axis">
                <span>Y</span>
                <NumberScrubField label="Anchor Y" value={selectedLayer.anchorY ?? selectedLayer.height / 2} unit="px" disabled={locked} onBeginEdit={onBeginEdit} onChange={(anchorY) => onLiveChange?.({ anchorY }, animated ? ['anchorY'] : undefined)} />
              </span>
            </>
          )}
          {property.label === 'Position' && (
            <>
              <span className="pp-axis">
                <span>X</span>
                <NumberScrubField label="Position X" value={selectedLayer.x} unit="px" disabled={locked} onBeginEdit={onBeginEdit} onChange={(x) => onLiveChange?.({ x }, animated ? ['positionX'] : undefined)} />
              </span>
              <span className="pp-axis">
                <span>Y</span>
                <NumberScrubField label="Position Y" value={selectedLayer.y} unit="px" disabled={locked} onBeginEdit={onBeginEdit} onChange={(y) => onLiveChange?.({ y }, animated ? ['positionY'] : undefined)} />
              </span>
            </>
          )}
          {property.label === 'Scale' && (
            <>
              <span className="pp-axis">
                <span>X</span>
                <NumberScrubField
                  label="Scale X"
                  value={selectedLayer.scaleX ?? 100}
                  unit="%"
                  disabled={locked}
                  onBeginEdit={onBeginEdit}
                  onChange={(scaleX) => {
                    const change = getScaleChange('scaleX', scaleX, selectedLayer, scaleLinked, animated);
                    onLiveChange?.(change.updates, change.keyframeProperties);
                  }}
                />
              </span>
              <span className="pp-axis">
                <span>Y</span>
                <NumberScrubField
                  label="Scale Y"
                  value={selectedLayer.scaleY ?? 100}
                  unit="%"
                  disabled={locked}
                  onBeginEdit={onBeginEdit}
                  onChange={(scaleY) => {
                    const change = getScaleChange('scaleY', scaleY, selectedLayer, scaleLinked, animated);
                    onLiveChange?.(change.updates, change.keyframeProperties);
                  }}
                />
              </span>
            </>
          )}
          {property.label === 'Rotation' && (
            <NumberScrubField
              label="Rotation"
              value={selectedLayer.rotation}
              disabled={locked}
              format={formatRotation}
              onBeginEdit={onBeginEdit}
              onChange={(rotation) => onLiveChange?.({ rotation }, animated ? ['rotation'] : undefined)}
            />
          )}
          {property.label === 'Opacity' && (
            <>
              <NumberScrubField label="Opacity" value={selectedLayer.opacity} unit="%" min={0} max={100} disabled={locked} onBeginEdit={onBeginEdit} onChange={(opacity) => onLiveChange?.({ opacity }, animated ? ['opacity'] : undefined)} />
              <div className="pp-prop-slider">
                <input
                  className="property-range"
                  type="range"
                  min={0}
                  max={100}
                  value={selectedLayer.opacity}
                  disabled={locked}
                  aria-label="Layer opacity"
                  onChange={(event) => {
                    if (!opacityEditing.current) {
                      opacityEditing.current = true;
                      onBeginEdit();
                    }
                    onLiveChange?.(
                      { opacity: Number(event.currentTarget.value) },
                      animated ? ['opacity'] : undefined,
                    );
                  }}
                  onKeyDown={(event) => {
                    // Each arrow key press is its own undo step.
                    if (SLIDER_KEYS.has(event.key)) opacityEditing.current = false;
                  }}
                  onPointerUp={() => { opacityEditing.current = false; }}
                  onBlur={() => { opacityEditing.current = false; }}
                />
                <div className="property-range-labels">
                  <span>0%</span>
                  <span>100%</span>
                </div>
              </div>
            </>
          )}
        </div>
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
        <div className="property-section-heading pp-transform-heading">
          <Layers3 size={16} />
          <h4>Transform</h4>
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
