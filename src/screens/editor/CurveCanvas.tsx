import { useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import { easeAt } from '../../engine/bezier';
import type { Curve } from '../../engine/bezier';
import type { Animation, Keyframe, LayerField } from '../../engine/layerFields';
import { formatTimecode } from '../../engine/timecode';
import { snapToFrame } from '../../engine/timeline';
import { useEditorStore } from '../../store/editorStore';
import { commitAnimation, moveKey, same, setAnimation } from '../../store/keyframeEdit';

interface Props {
  layerId: string;
  animation: Animation;
  fields: readonly LayerField[];
  field: LayerField;
  /** Second channel drawn faintly. */
  ghost?: LayerField;
  index: number;
  easy: boolean;
  time: number;
  onSelect: (time: number) => void;
}

interface Drag {
  target: string;
  x: number;
  y: number;
  before: Animation;
  after: Animation;
  from: number;
}

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

export function CurveCanvas(p: Props) {
  const fps = useEditorStore((s) => s.project.fps);
  const frames: Keyframe[] = p.animation[p.field] ?? [];
  const [view, setView] = useState(() => {
    const ts = frames.map((k) => k.time);
    const vs = frames.map((k) => k.value);
    const dt = Math.max(1, Math.max(...ts) - Math.min(...ts));
    const dv = Math.max(1, Math.max(...vs) - Math.min(...vs));
    return { t: Math.min(...ts) - dt * 0.1, dt: dt * 1.2, v: Math.min(...vs) - dv * 0.3, dv: dv * 1.6 };
  });
  const drag = useRef<Drag | null>(null);
  const touches = useRef(new Map<number, { x: number; y: number }>());
  const [toast, setToast] = useState<string | null>(null);
  const a = frames[p.index];
  const b = frames[p.index + 1];
  if (!a || !b) return null;

  // Screen position in percent.
  const px = (t: number): number => (p.easy ? (t - a.time) / (b.time - a.time) : (t - view.t) / view.dt) * 100;
  const py = (v: number): number => 100 - ((v - view.v) / view.dv) * 100;
  const seg = (k0: Keyframe, k1: Keyframe, x: number, y: number): [number, number] =>
    p.easy
      ? [x * 100, 100 - y * 100]
      : [px(k0.time + x * (k1.time - k0.time)), py(k0.value + y * (k1.value - k0.value))];

  const d = frames
    .slice(0, -1)
    .map((k0, i) => {
      const k1 = frames[i + 1];
      if (p.easy && i !== p.index) return '';
      const mode = k0.mode ?? 'linear';
      if (mode === 'hold') return `M${seg(k0, k1, 0, 0)}L${seg(k0, k1, 1, 0)}L${seg(k0, k1, 1, 1)}`;
      const points = Array.from({ length: 31 }, (_, n) => {
        const x = n / 30;
        const y = mode === 'bezier' && k0.curve ? easeAt(k0.curve, x) : x;
        return seg(k0, k1, x, y).join(' ');
      });
      return `M${points.join('L')}`;
    })
    .join('');

  const ghost = (p.ghost && p.animation[p.ghost]) || [];
  const ghostPath = ghost.map((k, i) => `${i === 0 ? 'M' : 'L'}${px(k.time)} ${py(k.value)}`).join('');

  const spread = (): number => {
    const [m, n] = [...touches.current.values()];
    return Math.max(10, Math.hypot(m.x - n.x, m.y - n.y));
  };
  const zoom = (z: number) =>
    setView((o) => ({ t: o.t + (o.dt * (1 - z)) / 2, dt: o.dt * z, v: o.v + (o.dv * (1 - z)) / 2, dv: o.dv * z }));

  const curve: Curve = a.mode === 'bezier' && a.curve ? a.curve : [0.25, 0.25, 0.75, 0.75];
  const h1 = seg(a, b, curve[0], curve[1]);
  const h2 = seg(a, b, curve[2], curve[3]);
  const k1 = seg(a, b, 0, 0);
  const k2 = seg(a, b, 1, 1);
  const keys: [number, number][] = p.easy ? [k1, k2] : frames.map((k) => [px(k.time), py(k.value)]);

  const down = (e: PointerEvent<HTMLDivElement>) => {
    touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (touches.current.size > 1) {
      // A second finger starts a pinch: drop the current drag.
      const g = drag.current;
      if (g && g.after !== g.before) setAnimation(p.layerId, g.before);
      drag.current = null;
      setToast(null);
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }
    const el = e.target as HTMLElement;
    const target = el.dataset.t ?? 'pan';
    const k = target.startsWith('k') ? frames[Number(target.slice(1))] : undefined;
    if (k) p.onSelect(k.time);
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { target, x: e.clientX, y: e.clientY, before: p.animation, after: p.animation, from: k?.time ?? 0 };
  };

  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (touches.current.size > 1 && touches.current.has(e.pointerId)) {
      const old = spread();
      touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (!p.easy) zoom(old / spread());
      return;
    }
    const g = drag.current;
    if (!g) return;
    const r = e.currentTarget.getBoundingClientRect();
    const fx = (e.clientX - r.left) / r.width;
    const fy = 1 - (e.clientY - r.top) / r.height;
    const t = view.t + fx * view.dt;
    const v = view.v + fy * view.dv;
    if (g.target === 'pan') {
      if (p.easy) return;
      const dx = ((e.clientX - g.x) / r.width) * view.dt;
      const dy = ((e.clientY - g.y) / r.height) * view.dv;
      g.x = e.clientX;
      g.y = e.clientY;
      setView((o) => ({ ...o, t: o.t - dx, v: o.v + dy }));
      return;
    }
    if (g.target.startsWith('k')) {
      if (p.easy) return;
      const to = snapToFrame(Math.max(0, t), fps);
      // Keys do not merge while dragging past each other.
      const taken = (g.before[p.field] ?? []).some((k) => !same(k.time, g.from) && same(k.time, to));
      if (taken) return;
      g.after = moveKey(g.before, p.fields, g.from, to, p.field, v);
      p.onSelect(to);
      setToast(`X:${formatTimecode(to, fps)}  Y:${v.toFixed(2)}`);
    } else {
      const x = clamp(p.easy ? fx : (t - a.time) / (b.time - a.time), 0, 1);
      const rise = b.value - a.value;
      const first = g.target === 'h1';
      const oldY = first ? curve[1] : curve[3];
      const y = clamp(p.easy ? fy : rise === 0 ? oldY : (v - a.value) / rise, -1, 2);
      const next: Curve = first ? [x, y, curve[2], curve[3]] : [curve[0], curve[1], x, y];
      const after = { ...g.before };
      for (const f of p.fields) {
        after[f] = g.before[f]?.map((k) => (same(k.time, a.time) ? { ...k, mode: 'bezier', curve: next } : k));
        if (!after[f]) delete after[f];
      }
      g.after = after;
    }
    setAnimation(p.layerId, g.after);
  };

  const up = (e: PointerEvent<HTMLDivElement>) => {
    touches.current.delete(e.pointerId);
    const g = drag.current;
    drag.current = null;
    setToast(null);
    if (g && g.after !== g.before) commitAnimation(p.layerId, g.before, g.after);
  };

  const dot = (name: string, at: [number, number], className: string) => (
    <span key={name} data-t={name} className={className} style={{ left: `${at[0]}%`, top: `${at[1]}%` }} />
  );

  return (
    <div className="curve__graph">
      {p.easy ? <span>({b.value.toFixed(2)})</span> : null}
      <div
        className="cgrid"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onWheel={(e) => {
          const z = e.deltaY > 0 ? 1.15 : 1 / 1.15;
          if (!p.easy) {
            setView((o) => ({ t: o.t + (o.dt * (1 - z)) / 2, dt: o.dt * z, v: o.v + (o.dv * (1 - z)) / 2, dv: o.dv * z }));
          }
        }}
      >
        <svg viewBox="0 0 100 100" preserveAspectRatio="none">
          {p.easy ? null : <path className="cgrid__guide" d={`M0 ${k1[1]}H${k1[0]}V100`} />}
          <path className="cgrid__ghost" d={ghostPath} />
          <path d={d} />
          <path className="cgrid__arm" d={`M${k1}L${h1}M${k2}L${h2}`} />
          <path className="cgrid__head" d={`M${px(p.time)} 0V100`} />
        </svg>
        {keys.map((at, i) => {
          const n = p.easy ? p.index + i : i;
          return dot(`k${n}`, at, n === p.index ? 'cgrid__key is-on' : 'cgrid__key');
        })}
        {dot('h1', h1, 'cgrid__handle')}
        {dot('h2', h2, 'cgrid__handle')}
      </div>
      {p.easy ? <span>({a.value.toFixed(2)})</span> : null}
      {toast ? <div className="ktoast">{toast}</div> : null}
    </div>
  );
}
