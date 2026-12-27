import { useLayoutEffect, useRef, useState } from 'react';
import { t } from '../../i18n';
import type { TKey } from '../../i18n';
import { useBackHandler } from '../../platform/useBackHandler';
import { useSettingsStore } from '../../store/settingsStore';

interface Item {
  key: TKey;
  target: string;
  page?: boolean;
}

const bar = (label: string) => `.tbtn[aria-label="${label}"]`;

const ITEMS: readonly Item[] = [
  { key: 'helpResize', target: '.layerbar' },
  { key: 'helpUndo', target: '.layerbar__ur button[aria-label="Undo"]' },
  { key: 'helpRedo', target: '.layerbar__ur button[aria-label="Redo"]' },
  { key: 'helpTimeline', target: 'button[aria-label="Layers"]', page: true },
  { key: 'helpGroups', target: 'button[aria-label="Hierarchy"]', page: true },
  { key: 'helpNew', target: 'button[aria-label="New layer"]' },
  { key: 'helpPrevKey', target: bar('Previous keyframe') },
  { key: 'helpPrevFrame', target: bar('Previous frame') },
  { key: 'helpPlay', target: `${bar('Play')}, ${bar('Pause')}` },
  { key: 'helpNextFrame', target: bar('Next frame') },
  { key: 'helpNextKey', target: bar('Next keyframe') },
  { key: 'helpExport', target: bar('Export') },
  { key: 'helpBookmark', target: bar('Bookmark') },
  { key: 'helpProps', target: '.editor .inspector__header', page: true },
];

const COLORS = ['#f44', '#3c3', '#fa0', '#a5f', '#39f'];

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

const hits = (a: Box, b: Box): boolean =>
  a.x < b.x + b.w + 4 && b.x < a.x + a.w + 4 && a.y < b.y + b.h + 4 && b.y < a.y + a.h + 4;

/** Nearest free place above or below the target, kept on screen. */
function place(target: DOMRect, w: number, h: number, taken: Box[]): Box {
  const below = target.top < window.innerHeight / 2;
  const x = Math.min(window.innerWidth - w - 4, Math.max(4, target.left + target.width / 2 - w / 2));
  for (let step = 1; step < 40; step += 1) {
    for (const dir of below ? [1, -1] : [-1, 1]) {
      for (const dx of [0, -w * 0.6, w * 0.6, -w * 1.2, w * 1.2]) {
        const box = {
          x: Math.min(window.innerWidth - w - 4, Math.max(4, x + dx)),
          y: target.top + dir * step * 30,
          w,
          h,
        };
        const onScreen = box.y >= 4 && box.y + h <= window.innerHeight - 4;
        if (onScreen && !taken.some((o) => hits(box, o))) return box;
      }
    }
  }
  return { x, y: 4, w, h };
}

interface Placed extends Item {
  box: Box;
  to: { x: number; y: number };
}

export function HelpOverlay({ onClose }: { onClose: () => void }) {
  const layout = useSettingsStore((s) => s.landscapeLayout);
  const measure = useRef<HTMLDivElement>(null);
  const [placed, setPlaced] = useState<Placed[]>([]);
  const [page, setPage] = useState<TKey | null>(null);
  const [size, setSize] = useState(0);
  useBackHandler(() => {
    if (page) setPage(null);
    else onClose();
    return true;
  });

  // Positions come from the real controls.
  useLayoutEffect(() => {
    const resize = () => setSize((n) => n + 1);
    window.addEventListener('resize', resize);
    // Labels keep clear of the small controls they point at.
    const taken: Box[] = ITEMS.flatMap((item) => {
      const r = document.querySelector(item.target)?.getBoundingClientRect();
      return r && r.width < 100 ? [{ x: r.left, y: r.top, w: r.width, h: r.height }] : [];
    });
    const out: Placed[] = [];
    ITEMS.forEach((item, i) => {
      const target = document.querySelector(item.target)?.getBoundingClientRect();
      const label = measure.current?.children[i] as HTMLElement | undefined;
      if (!target || !label || target.width === 0) return;
      const box = place(target, label.offsetWidth, label.offsetHeight, taken);
      taken.push(box);
      out.push({ ...item, box, to: { x: target.left + target.width / 2, y: target.top + target.height / 2 } });
    });
    setPlaced(out);
    return () => window.removeEventListener('resize', resize);
  }, [layout, size]);

  if (page) {
    return (
      <div className="help help--page">
        <header>
          <button type="button" aria-label={t('back')} onClick={() => setPage(null)}>‹</button>
          <h2>{t(page)}</h2>
        </header>
        {/* TODO(next recording): real help content. */}
        <ol>
          {[1, 2, 3, 4].map((n) => (
            <li key={n}>{t('helpSoon')}</li>
          ))}
        </ol>
      </div>
    );
  }

  return (
    <div className="help" onClick={onClose}>
      <svg>
        {placed.map((p, i) => (
          <line key={p.key} x1={p.box.x + p.box.w / 2} y1={p.box.y + p.box.h / 2} x2={p.to.x} y2={p.to.y} stroke={COLORS[i % 5]} />
        ))}
      </svg>
      {placed.map((p) => (
        <button
          type="button"
          key={p.key}
          className="help__label"
          style={{ left: p.box.x, top: p.box.y }}
          onClick={(e) => {
            if (!p.page) return;
            e.stopPropagation();
            setPage(p.key);
          }}
        >
          {t(p.key)}
          {p.page ? ' ⓘ▶' : ''}
        </button>
      ))}
      <div ref={measure} className="help__measure">
        {ITEMS.map((item) => (
          <span key={item.key} className="help__label">
            {t(item.key)}
            {item.page ? ' ⓘ▶' : ''}
          </span>
        ))}
      </div>
    </div>
  );
}
