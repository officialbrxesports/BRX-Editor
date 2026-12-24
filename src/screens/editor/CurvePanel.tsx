import './curve.css';
import { useState } from 'react';
import { commitAnimation, same } from '../../store/keyframeEdit';
import { EditorPropRow } from './EditorPropRow';
import { CurveCanvas } from './CurveCanvas';
import { KeyframeLane } from './KeyframeLane';
import { t } from '../../i18n';
import type { Curve, KeyMode } from '../../engine/bezier';
import { easeAt } from '../../engine/bezier';
import { useBackHandler } from '../../platform/useBackHandler';
import { useEditorStore } from '../../store/editorStore';
import { useInspectorUi } from '../../store/inspectorUiStore';
import { ROW_DEFS } from '../../engine/propertyRows';
import { setSegmentCurve } from '../../store/layerActions';
import { useTimeStore } from '../../store/timeStore';
import { UndoRedo } from './UndoRedo';

interface Preset {
  id: string;
  mode: KeyMode;
  curve: Curve;
}

const PRESETS: readonly Preset[] = [
  { id: 'Linear', mode: 'linear', curve: [0, 0, 1, 1] },
  { id: 'Ease In', mode: 'bezier', curve: [0.42, 0, 1, 1] },
  { id: 'Ease Out', mode: 'bezier', curve: [0, 0, 0.58, 1] },
  { id: 'Ease In-Out', mode: 'bezier', curve: [0.42, 0, 0.58, 1] },
  { id: 'Hold', mode: 'hold', curve: [0, 0, 1, 1] },
];

function path(p: Preset): string {
  if (p.mode === 'hold') return 'M0 100H100V0';
  const points = Array.from({ length: 41 }, (_, i) => {
    const x = i / 40;
    return `${x * 100} ${100 - easeAt(p.curve, x) * 100}`;
  });
  return `M${points.join('L')}`;
}

let clipboard: { mode: KeyMode; curve: Curve } | null = null;

export function CurvePanel({ layerId, rowKey }: { layerId: string; rowKey: string }) {
  const frac = useEditorStore((s) => s.inspectorFrac);
  const layer = useEditorStore((s) => s.project.layers.find((l) => l.id === layerId));
  const time = useTimeStore((s) => s.time);
  const close = () => useInspectorUi.getState().setCurveRow(null);
  useBackHandler(() => {
    close();
    return true;
  });

  const [easy, setEasy] = useState(false);
  const [menu, setMenu] = useState(false);
  const [channel, setChannel] = useState(0);
  const [both, setBoth] = useState(false);
  const sel = useInspectorUi((s) => s.keySel);
  const fields = ROW_DEFS[rowKey]?.fields ?? [];
  const field = fields[channel] ?? fields[0];
  const frames = (field && layer?.animation[field]) || [];
  // The selected key, else the segment under the playhead.
  const picked = sel?.rowKey === rowKey ? frames.findIndex((k) => same(k.time, sel.time)) : -1;
  const next = frames.findIndex((k) => k.time > time + 1e-4);
  const found = picked >= 0 ? picked : (next < 0 ? frames.length - 1 : next) - 1;
  const index = Math.max(0, Math.min(found, frames.length - 2));
  const a = frames[index];
  const b = frames[index + 1];
  const shown: Preset | null =
    a && b ? { id: '', mode: a.mode ?? 'linear', curve: a.curve ?? [0, 0, 1, 1] } : null;
  const active = PRESETS.find(
    (p) => shown && p.mode === shown.mode && (p.mode !== 'bezier' || p.curve.join() === shown.curve.join()),
  );

  const pasteAll = () => {
    if (!layer || !clipboard) return;
    const copied = clipboard;
    const after = { ...layer.animation };
    for (const f of fields) {
      after[f] = layer.animation[f]?.map((k) => ({ ...k, ...copied }));
      if (!after[f]) delete after[f];
    }
    commitAnimation(layerId, layer.animation, after);
  };
  const item = (key: 'toEasy' | 'toAdvanced' | 'copyCurve' | 'pasteCurve' | 'pasteAll', run: () => void, off = false) => (
    <button
      type="button"
      disabled={off}
      onClick={() => {
        run();
        setMenu(false);
      }}
    >
      {t(key)}
    </button>
  );

  return (
    <aside className="inspector" style={{ width: `${frac * 100}%` }}>
      <header className="curve__header">
        <button type="button" className="curve__back" onClick={close}>←</button>
        <h2 className="curve__title">{t('curveEditor')}</h2>
        <UndoRedo className="inspector__ur" />
      </header>
      {layer && field ? <EditorPropRow layer={layer} fields={fields} rowKey={rowKey} /> : null}
      {layer ? <KeyframeLane layer={layer} fields={fields} rowKey={rowKey} /> : null}
      {a && b && shown ? (
        <div className="curve__body">
          <div className="curve__tools">
            <button type="button" onClick={() => setMenu(!menu)}>≡</button>
            {fields.length > 1
              ? ['X', 'Y'].map((name, n) => (
                  <button type="button" key={name} className={n === channel || both ? 'is-on' : ''} onClick={() => (n === channel ? setBoth(!both) : setChannel(n))}>
                    {name}
                  </button>
                ))
              : null}
          </div>
          {menu ? (
            <div className="curve__menu">
              {item(easy ? 'toAdvanced' : 'toEasy', () => setEasy(!easy))}
              {item('copyCurve', () => {
                clipboard = { mode: shown.mode, curve: shown.curve };
              })}
              {item('pasteCurve', () => {
                if (clipboard) setSegmentCurve(layerId, rowKey, a.time, clipboard.mode, clipboard.curve);
              }, clipboard === null)}
              {item('pasteAll', pasteAll, clipboard === null)}
            </div>
          ) : null}
          {easy ? (
          <div className="curve__presets">
            {PRESETS.map((p) => (
              <button
                type="button"
                key={p.id}
                aria-label={p.id}
                className={p === active ? 'curve__preset is-on' : 'curve__preset'}
                onClick={() => setSegmentCurve(layerId, rowKey, a.time, p.mode, p.curve)}
              >
                <svg viewBox="-8 -8 116 116"><path d={path(p)} /></svg>
              </button>
            ))}
          </div>
          ) : null}
          <CurveCanvas
            key={`${field}${easy}`}
            layerId={layerId}
            animation={layer?.animation ?? {}}
            fields={fields}
            field={field}
            ghost={both && !easy ? fields.find((f) => f !== field) : undefined}
            index={index}
            easy={easy}
            time={time}
            onSelect={(at) => useInspectorUi.getState().setKeySel({ layerId, rowKey, time: at })}
          />
        </div>
      ) : (
        <p className="curve__empty">{t('curveNeedKeys')}</p>
      )}
    </aside>
  );
}
