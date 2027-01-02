import '../curve.css';
import './dock.css';
import { useLayoutEffect, useRef } from 'react';
import { t } from '../../../i18n';
import type { Layer } from '../../../engine/layers';
import { PlusIcon } from '../../../components/icons';
import { formatTimecode } from '../../../engine/timecode';
import { childrenOf } from '../../../engine/tree';
import { useBackHandler } from '../../../platform/useBackHandler';
import { useEditorStore } from '../../../store/editorStore';
import { enterLevel } from '../../../store/hierarchy';
import { useImport } from '../../../store/importStore';
import { useHierarchy } from '../../../store/levelStore';
import { useTimeStore } from '../../../store/timeStore';
import { useTimeline } from '../../../store/timelineStore';
import { HelpOverlay } from '../HelpOverlay';
import { ActionPanel, MultiPanel } from './ActionPanel';
import { jump } from './points';
import { Rows } from './Rows';
import { Ruler } from './Ruler';
import { InfoBar, Timing, Toolbar } from './Toolbar';
import { useKeys } from './useKeys';
import { useScrub } from './useScrub';

function Breadcrumbs({ level }: { level: string }) {
  const layers = useEditorStore((s) => s.project.layers);
  const chain: Layer[] = [];
  for (let id: string | null | undefined = level; id && chain.length < 9; ) {
    const group = layers.find((l) => l.id === id);
    if (!group) break;
    chain.unshift(group);
    id = group.parentId;
  }
  useBackHandler(() => {
    enterLevel(chain.at(-2)?.id ?? null);
    return true;
  });
  return (
    <div className="tld-crumbs">
      <button type="button" onClick={() => enterLevel(null)}>Â« {t('tlProject')}</button>
      {chain.map((g) => (
        <button type="button" key={g.id} onClick={() => enterLevel(g.id)}>â€¹ {g.name}</button>
      ))}
    </div>
  );
}

export function TimelineDock() {
  const layers = useEditorStore((s) => s.project.layers);
  const fps = useEditorStore((s) => s.project.fps);
  const markers = useEditorStore((s) => s.project.bookmarks);
  const selectedId = useEditorStore((s) => s.selectedId);
  const level = useHierarchy((s) => s.level);
  const pps = useTimeline((s) => s.pps);
  const ids = useTimeline((s) => s.selectedIds);
  const help = useTimeline((s) => s.help);
  const dragging = useTimeline((s) => s.drag !== null);
  const percent = useImport((s) => s.percent);
  const dock = useRef<HTMLDivElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const rowsContent = useRef<HTMLDivElement>(null);
  const rulerContent = useRef<HTMLDivElement>(null);
  const markContent = useRef<HTMLDivElement>(null);
  const chip = useRef<HTMLSpanElement>(null);

  const level0 = childrenOf(layers, level);
  const selected = level0.find((l) => l.id === selectedId);
  // Top row = top-most layer. With one layer selected only its row stays.
  const rows = selected ? [selected] : [...level0].reverse();
  const multi = ids.filter((id) => layers.some((l) => l.id === id));

  const scrub = useScrub(area, (snapped) => area.current?.classList.toggle('is-snapped', snapped));
  useKeys(() => area.current?.clientWidth ?? 300);

  // Scrolling under the fixed playhead: transforms only, no React render per frame.
  useLayoutEffect(() => {
    const draw = (time: number) => {
      const half = (area.current?.clientWidth ?? 0) / 2;
      const x = half - time * pps;
      for (const ref of [rowsContent, rulerContent, markContent]) {
        if (ref.current) ref.current.style.transform = `translate3d(${x}px, 0, 0)`;
      }
      rowsContent.current?.style.setProperty('--scroll', `${96 - x}px`);
      if (chip.current) chip.current.textContent = formatTimecode(time, fps);
    };
    draw(useTimeStore.getState().time);
    const observer = new ResizeObserver(() => draw(useTimeStore.getState().time));
    if (area.current) observer.observe(area.current);
    const off = useTimeStore.subscribe((s) => draw(s.time));
    return () => {
      off();
      observer.disconnect();
    };
  });

  // The grip drags the border between the preview and the timeline.
  const resize = (y: number) => {
    const parent = dock.current?.parentElement?.getBoundingClientRect();
    if (parent && parent.height > 0) useEditorStore.getState().setBarFrac((y - parent.top) / parent.height);
  };

  return (
    <>
    <div className="tld" ref={dock}>
      <div
        className="tld-resize"
        onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
        onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && resize(e.clientY)}
      />
      {dragging ? <InfoBar /> : <Toolbar width={() => area.current?.clientWidth ?? 300} />}
      {level !== null ? <Breadcrumbs level={level} /> : null}
      {selected ? (
        <div className="tld-title">
          <span>{selected.name}</span>
          <button type="button" aria-label={t('tlDuplicate')} onClick={() => useEditorStore.getState().duplicateSelectedLayer()}>â§‰</button>
          <button type="button" aria-label={t('delete')} onClick={() => useEditorStore.getState().deleteSelectedLayer()}>ðŸ—‘</button>
          <Timing id={selected.id} />
        </div>
      ) : null}
      <div className={selected ? 'tld-area tld-area--one' : 'tld-area'} ref={area} {...scrub}>
        <div className="tld-time">
          <button type="button" aria-label="Previous point" onClick={() => jump(-1)}>â€¹</button>
          <span ref={chip} />
          <button type="button" aria-label="Next point" onClick={() => jump(1)}>â€º</button>
        </div>
        <Ruler content={rulerContent} />
        <Rows rows={rows} content={rowsContent} selected={selected !== undefined} />
        <div className="tld-lines">
          <div className="tld-content" ref={markContent}>
            {(markers ?? []).map((m) => (
              <i key={m} className="tld-line" style={{ left: m * pps }} />
            ))}
          </div>
        </div>
        <i className="tld-head" />
        {percent !== null ? <span className="tld-loading">Loading {percent}%</span> : null}
      </div>
      {multi.length > 0 ? <MultiPanel ids={multi} /> : selected ? <ActionPanel key={selected.id} layer={selected} /> : null}
      {multi.length === 0 && !selected ? (
        <button type="button" className="tld-add" aria-label="New layer" onClick={() => useEditorStore.getState().openNewLayer()}>
          <PlusIcon />
        </button>
      ) : null}
    </div>
      {help ? <HelpOverlay onClose={() => useTimeline.setState({ help: false })} /> : null}
    </>
  );
}
