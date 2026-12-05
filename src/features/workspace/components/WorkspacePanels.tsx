import { useRef, useState } from 'react';
import type { DragEvent } from 'react';

import {
  Anchor,
  AlignCenter,
  ArrowDownToLine,
  AudioLines,
  Brush,
  Camera,
  ChevronDown,
  ChevronRight,
  Focus,
  Eye,
  EyeOff,
  FolderPlus,
  Hand,
  Home,
  Image,
  Menu,
  MousePointer2,
  PanelRight,
  Pipette,
  Pen,
  RotateCw,
  Search,
  Settings,
  Shapes,
  Sparkles,
  Timer,
  Type,
  Video,
  Eraser,
} from 'lucide-react';

import type {
  AnimatedPropertyName,
  EditorLayerProperties,
  EditorTool,
  Keyframe,
  LayerAnimation,
  LayerEffect,
  WorkspaceProjectItem,
} from '../../project/project.types';

import PropertiesPanel from './PropertiesPanel';
import MaterialIcon from './MaterialIcon';
import InfoReadout from './InfoReadout';
import NumberScrubField from './NumberScrubField';
import { EFFECT_DEFINITIONS, type EffectParameter } from '../effects/effectDefinitions';
import { evaluateColorProperty, evaluateProperty, evaluateRangeProperty, frameNumber, parseColorChannels, snapTimeToFrame, upsertKeyframeByFrame } from '../animation';

type EffectStackAction = 'reset' | 'duplicate' | 'move-up' | 'move-down';

type AppliedEffectProps = {
  layerId: string;
  effect: LayerEffect;
  locked: boolean;
  expanded: boolean;
  menuOpen: boolean;
  currentTime: number;
  fps: number;
  onSeekTime: (time: number) => void;
  onToggleExpanded: () => void;
  onToggleMenu: () => void;
  onAction: (action: EffectStackAction) => void;
  onToggleEffect: () => void;
  onRemoveEffect: () => void;
  onUpdateEffect: (properties: LayerEffect['properties'], propertyKeyframes?: LayerEffect['propertyKeyframes']) => void;
  onBeginEdit: () => () => void;
};

function AppliedEffect({
  effect,
  layerId,
  locked,
  expanded,
  menuOpen,
  currentTime,
  fps,
  onSeekTime,
  onToggleExpanded,
  onToggleMenu,
  onAction,
  onToggleEffect,
  onRemoveEffect,
  onUpdateEffect,
  onBeginEdit,
}: AppliedEffectProps) {
  const definition = EFFECT_DEFINITIONS[effect.name];
  const fallbackEntries = Object.entries(effect.properties);

  return (
    <div className={`ae-applied-effect ${expanded ? 'is-expanded' : ''} ${effect.enabled ? '' : 'is-disabled'}`}>
      <div className="ae-applied-effect-row">
        <Sparkles size={14} className="ae-effect-wand" aria-hidden="true" />
        <button
          type="button"
          className="ae-effect-eye"
          aria-label={effect.enabled ? `Disable ${effect.name}` : `Enable ${effect.name}`}
          title={effect.enabled ? 'Disable effect' : 'Enable effect'}
          disabled={locked}
          onClick={onToggleEffect}
        >
          {effect.enabled ? <Eye size={14} /> : <EyeOff size={14} />}
        </button>
        <button type="button" className="ae-effect-mask" aria-label="Effect mask (unavailable)" title="Effect mask" disabled>
          <Focus size={14} />
        </button>
        <button
          type="button"
          className="ae-applied-effect-name"
          aria-expanded={expanded}
          disabled={locked}
          onClick={onToggleExpanded}
        >
          {effect.name}
        </button>
        <button
          type="button"
          className="ae-effect-menu"
          aria-label={`${effect.name} menu`}
          aria-expanded={menuOpen}
          disabled={locked}
          onClick={onToggleMenu}
        >
          <Menu size={17} />
        </button>
      </div>
      {menuOpen && (
        <div className="ae-effect-menu-popover">
          <button type="button" disabled={locked} onClick={() => onAction('reset')}>Reset</button>
          <button type="button" disabled={locked} onClick={() => onAction('duplicate')}>Duplicate</button>
          <button type="button" disabled={locked} onClick={() => onAction('move-up')}>Move Up</button>
          <button type="button" disabled={locked} onClick={() => onAction('move-down')}>Move Down</button>
          <button type="button" className="danger" disabled={locked} onClick={onRemoveEffect}>Delete</button>
        </div>
      )}
      {expanded && (
        <div className="ae-effect-settings">
          {definition ? definition.parameters.map((parameter) => (
            <EffectParameterControl
              key={parameter.key}
              parameter={parameter}
              layerId={layerId}
              effect={effect}
              disabled={locked}
              currentTime={currentTime}
              fps={fps}
              onSeekTime={onSeekTime}
              onUpdate={onUpdateEffect}
              onBeginEdit={onBeginEdit}
            />
          )) : fallbackEntries.map(([key, value]) => (
            <div className="ae-effect-fallback-param" key={key}>
              <span>{key}</span>
              <span>{String(value)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

type EffectParameterControlProps = {
  parameter: EffectParameter;
  layerId: string;
  effect: LayerEffect;
  disabled: boolean;
  currentTime: number;
  fps: number;
  onSeekTime: (time: number) => void;
  onUpdate: AppliedEffectProps['onUpdateEffect'];
  onBeginEdit: () => () => void;
};

function EffectParameterControl({
  parameter,
  layerId,
  effect,
  disabled,
  currentTime,
  fps,
  onSeekTime,
  onUpdate,
  onBeginEdit,
}: EffectParameterControlProps) {
  const colorInputRef = useRef<HTMLInputElement>(null);
  const colorEditStartedRef = useRef(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const value = effect.properties[parameter.key] ?? parameter.default;
  const keyframes = effect.propertyKeyframes?.[parameter.key] ?? [];
  const playheadFrame = frameNumber(snapTimeToFrame(currentTime, fps), fps);
  const keyframeAtPlayhead = keyframes.find((keyframe) => frameNumber(keyframe.time, fps) === playheadFrame);
  const hasAtPlayhead = keyframeAtPlayhead !== undefined;
  const canAnimate = parameter.type !== 'group';
  const numericFallback = (() => {
    if (parameter.type === 'number') return typeof value === 'number' ? value : parameter.default;
    if (parameter.type === 'range') return typeof value === 'number' ? value : parameter.default[0];
    if (parameter.type === 'toggle') return value ? 1 : 0;
    if (parameter.type === 'enum') return Math.max(0, parameter.options.indexOf(String(value)));
    return 0;
  })();
  const evaluatedNumericValue = evaluateProperty(keyframes, currentTime, numericFallback, fps);
  const baseColorValue = parameter.type === 'color' && typeof value === 'string' ? value : '#ffffff';
  const evaluatedColorValue = parameter.type === 'color'
    ? evaluateColorProperty(keyframes, currentTime, baseColorValue, fps)
    : baseColorValue;
  const rangeEndValue = parameter.type === 'range' ? effect.properties[parameter.endKey] : undefined;
  const evaluatedRangeValue = parameter.type === 'range'
    ? evaluateRangeProperty(
      keyframes,
      currentTime,
      [
        typeof value === 'number' ? value : parameter.default[0],
        typeof rangeEndValue === 'number' ? rangeEndValue : parameter.default[1],
      ],
      fps,
    )
    : undefined;
  const updateValue = (key: string, next: number | boolean | string) => onUpdate({ ...effect.properties, [key]: next });
  const saveKeyframes = (nextFrames: Keyframe[]) => onUpdate(effect.properties, {
    ...effect.propertyKeyframes,
    [parameter.key]: nextFrames,
  });
  const updateAnimatedNumber = (next: number, endValue?: number) => {
    if (keyframes.length === 0) {
      const properties = { ...effect.properties, [parameter.key]: next };
      if (parameter.type === 'range' && typeof endValue === 'number') properties[parameter.endKey] = endValue;
      onUpdate(properties);
      return;
    }
    const currentKeyframe = keyframeAtPlayhead;
    saveKeyframes(upsertKeyframeByFrame(keyframes, {
      ...currentKeyframe,
      id: currentKeyframe?.id ?? crypto.randomUUID(),
      time: currentTime,
      value: next,
      ...(parameter.type === 'range' && typeof endValue === 'number' ? { endValue } : {}),
      interpolation: currentKeyframe?.interpolation ?? (parameter.type === 'enum' || parameter.type === 'toggle' ? 'hold' : 'linear'),
    }, fps));
  };
  const updateAnimatedColor = (nextColor: string) => {
    if (keyframes.length === 0) {
      updateValue(parameter.key, nextColor);
      return;
    }
    const channels = parseColorChannels(nextColor);
    saveKeyframes(upsertKeyframeByFrame(keyframes, {
      ...keyframeAtPlayhead,
      id: keyframeAtPlayhead?.id ?? crypto.randomUUID(),
      time: currentTime,
      value: channels[0],
      endValue: channels[1],
      thirdValue: channels[2],
      interpolation: keyframeAtPlayhead?.interpolation ?? 'linear',
    }, fps));
  };
  const beginColorEdit = () => {
    if (colorEditStartedRef.current) return;
    onBeginEdit();
    colorEditStartedRef.current = true;
  };
  const finishColorEdit = () => {
    colorEditStartedRef.current = false;
  };
  const toggleKeyframe = () => {
    if (!canAnimate) return;
    onBeginEdit();
    if (hasAtPlayhead) {
      saveKeyframes(keyframes.filter((keyframe) => frameNumber(keyframe.time, fps) !== playheadFrame));
      return;
    }
    const colorChannels = parseColorChannels(evaluatedColorValue);
    saveKeyframes(upsertKeyframeByFrame(keyframes, {
        id: crypto.randomUUID(),
        time: currentTime,
        value: parameter.type === 'range'
          ? evaluatedRangeValue?.[0] ?? parameter.default[0]
          : parameter.type === 'color'
            ? colorChannels[0]
            : evaluatedNumericValue,
        ...(parameter.type === 'range' ? { endValue: evaluatedRangeValue?.[1] ?? parameter.default[1] } : {}),
        ...(parameter.type === 'color' ? {
          endValue: colorChannels[1],
          thirdValue: colorChannels[2],
        } : {}),
        interpolation: parameter.type === 'enum' || parameter.type === 'toggle' ? 'hold' : 'linear',
      }, fps));
  };
  const updateInterpolation = (interpolation: Keyframe['interpolation']) => {
    if (!keyframeAtPlayhead) return;
    onBeginEdit();
    saveKeyframes(keyframes.map((keyframe) => frameNumber(keyframe.time, fps) === playheadFrame
      ? { ...keyframe, interpolation }
      : keyframe));
  };
  const renderKeyframeSettings = () => settingsOpen && (
    <div className="ae-effect-keyframe-popover">
      <strong>{parameter.label} Keyframes</strong>
      <label>
        Interpolation
        <select
          value={keyframeAtPlayhead?.interpolation ?? 'linear'}
          disabled={disabled || !keyframeAtPlayhead}
          onChange={(event) => updateInterpolation(event.currentTarget.value as Keyframe['interpolation'])}
        >
          {['linear', 'hold', 'ease-in', 'ease-out', 'ease-in-out', 'bounce', 'elastic'].map((interpolation) => (
            <option key={interpolation} value={interpolation}>{interpolation}</option>
          ))}
        </select>
      </label>
      <div className="ae-effect-keyframe-navigation">
        <button type="button" disabled={disabled || keyframes.length === 0} onClick={() => {
          const previous = [...keyframes].filter((keyframe) => keyframe.time < currentTime).sort((a, b) => b.time - a.time)[0];
          if (previous) onSeekTime(previous.time);
        }}>Previous</button>
        <button type="button" disabled={disabled || keyframes.length === 0} onClick={() => {
          const next = [...keyframes].filter((keyframe) => keyframe.time > currentTime).sort((a, b) => a.time - b.time)[0];
          if (next) onSeekTime(next.time);
        }}>Next</button>
      </div>
      <button type="button" disabled={disabled || keyframes.length === 0} onClick={() => {
        window.dispatchEvent(new CustomEvent('brx-open-effect-graph-canvas', {
          detail: { layerId, effectId: effect.id, parameterKey: parameter.key, label: parameter.label },
        }));
      }}>Open in Graph Canvas</button>
      <button type="button" className="is-danger" disabled={disabled || keyframes.length === 0} onClick={() => {
        if (window.confirm(`Delete all ${parameter.label} keyframes?`)) {
          onBeginEdit();
          saveKeyframes([]);
        }
      }}>Delete all keyframes</button>
    </div>
  );
  const renderKeyframeControls = () => (
    <div className="ae-effect-param-tools">
      <button
        type="button"
        className={`ae-effect-keyframe ${keyframes.length ? 'is-active' : ''}`}
        title={hasAtPlayhead ? 'Delete keyframe at playhead' : 'Add keyframe at playhead'}
        aria-label={hasAtPlayhead ? `Delete ${parameter.label} keyframe at playhead` : `Add ${parameter.label} keyframe`}
        disabled={disabled || !canAnimate}
        onClick={toggleKeyframe}
      >
        <Timer size={15} />
      </button>
      <button
        type="button"
        className="ae-effect-parameter-settings"
        title={`${parameter.label} keyframe settings`}
        aria-label={`${parameter.label} keyframe settings`}
        aria-expanded={settingsOpen}
        disabled={disabled || !canAnimate}
        onClick={() => setSettingsOpen((open) => !open)}
      >
        <Settings size={14} />
      </button>
      {renderKeyframeSettings()}
    </div>
  );

  if (parameter.type === 'group') {
    const groupEnabled = Boolean(effect.properties[parameter.key] ?? parameter.default);
    return (
      <details className="ae-effect-group">
        <summary onClick={(event) => { if (disabled) event.preventDefault(); }}>
          <ChevronRight size={13} className="ae-effect-group-chevron" />
          <input
            type="checkbox"
            checked={groupEnabled}
            disabled={disabled}
            aria-label={`Enable ${parameter.label}`}
            onClick={(event) => event.stopPropagation()}
            onChange={(event) => {
              onBeginEdit();
              updateValue(parameter.key, event.currentTarget.checked);
            }}
          />
          <span>{parameter.label} ({groupEnabled ? 'On' : 'Off'})</span>
        </summary>
        <div className="ae-effect-group-parameters">
          {parameter.parameters.map((child) => (
            <EffectParameterControl
              key={child.key}
              parameter={child}
              layerId={layerId}
              effect={effect}
              disabled={disabled}
              currentTime={currentTime}
              fps={fps}
              onSeekTime={onSeekTime}
              onUpdate={onUpdate}
              onBeginEdit={onBeginEdit}
            />
          ))}
        </div>
      </details>
    );
  }

  if (parameter.type === 'toggle') {
    const checked = keyframes.length ? evaluatedNumericValue >= 0.5 : Boolean(value);
    return (
      <div className="ae-effect-param">
        {renderKeyframeControls()}
        <span className="ae-effect-param-label">{parameter.label}</span>
        <button type="button" className="ae-effect-value-button" aria-pressed={checked} disabled={disabled} onClick={() => {
          onBeginEdit();
          if (keyframes.length) updateAnimatedNumber(checked ? 0 : 1);
          else updateValue(parameter.key, !checked);
        }}>
          {checked ? 'On' : 'Off'}
        </button>
      </div>
    );
  }

  if (parameter.type === 'color') {
    const color = evaluatedColorValue;
    const pickColor = async () => {
      const eyeDropperWindow = window as Window & {
        EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> };
      };
      if (eyeDropperWindow.EyeDropper) {
        try {
          const picked = await new eyeDropperWindow.EyeDropper().open();
          beginColorEdit();
          updateAnimatedColor(picked.sRGBHex);
          finishColorEdit();
        } catch (error) {
          if (error instanceof DOMException && error.name === 'AbortError') return;
          colorInputRef.current?.click();
        }
      } else {
        colorInputRef.current?.click();
      }
    };
    return (
      <div className="ae-effect-param">
        {renderKeyframeControls()}
        <span className="ae-effect-param-label">{parameter.label}</span>
        <span className="ae-effect-color-control">
          <input type="color" value={color} disabled={disabled} aria-label={`${parameter.label} color`} onChange={(event) => {
            beginColorEdit();
            updateAnimatedColor(event.currentTarget.value);
          }} onBlur={finishColorEdit} />
          <button type="button" title="Pick color from preview" aria-label={`Pick ${parameter.label} from preview`} disabled={disabled} onClick={() => void pickColor()}>
            <Pipette size={15} />
          </button>
          <input ref={colorInputRef} className="ae-effect-native-color-picker" type="color" value={color} tabIndex={-1} aria-hidden="true" onChange={(event) => {
            beginColorEdit();
            updateAnimatedColor(event.currentTarget.value);
          }} onBlur={finishColorEdit} />
        </span>
      </div>
    );
  }

  if (parameter.type === 'enum') {
    const selectedOption = keyframes.length
      ? parameter.options[Math.max(0, Math.min(parameter.options.length - 1, Math.round(evaluatedNumericValue)))] ?? parameter.options[0]
      : String(value);
    return (
      <div className="ae-effect-param">
        {renderKeyframeControls()}
        <span className="ae-effect-param-label">{parameter.label}</span>
        <select className="ae-effect-enum" value={selectedOption} disabled={disabled} aria-label={parameter.label} onChange={(event) => {
          onBeginEdit();
          if (keyframes.length) updateAnimatedNumber(parameter.options.indexOf(event.currentTarget.value));
          else updateValue(parameter.key, event.currentTarget.value);
        }}>
          {parameter.options.map((option) => <option key={option}>{option}</option>)}
        </select>
      </div>
    );
  }

  const decimals = parameter.decimals ?? 1;
  const formatValue = (number: number) => number.toFixed(decimals);
  const numberControl = (key: string, label: string, number: number) => (
    <NumberScrubField
      label={label}
      value={number}
      format={formatValue}
      min={parameter.min}
      max={parameter.max}
      rate={parameter.step ?? 0.1}
      disabled={disabled}
      onBeginEdit={onBeginEdit}
      onChange={(next) => {
        if (parameter.type === 'range') {
          const currentRange = evaluatedRangeValue ?? parameter.default;
          updateAnimatedNumber(
            key === parameter.key ? next : currentRange[0],
            key === parameter.endKey ? next : currentRange[1],
          );
        } else {
          updateAnimatedNumber(next);
        }
      }}
    />
  );

  if (parameter.type === 'range') {
    const currentRange = evaluatedRangeValue ?? parameter.default;
    return (
      <div className="ae-effect-param ae-effect-param-range">
        {renderKeyframeControls()}
        <span className="ae-effect-param-label">{parameter.label}</span>
        <span className="ae-effect-range-values">
          {numberControl(parameter.key, `${parameter.label} minimum`, currentRange[0])}
          <span aria-hidden="true">—</span>
          {numberControl(parameter.endKey, `${parameter.label} maximum`, currentRange[1])}
        </span>
      </div>
    );
  }

  return (
    <div className="ae-effect-param">
      {renderKeyframeControls()}
      <span className="ae-effect-param-label">{parameter.label}</span>
      {numberControl(parameter.key, parameter.label, evaluatedNumericValue)}
    </div>
  );
}

type MenuBarProps = {
  projectName: string;
  canUndo: boolean;
  canRedo: boolean;
  onBack?: () => void;
  onSave?: () => void;
  onExport?: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onNewLayer: (type: EditorLayerProperties['type']) => void;
  onFitToComp: (mode: 'comp' | 'width' | 'height') => void;
  onImportMedia?: () => void;
};

const newLayerOptions: {
  label: string;
  type: EditorLayerProperties['type'];
  shortcut?: string;
}[] = [
  { label: 'Solid...', type: 'solid', shortcut: 'Ctrl+Y' },
  { label: 'Text', type: 'text', shortcut: 'Ctrl+Alt+Shift+T' },
  { label: 'Shape Layer', type: 'shape' },
  { label: 'Null Object', type: 'null', shortcut: 'Ctrl+Alt+Shift+Y' },
  { label: 'Adjustment Layer', type: 'adjustment', shortcut: 'Ctrl+Alt+Y' },
];

const transformOptions: {
  label: string;
  mode: 'comp' | 'width' | 'height';
  shortcut?: string;
}[] = [
  { label: 'Fit to Comp', mode: 'comp', shortcut: 'Ctrl+Alt+F' },
  { label: 'Fit to Comp Width', mode: 'width' },
  { label: 'Fit to Comp Height', mode: 'height' },
];

export function AeMenuBar({
  projectName,
  canUndo,
  canRedo,
  onBack,
  onSave,
  onExport,
  onUndo,
  onRedo,
  onNewLayer,
  onFitToComp,
  onImportMedia,
}: MenuBarProps) {
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [openSubmenu, setOpenSubmenu] = useState<string | null>(null);
  const [logoFailed, setLogoFailed] = useState(false);

  const menus = [
    'File',
    'Edit',
    'Composition',
    'Layer',
    'Effect',
    'Animation',
    'View',
    'Window',
    'Help',
  ];

  const handleAction = (action: string) => {
    setOpenMenu(null);

    switch (action) {
      case 'Open':
        onBack?.();
        break;

      case 'Save':
        onSave?.();
        break;

      case 'Export':
        onExport?.();
        break;

      case 'Import File':
        onImportMedia?.();
        break;

      case 'Undo':
        onUndo();
        break;

      case 'Redo':
        onRedo();
        break;
    }
  };

  const menuItems: Record<string, string[]> = {
    File: [
      'New',
      'Open',
      'Import File',
      'Save',
      'Export',
    ],
    Edit: [
      'Undo',
      'Redo',
    ],
    Composition: [
      'New Composition',
    ],
    Effect: [
      'Effect Controls',
    ],
    Animation: [
      'Keyframe Assistant',
    ],
    View: [
      'Default',
      'Learn',
      'Standard',
      'Small Screen',
    ],
    Window: [
      'Project',
      'Preview',
      'Properties',
    ],
    Help: [
      'About BRX Editor',
    ],
  };

  return (
    <header className="ae-menu-bar">
      <button
        type="button"
        className="ae-logo"
        onClick={onBack}
        title="BRX Editor"
      >
        {logoFailed ? (
          <span className="ae-logo-fallback">Br</span>
        ) : (
          <img
            src="/brx-logo.png"
            alt=""
            onError={() => setLogoFailed(true)}
          />
        )}
      </button>

      <div className="ae-menu-items">
        {menus.map((menu) => (
          <div className="ae-menu-wrapper" key={menu}>
            <button
              type="button"
              className={`ae-menu-button ${
                openMenu === menu ? 'active' : ''
              }`}
              onClick={() =>
                setOpenMenu(
                  openMenu === menu ? null : menu,
                )
              }
            >
              {menu}
            </button>

            {openMenu === menu && (
              <div className="ae-dropdown">
                {menu === 'Layer' ? (
                  <>
                    <div
                      className="ae-submenu-wrapper"
                      onMouseEnter={() => setOpenSubmenu('New')}
                      onMouseLeave={() => setOpenSubmenu(null)}
                    >
                      <button
                        type="button"
                        className="ae-submenu-trigger"
                        aria-expanded={openSubmenu === 'New'}
                        onClick={() =>
                          setOpenSubmenu(
                            openSubmenu === 'New' ? null : 'New',
                          )
                        }
                      >
                        <span>New</span>
                        <ChevronRight size={13} />
                      </button>
                      {openSubmenu === 'New' && (
                        <div className="ae-dropdown ae-submenu">
                          {newLayerOptions.map((option) => (
                            <button
                              type="button"
                              key={option.type}
                              onClick={() => {
                                setOpenMenu(null);
                                setOpenSubmenu(null);
                                onNewLayer(option.type);
                              }}
                            >
                              <span>{option.label}</span>
                              {option.shortcut && (
                                <small>{option.shortcut}</small>
                              )}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    <div
                      className="ae-submenu-wrapper"
                      onMouseEnter={() => setOpenSubmenu('Transform')}
                      onMouseLeave={() => setOpenSubmenu(null)}
                    >
                      <button
                        type="button"
                        className="ae-submenu-trigger"
                        aria-expanded={openSubmenu === 'Transform'}
                        onClick={() =>
                          setOpenSubmenu(
                            openSubmenu === 'Transform' ? null : 'Transform',
                          )
                        }
                      >
                        <span>Transform</span>
                        <ChevronRight size={13} />
                      </button>
                      {openSubmenu === 'Transform' && (
                        <div className="ae-dropdown ae-submenu">
                          {transformOptions.map((option) => (
                            <button
                              type="button"
                              key={option.mode}
                              onClick={() => {
                                setOpenMenu(null);
                                setOpenSubmenu(null);
                                onFitToComp(option.mode);
                              }}
                            >
                              <span>{option.label}</span>
                              {option.shortcut && <small>{option.shortcut}</small>}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                ) : menuItems[menu]?.map((item) => {
                  const disabled =
                    (item === 'Undo' && !canUndo) ||
                    (item === 'Redo' && !canRedo);

                  return (
                    <button
                      type="button"
                      key={item}
                      disabled={disabled}
                      onClick={() => handleAction(item)}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="ae-menu-project">
        {projectName}
      </div>
    </header>
  );
}

type ToolsBarProps = {
  activeTool: EditorTool;
  onToolChange: (tool: EditorTool) => void;
  onImportMedia: (kind: 'image' | 'video') => void;
  snapping: boolean;
  onSnappingChange: (enabled: boolean) => void;
  hasSelectedLayer: boolean;
  onOpenAssetStore: () => void;
};

export function AeToolsBar({
  activeTool,
  onToolChange,
  onImportMedia,
  snapping,
  onSnappingChange,
  hasSelectedLayer,
  onOpenAssetStore,
}: ToolsBarProps) {
  const [workspace, setWorkspace] = useState('Default');

  const tools: {
    id: EditorTool;
    label: string;
    icon: React.ReactNode;
  }[] = [
    { id: 'select', label: 'Selection', icon: <MousePointer2 /> },
    { id: 'hand', label: 'Hand', icon: <Hand /> },
    { id: 'image', label: 'Image', icon: <Image /> },
    { id: 'video', label: 'Video', icon: <Video /> },
    { id: 'shape', label: 'Shape', icon: <Shapes /> },
    { id: 'pen', label: 'Pen', icon: <Pen /> },
    { id: 'anchor', label: 'Anchor Point (Y)', icon: <Anchor /> },
    { id: 'text', label: 'Text', icon: <Type /> },
  ];

  return (
    <div className="ae-tools-bar">
      <div className="ae-tools-left">
        <button
          type="button"
          className="ae-tool-button"
          title="Home"
        >
          <Home />
        </button>

        {tools.map((tool) => (
          <button
            type="button"
            key={tool.id}
            className={`ae-tool-button ${
              activeTool === tool.id ? 'active' : ''
            }`}
            title={tool.label}
            onClick={() => {
              if (tool.id === 'image' || tool.id === 'video') {
                onImportMedia(tool.id);
              } else {
                onToolChange(tool.id);
              }
            }}
          >
            {tool.icon}
          </button>
        ))}

        <button
          type="button"
          className="ae-tool-button"
          title="Rotate"
          disabled
        >
          <RotateCw />
        </button>

        <button
          type="button"
          className="ae-tool-button"
          title="Camera"
          disabled
        >
          <Camera />
        </button>

        <button
          type="button"
          className="ae-tool-button"
          title="Brush"
          disabled
        >
          <Brush />
        </button>

        <button
          type="button"
          className="ae-tool-button"
          title="Eraser"
          disabled
        >
          <Eraser />
        </button>

        {hasSelectedLayer && <button type="button" className="ae-tool-button" title="Asset Store" aria-label="Open Asset Store" onClick={onOpenAssetStore}>
          <Sparkles />
        </button>}

        <label className="ae-snapping">
          <input
            type="checkbox"
            checked={snapping}
            onChange={(event) => onSnappingChange(event.target.checked)}
          />
          Snapping
        </label>
      </div>

      <div className="ae-workspace-tabs">
        {['Default', 'Learn', 'Standard', 'Small Screen'].map(
          (item) => (
            <button
              type="button"
              key={item}
              className={workspace === item ? 'active' : ''}
              onClick={() => setWorkspace(item)}
            >
              {item}
            </button>
          ),
        )}
      </div>
    </div>
  );
}

type ProjectPanelProps = {
  projectItems: WorkspaceProjectItem[];
  layers: EditorLayerProperties[];
  onRequestImport: () => void;
  onImportFiles: (files: File[]) => void;
  onAddMediaLayer: (item: WorkspaceProjectItem) => void;
  onDeleteItem: (item: WorkspaceProjectItem) => void;
  mediaUrls: Record<string, string>;
};

export function ProjectPanel({
  projectItems,
  layers,
  onRequestImport,
  onImportFiles,
  onAddMediaLayer,
  onDeleteItem,
  mediaUrls,
}: ProjectPanelProps) {
  const [search, setSearch] = useState('');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const draggingRef = useRef<{ id: string; x: number; y: number } | null>(null);

  const filteredItems = projectItems.filter((item) =>
    item.name.toLowerCase().includes(search.toLowerCase()),
  );
  const isItemUsed = (itemId: string) => {
    const item = projectItems.find((projectItem) => projectItem.id === itemId);
    return item?.type === 'composition' ||
      layers.some((layer) => layer.sourceId === itemId);
  };
  const selectedItem =
    projectItems.find((item) => item.id === selectedItemId) ?? null;
  const selectedItemUsed = selectedItem ? isItemUsed(selectedItem.id) : false;

  const handleFileDrop = (event: DragEvent<HTMLElement>) => {
    const files = Array.from(event.dataTransfer.files);
    if (!files.length) return;
    event.preventDefault();
    onImportFiles(files);
  };
  const deleteItem = (item: WorkspaceProjectItem) => {
    if (isItemUsed(item.id) && !window.confirm(`"${item.name}" is used by a layer. Remove it anyway?`)) {
      return;
    }
    onDeleteItem(item);
    if (selectedItemId === item.id) setSelectedItemId(null);
  };

  return (
    <section
      className="ae-panel ae-project-panel"
      onDoubleClick={(event) => {
        if (!(event.target as HTMLElement).closest('.ae-project-item')) onRequestImport();
      }}
      onDragOver={(event) => event.preventDefault()}
      onDrop={handleFileDrop}
    >
      <div className="ae-panel-heading">
        <span>Project</span>

        <div>
          <button
            type="button"
            title="Import footage"
            aria-label="Import media"
            onClick={onRequestImport}
          >
            <ArrowDownToLine size={14} />
          </button>

          <button
            type="button"
            title="New folder"
            disabled
          >
            <FolderPlus size={14} />
          </button>

          <button
            type="button"
            title="Panel options"
          >
            <PanelRight size={14} />
          </button>
        </div>
      </div>

      <div className="ae-project-preview">
        {selectedItem ? (
          <div className="ae-project-preview-content">
            <div className="ae-project-preview-thumbnail">
              {selectedItem.thumbnail ? (
                <img src={selectedItem.thumbnail} alt="" />
              ) : selectedItem.mediaType === 'video' && mediaUrls[selectedItem.id] ? (
                <video src={mediaUrls[selectedItem.id]} muted playsInline />
              ) : selectedItem.mediaType === 'audio' ? (
                <AudioLines size={22} />
              ) : selectedItem.type === 'composition' ? (
                <Video size={22} />
              ) : selectedItem.type === 'solid' ? (
                <Shapes size={22} />
              ) : (
                <Image size={22} />
              )}
            </div>
            <div className="ae-project-preview-info">
              <strong>{selectedItem.name}</strong>
              <span>
                {selectedItem.mediaType ?? selectedItem.type}
                {selectedItemUsed ? '' : ' · unused'}
              </span>
              <span>
                {selectedItem.width && selectedItem.height
                  ? `${selectedItem.width} × ${selectedItem.height}`
                  : ''}
                {selectedItem.duration ? ` · ${selectedItem.duration.toFixed(2)}s` : ''}
                {selectedItem.frameRate ? ` · ${selectedItem.frameRate} fps` : ''}
                {selectedItem.size ? ` · ${(selectedItem.size / 1024).toFixed(1)} KB` : ''}
              </span>
            </div>
          </div>
        ) : (
          <div className="ae-project-preview-content ae-project-preview-empty" />
        )}
      </div>

      <div className="ae-project-search">
        <Search size={13} />

        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search Project"
        />

      </div>

      <div className="ae-project-table-header">
        <span>Name</span>
        <span>Type</span>
        <span>Size</span>
        <span>Duration</span>
        <span>Frame Rate</span>
      </div>

      <div className="ae-project-list">
        {filteredItems.map((item) => (
          <button
            type="button"
            key={item.id}
            title={isItemUsed(item.id) ? item.name : `${item.name} (unused)`}
            className={`ae-project-item ${
              selectedItemId === item.id ? 'active' : ''
            } ${isItemUsed(item.id) ? '' : 'unused'}`}
            onClick={() => setSelectedItemId(item.id)}
            onDoubleClick={() => {
              if (item.mediaType && !item.missing) onAddMediaLayer(item);
            }}
            onPointerDown={(event) => {
              if (event.button !== 0 || !item.mediaType) return;
              event.currentTarget.setPointerCapture(event.pointerId);
              draggingRef.current = { id: item.id, x: event.clientX, y: event.clientY };
            }}
            onPointerMove={(event) => {
              const start = draggingRef.current;
              if (!start || Math.hypot(event.clientX - start.x, event.clientY - start.y) < 6) return;
              setDraggingId(item.id);
            }}
            onPointerUp={(event) => {
              const start = draggingRef.current;
              draggingRef.current = null;
              setDraggingId(null);
              if (!start || start.id !== item.id || Math.hypot(event.clientX - start.x, event.clientY - start.y) < 6) return;
              const target = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-media-dropzone]');
              const media = projectItems.find((candidate) => candidate.id === item.id);
              if (target && media?.mediaType && !media.missing) onAddMediaLayer(media);
            }}
            onKeyDown={(event) => {
              if (event.key !== 'Delete') return;
              event.preventDefault();
              event.stopPropagation();
              deleteItem(item);
            }}
            style={{ touchAction: 'none', userSelect: 'none', cursor: draggingId === item.id ? 'grabbing' : undefined }}
          >
            <span className={`ae-file-icon ${item.mediaType ?? item.type}`}>
              {item.type === 'solid' ? (
                <Shapes size={13} />
              ) : item.type === 'composition' ? (
                <Video size={13} />
              ) : item.mediaType === 'video' ? (
                <Video size={13} />
              ) : item.mediaType === 'audio' ? (
                <AudioLines size={13} />
              ) : (
                <Image size={13} />
              )}
            </span>

            <span className="ae-project-item-name">
              {item.name}
            </span>

            <span className="ae-project-item-type">{item.type}</span>
            <span>{item.size ? `${(item.size / 1024).toFixed(0)} KB` : '—'}</span>
            <span>{item.duration ? `${item.duration.toFixed(2)}s` : '—'}</span>
            <span>{item.frameRate ? `${item.frameRate} fps` : '—'}</span>
          </button>
        ))}

        {filteredItems.length === 0 && (
          <div className="ae-project-empty" onDoubleClick={onRequestImport}>
            No project items. Double-click to import.
          </div>
        )}
      </div>

      <div className="ae-project-footer">
        <span>8 bpc</span>
        <span>{projectItems.length} Items</span>
      </div>
    </section>
  );
}

type RightPanelStackProps = {
  selectedLayer: EditorLayerProperties | null;
  requestOpenAssetStore?: boolean;
  onAssetStoreRequestHandled?: () => void;
  onChange: (updates: Partial<EditorLayerProperties>) => void;
  onLiveChange: (
    updates: Partial<EditorLayerProperties>,
    keyframeProperties?: AnimatedPropertyName[],
  ) => void;
  onBeginEdit: () => () => void;
  onFlip?: (axis: 'horizontal' | 'vertical') => void;
  animation?: LayerAnimation;
  onDeleteKeyframes?: (propertyNames: AnimatedPropertyName[]) => void;
  onDeleteKeyframe?: (propertyName: AnimatedPropertyName, keyframeId: string) => void;
  onUpdateKeyframe?: (
    propertyName: AnimatedPropertyName,
    keyframeId: string,
    updates: Partial<Pick<Keyframe, 'time' | 'value' | 'interpolation' | 'easing'>>,
  ) => void;
  onResetProperty?: (propertyNames: AnimatedPropertyName[]) => void;
  onResetTransform?: () => void;
  onToggleEffect?: (effectId: string) => void;
  onRemoveEffect?: (effectId: string) => void;
  onUpdateEffect?: (effectId: string, properties: Record<string, number | boolean | string>, propertyKeyframes?: Record<string, import('../../project/project.types').Keyframe[]>) => void;
  onEffectAction?: (effectId: string, action: EffectStackAction) => void;
  onApplyEffect?: (name: string) => void;
  assetPreviewUrl?: string;
  currentTime: number;
  duration: number;
  fps: number;
  onSeekTime: (time: number) => void;
  isPlaying: boolean;
  isMuted: boolean;
  zoom: number;
  onTogglePlayback: () => void;
  onStopPlayback: () => void;
  onToggleMute: () => void;
  onZoomChange: (zoom: number) => void;
};

export function RightPanelStack({
  selectedLayer,
  onChange,
  onLiveChange,
  onBeginEdit,
  onFlip,
  animation,
  onDeleteKeyframes,
  onDeleteKeyframe,
  onUpdateKeyframe,
  onResetProperty,
  onResetTransform,
  onToggleEffect,
  onRemoveEffect,
  onUpdateEffect,
  onEffectAction,
  currentTime,
  duration,
  fps,
  onSeekTime,
  isPlaying,
  isMuted,
  zoom,
  onTogglePlayback,
  onStopPlayback,
  onToggleMute,
  onZoomChange,
}: RightPanelStackProps) {
  const [expanded, setExpanded] = useState<string[]>([
    'Preview',
    'Properties',
  ]);
  const [expandedEffects, setExpandedEffects] = useState<string[]>([]);
  const [effectMenu, setEffectMenu] = useState<string | null>(null);

  const toggle = (name: string) => {
    setExpanded((current) =>
      current.includes(name)
        ? current.filter((item) => item !== name)
        : [...current, name],
    );
  };

  const sections = [
    'Preview',
    'Info',
    'Audio',
    'Applied Effects',
    'Effects & Presets',
    'Align',
    'Tracker',
    'Wiggler',
    'Libraries',
    'Properties',
  ];

  return (
    <aside className="ae-right-stack">
      {sections.map((section) => {
        const isOpen = expanded.includes(section);

        return (
          <section className="ae-panel ae-right-panel" key={section}>
            <button
              type="button"
              className="ae-panel-heading ae-collapsible-heading"
              onClick={() => toggle(section)}
            >
              <span>{section}</span>
              <ChevronDown
                size={13}
                className={isOpen ? '' : 'collapsed'}
              />
            </button>

            {isOpen && (
              <div className="ae-right-panel-content">
                {section === 'Preview' && (
                  <div className="ae-preview-transport">
                    <button
                      className="preview-control-button"
                      type="button"
                      title={isMuted ? 'Unmute audio' : 'Mute audio'}
                      aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
                      aria-pressed={isMuted}
                      onClick={onToggleMute}
                    >
                      <MaterialIcon name={isMuted ? 'volume_off' : 'volume_up'} size={14} />
                    </button>
                    <button
                      className={`preview-control-button ${isPlaying ? 'is-active' : ''}`}
                      type="button"
                      onClick={onTogglePlayback}
                      title={isPlaying ? 'Pause' : 'Play'}
                      aria-label={isPlaying ? 'Pause' : 'Play'}
                    >
                      <MaterialIcon name={isPlaying ? 'pause' : 'play_arrow'} size={14} />
                    </button>
                    <button
                      className="preview-control-button"
                      type="button"
                      title="Stop"
                      aria-label="Stop"
                      onClick={onStopPlayback}
                    >
                      <MaterialIcon name="stop" size={14} />
                    </button>
                    <span className="ae-preview-time">{currentTime.toFixed(2)} s</span>
                    <button
                      className="preview-control-button"
                      type="button"
                      title="Zoom out"
                      aria-label="Zoom out"
                      onClick={() => onZoomChange(zoom <= 0 ? 25 : Math.max(6, Math.round(zoom / 1.25)))}
                    >
                      <MaterialIcon name="zoom_out" size={14} />
                    </button>
                    <span>{zoom <= 0 ? 'Fit' : zoom + '%'}</span>
                    <button
                      className="preview-control-button"
                      type="button"
                      title="Zoom in"
                      aria-label="Zoom in"
                      onClick={() => onZoomChange(zoom <= 0 ? 100 : Math.min(800, Math.round(zoom * 1.25)))}
                    >
                      <MaterialIcon name="zoom_in" size={14} />
                    </button>
                  </div>
                )}

                {section === 'Info' && <InfoReadout />}

                {section === 'Audio' && (
                  <div className="ae-audio-meter">
                    <AudioLines size={22} />
                    <div className="ae-audio-meter-track">
                      <span />
                    </div>
                    <span>0.0 dB</span>
                  </div>
                )}

                {section === 'Applied Effects' && (
                  <div className="ae-effects-tree">
                    {!selectedLayer ? (
                      <div className="ae-placeholder-panel">Select a layer to see its effects</div>
                    ) : (selectedLayer.effects?.length ?? 0) === 0 ? (
                      <div className="ae-placeholder-panel">No effects on this layer</div>
                    ) : selectedLayer.effects?.map((effect) => (
                      <AppliedEffect
                        key={effect.id}
                        layerId={selectedLayer.id}
                        effect={effect}
                        locked={Boolean(selectedLayer.locked)}
                        expanded={expandedEffects.includes(effect.id)}
                        menuOpen={effectMenu === effect.id}
                        currentTime={currentTime}
                        fps={fps}
                        onSeekTime={onSeekTime}
                        onToggleExpanded={() => setExpandedEffects((current) => current.includes(effect.id) ? current.filter((id) => id !== effect.id) : [...current, effect.id])}
                        onToggleMenu={() => setEffectMenu((current) => current === effect.id ? null : effect.id)}
                        onAction={(action) => {
                          onEffectAction?.(effect.id, action);
                          setEffectMenu(null);
                        }}
                        onToggleEffect={() => onToggleEffect?.(effect.id)}
                        onRemoveEffect={() => {
                          onRemoveEffect?.(effect.id);
                          setEffectMenu(null);
                        }}
                        onUpdateEffect={(properties, propertyKeyframes) => onUpdateEffect?.(effect.id, properties, propertyKeyframes)}
                        onBeginEdit={onBeginEdit}
                      />
                    ))}
                  </div>
                )}

                {section === 'Effects & Presets' && (
                  <div className="ae-effects-tree">
                    <div className="ae-effects-search">
                      <Search size={13} />
                      <input placeholder="Search Effects & Presets" />
                    </div>

                    {[
                      'Animation Presets',
                      '3D Channel',
                      'Audio',
                      'Blur & Sharpen',
                      'Color Correction',
                      'Distort',
                      'Generate',
                      'Keying',
                      'Perspective',
                      'Stylize',
                    ].map((item) => (
                      <button type="button" key={item}>
                        <ChevronDown size={12} />
                        {item}
                      </button>
                    ))}
                  </div>
                )}

                {section === 'Align' && (
                  <div className="ae-align-controls">
                    <button type="button" title="Align left">
                      <AlignCenter size={15} />
                    </button>
                    <button type="button" title="Align center">
                      <AlignCenter size={15} />
                    </button>
                    <button type="button" title="Align right">
                      <AlignCenter size={15} />
                    </button>
                    <span>Align Layers</span>
                  </div>
                )}

                {['Tracker', 'Wiggler', 'Libraries'].includes(section) && (
                  <div className="ae-placeholder-panel">
                    {section} panel
                  </div>
                )}

                {section === 'Properties' && (
                  selectedLayer ? (
                    <PropertiesPanel
                      selectedLayer={selectedLayer}
                      onChange={onChange}
                      onLiveChange={onLiveChange}
                      onBeginEdit={onBeginEdit}
                      onFlip={onFlip}
                      animation={animation}
                      onDeleteKeyframes={onDeleteKeyframes}
                      onDeleteKeyframe={onDeleteKeyframe}
                      onUpdateKeyframe={onUpdateKeyframe}
                      currentTime={currentTime}
                      duration={duration}
                      fps={fps}
                      onSeekTime={onSeekTime}
                      onResetProperty={onResetProperty}
                      onResetTransform={onResetTransform}
                    />
                  ) : (
                    <div className="ae-placeholder-panel">
                      Select a layer to edit its properties.
                    </div>
                  )
                )}
              </div>
            )}
          </section>
        );
      })}
    </aside>
  );
}
