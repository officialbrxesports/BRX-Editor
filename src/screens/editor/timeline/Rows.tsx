import { useRef, useState } from 'react';
import type { PointerEvent, RefObject } from 'react';
import { t } from '../../../i18n';
import type { Layer } from '../../../engine/layers';
import { moveToLevel } from '../../../engine/reparent';
import { arrange, childrenOf } from '../../../engine/tree';
import { useEditorStore } from '../../../store/editorStore';
import { commitLayers } from '../../../store/hierarchy';
import { useHierarchy } from '../../../store/levelStore';
import { useTimeStore } from '../../../store/timeStore';
import { Clip } from './Clip';
import { Pill } from './RowControls';
import { ROW } from './points';

interface Lift {
  id: string;
  from: number;
  to: number;
  /** Group the row would be dropped into, 'parent', or null. */
  into: string | null;
}

interface Props {
  rows: Layer[];
  content: RefObject<HTMLDivElement | null>;
  selected: boolean;
}

export function Rows({ rows, content, selected }: Props) {
  const [lift, setLift] = useState<Lift | null>(null);
  const [scroll, setScroll] = useState(0);
  const y = useRef(0);
  const box = useRef<HTMLDivElement>(null);

  // Rows slide to make room for the lifted one.
  const order = [...rows];
  if (lift && lift.into === null) order.splice(lift.to, 0, ...order.splice(lift.from, 1));
  const topOf = (id: string) => order.findIndex((l) => l.id === id) * ROW + 3;
  // Only the rows near the visible part are built (200 layers stay smooth).
  const first = Math.max(0, Math.floor(scroll / ROW) - 4);
  const visible = rows.filter((l) => {
    const i = topOf(l.id) / ROW;
    return (i >= first && i < first + 24) || l.id === lift?.id;
  });

  const move = (e: PointerEvent) => {
    const list = box.current;
    if (!lift || !list) return;
    const rect = list.getBoundingClientRect();
    if (e.clientY > rect.bottom - 30) list.scrollTop += 8;
    if (e.clientY < rect.top + 30) list.scrollTop -= 8;
    const at = e.clientY - rect.top + list.scrollTop;
    const to = Math.min(rows.length - 1, Math.max(0, Math.round(lift.from + (e.clientY - y.current) / ROW)));
    // The middle of a group row means "into the group"; above the first row inside one means "out".
    const under = rows[Math.floor(at / ROW)];
    const middle = (at % ROW) / ROW;
    let into: string | null = null;
    if (under && under.kind === 'group' && under.id !== lift.id && middle > 0.25 && middle < 0.75) into = under.id;
    if (useHierarchy.getState().level !== null && at < 0) into = 'parent';
    setLift({ ...lift, to, into });
  };

  const drop = () => {
    if (!lift) return;
    setLift(null);
    const { project } = useEditorStore.getState();
    const before = project.layers;
    const { level } = useHierarchy.getState();
    if (lift.into !== null) {
      const parent = before.find((l) => l.id === level)?.parentId ?? null;
      const target = lift.into === 'parent' ? parent : lift.into;
      commitLayers('Move to Group', before, moveToLevel(before, lift.id, target, useTimeStore.getState().time, project));
      return;
    }
    if (lift.to === lift.from) return;
    // The top row is the top-most layer, which is last in the array.
    const ids = childrenOf(before, level).map((l) => l.id).reverse();
    ids.splice(lift.to, 0, ...ids.splice(lift.from, 1));
    commitLayers('Move Layer', before, arrange(before, level, ids.reverse()));
  };

  const parentName = () => {
    const { layers } = useEditorStore.getState().project;
    const group = layers.find((l) => l.id === useHierarchy.getState().level);
    return layers.find((l) => l.id === group?.parentId)?.name ?? 'Root';
  };

  return (
    <div className="tld-rows" ref={box} onScroll={(e) => setScroll(e.currentTarget.scrollTop)}>
      {lift?.into === 'parent' ? <div className="tld-parent">{`${t('parentBar')}: ${parentName()}`}</div> : null}
      <div className="tld-rows__inner" style={{ height: rows.length * ROW + 60 }}>
        {selected && rows.length === 1 ? (
          <button type="button" className="tld-back" aria-label={t('back')} onClick={() => useEditorStore.getState().selectLayer(null)}>â€¹</button>
        ) : null}
        <div className="tld-content" ref={content}>
          {visible.map((l) => (
            <Clip key={l.id} layer={l} top={topOf(l.id)} handles={selected} />
          ))}
        </div>
        {visible.map((l) => (
          <div key={l.id} className={lift?.id === l.id ? 'tld-side is-lifted' : lift?.into === l.id ? 'tld-side is-drop' : 'tld-side'}>
            <Pill layer={l} top={topOf(l.id)} />
            <button
              type="button"
              className="tld-grip"
              style={{ top: topOf(l.id), height: ROW - 6 }}
              aria-label={t('helpReorder')}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.currentTarget.setPointerCapture(e.pointerId);
                y.current = e.clientY;
                const from = rows.findIndex((r) => r.id === l.id);
                setLift({ id: l.id, from, to: from, into: null });
              }}
              onPointerMove={move}
              onPointerUp={drop}
              onPointerCancel={() => setLift(null)}
            >
              â‰¡
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
