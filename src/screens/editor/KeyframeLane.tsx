import { Waveform } from './Waveform';
import './curve.css';
import { useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import { t } from '../../i18n';
import { rowKeyframeTimes, toggleKeyframeAt } from '../../engine/animation';
import type { Animation, LayerField } from '../../engine/layerFields';
import type { Layer } from '../../engine/layers';
import { formatTimecode } from '../../engine/timecode';
import { snapToFrame } from '../../engine/timeline';
import { useEditorStore } from '../../store/editorStore';
import { useInspectorUi } from '../../store/inspectorUiStore';
import { commitAnimation, moveKey, same, setAnimation } from '../../store/keyframeEdit';
import { keyTime, toggleRowKeyframe } from '../../store/layerActions';
import { useTimeStore } from '../../store/timeStore';
import { MinusCircleIcon, PlusCircleIcon } from './propIcons';

interface Props {
  layer: Layer;
  fields: readonly LayerField[];
  rowKey: string;
}

interface Drag {
  x: number;
  from: number;
  to: number;
  before: Animation;
  after: Animation;
}

/** Keyframe strip over the layer's own time span: tap to add or select, drag to move. */
export function KeyframeLane({ layer, fields, rowKey }: Props) {
  const time = useTimeStore((s) => s.time);
  const fps = useEditorStore((s) => s.project.fps);
  const sel = useInspectorUi((s) => s.keySel);
  const drag = useRef<Drag | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const times = rowKeyframeTimes(layer, fields);
  const percent = (v: number): number => ((v - layer.start) / layer.duration) * 100;
  const here = times.some((v) => same(v, keyTime()));
  const select = (at: number) =>
    useInspectorUi.getState().setKeySel({ layerId: layer.id, rowKey, time: at });

  const press = useRef<{ id: number; x: number; y: number; at: number } | null>(null);
  const pressDown = (e: PointerEvent<HTMLDivElement>) => {
    press.current = { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp };
  };
  const tapEmpty = (e: PointerEvent<HTMLDivElement>) => {
    const s = press.current;
    press.current = null;
    if (!s || s.id !== e.pointerId || e.timeStamp - s.at >= 500) return;
    if (Math.hypot(e.clientX - s.x, e.clientY - s.y) >= 6) return;
    const r = e.currentTarget.getBoundingClientRect();
    const f = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const at = snapToFrame(layer.start + f * layer.duration, fps);
    if (times.some((v) => same(v, at))) return;
    const patch = toggleKeyframeAt(layer, fields, at);
    if (patch.animation) commitAnimation(layer.id, layer.animation, patch.animation);
  };

  const move = (e: PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    const track = e.currentTarget.parentElement;
    if (!d || !track) return;
    const delta = ((e.clientX - d.x) / track.clientWidth) * layer.duration;
    const to = snapToFrame(
      Math.min(layer.start + layer.duration, Math.max(layer.start, d.from + delta)),
      fps,
    );
    if (same(to, d.to)) return;
    d.to = to;
    d.after = moveKey(d.before, fields, d.from, to);
    setAnimation(layer.id, d.after);
    select(to);
    const value = d.after[fields[0]]?.find((k) => same(k.time, to))?.value ?? 0;
    setToast(`X:${formatTimecode(to, fps)}  Y:${value.toFixed(2)}`);
  };

  const up = () => {
    const d = drag.current;
    drag.current = null;
    setToast(null);
    if (d && d.after !== d.before) commitAnimation(layer.id, d.before, d.after);
  };

  return (
    <div className="klane">
      <button
        type="button"
        className="klane__add"
        aria-label={here ? 'Remove keyframe' : 'Add keyframe'}
        onClick={() => toggleRowKeyframe(layer.id, rowKey)}
      >
        {here ? <MinusCircleIcon /> : <PlusCircleIcon />}
      </button>
      <div className="klane__track klane__track--green" onPointerDown={pressDown} onPointerUp={tapEmpty} onPointerCancel={() => (press.current = null)}>
        {/volume/i.test(rowKey) ? <Waveform layer={layer} /> : null}
        <span className="klane__label">{t('keyFrames')}</span>
        <span className="klane__head" style={{ left: `${percent(time)}%` }} />
        {times.map((v, i) => (
          <button
            key={i}
            type="button"
            aria-label="Keyframe"
            className={
              sel?.rowKey === rowKey && sel.layerId === layer.id && same(sel.time, v)
                ? 'klane__key is-on'
                : 'klane__key'
            }
            style={{ left: `${percent(v)}%` }}
            onPointerDown={(e) => {
              e.stopPropagation();
              e.currentTarget.setPointerCapture(e.pointerId);
              useTimeStore.getState().pause();
              select(v);
              const before = layer.animation;
              drag.current = { x: e.clientX, from: v, to: v, before, after: before };
            }}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
          />
        ))}
      </div>
      {toast ? <div className="ktoast">{toast}</div> : null}
    </div>
  );
}
