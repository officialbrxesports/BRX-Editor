import { useEffect, useRef, useState } from 'react';
import { alphaOf, withAlpha } from '../../engine/color';
import { HueRing } from './HueRing';
import { t } from '../../i18n';
import { hexToHsb, hexToRgb, hsbToHex, rgbToHex } from '../../engine/color';
import { useBackHandler } from '../../platform/useBackHandler';
import { useEditorStore } from '../../store/editorStore';
import { useInspectorUi } from '../../store/inspectorUiStore';
import { commitColor, colorOf, paintColor } from '../../store/colorActions';

export type TextColorKey = 'color' | 'gradStart' | 'gradEnd' | 'olColor' | 'glColor' | 'shColor' | 'bvSpecColor';
export type ColorKey = TextColorKey | `shapecolor:${number}:${'fill' | 'innerFill'}`;

export const isColorKey = (page: string): boolean => /color|^grad(Start|End)/i.test(page);

export function ColorPanel({ layerId, colorKey }: { layerId: string; colorKey: ColorKey }) {
  const frac = useEditorStore((s) => s.inspectorFrac);
  const layer = useEditorStore((s) => s.project.layers.find((l) => l.id === layerId));
  const initial = useRef(layer ? colorOf(layer, colorKey) : '#ffffff');
  const [hex, setHex] = useState(initial.current);
  // HSB is kept separately so that hue survives black and grey.
  const [hsb, setHsb] = useState(() => hexToHsb(initial.current));
  const [rgbTab, setRgbTab] = useState(false);

  const [picking, setPicking] = useState(false);
  const [alpha, setAlpha] = useState(() => alphaOf(initial.current));

  const apply = (color: string, a = alpha) => {
    const next = withAlpha(color, a);
    setHex(next);
    paintColor(layerId, colorKey, next);
  };
  const close = () => {
    // One undo step for the whole visit.
    paintColor(layerId, colorKey, initial.current);
    if (hex !== initial.current) commitColor(layerId, colorKey, hex);
    useInspectorUi.getState().setTextPage(null);
  };
  useBackHandler(() => {
    close();
    return true;
  });

  // Eyedropper: the next tap samples a canvas pixel. A tap outside the panel closes it.
  useEffect(() => {
    const down = (e: PointerEvent) => {
      const outside = !(e.target as Element).closest('.cpanel');
      if (!picking) {
        if (outside) close();
        return;
      }
      if (!outside) return;
      e.preventDefault();
      e.stopPropagation();
      for (const canvas of document.querySelectorAll('canvas')) {
        const r = canvas.getBoundingClientRect();
        const x = ((e.clientX - r.left) / r.width) * canvas.width;
        const y = ((e.clientY - r.top) / r.height) * canvas.height;
        if (x < 0 || y < 0 || x >= canvas.width || y >= canvas.height) continue;
        const data = canvas.getContext('2d')?.getImageData(x, y, 1, 1).data;
        if (!data) continue;
        const picked = rgbToHex(data[0], data[1], data[2]);
        apply(picked);
        setHsb(hexToHsb(picked));
        break;
      }
      setPicking(false);
    };
    window.addEventListener('pointerdown', down, true);
    return () => window.removeEventListener('pointerdown', down, true);
  });

  const rgb = hexToRgb(hex);
  const rows: [string, number, number, (v: number) => void][] = rgbTab
    ? (['R', 'G', 'B'] as const).map((name, i) => [
        name,
        rgb[i],
        255,
        (v) => {
          const c: [number, number, number] = [...rgb];
          c[i] = v;
          apply(rgbToHex(...c));
          setHsb(hexToHsb(rgbToHex(...c)));
        },
      ])
    : (['h', 's', 'b'] as const).map((key) => [
        key.toUpperCase(),
        Math.round(hsb[key]),
        key === 'h' ? 360 : 100,
        (v) => {
          const next = { ...hsb, [key]: v };
          setHsb(next);
          apply(hsbToHex(next));
        },
      ]);

  return (
    <aside className="inspector cpanel" style={{ width: `${frac * 100}%` }}>
      <header className="cpanel__head">
        <button type="button" aria-label={t('back')} onClick={close}>←</button>
        <button type="button" aria-label="Eyedropper" className={picking ? 'is-on' : ''} onClick={() => setPicking(!picking)}>
          💧
        </button>
        <span>{t('propColor')}</span>
        <span className="cpanel__old" style={{ background: initial.current }} />
        <span className="cpanel__new" style={{ background: hex }} />
      </header>
      <HueRing
        hsb={hsb}
        onChange={(next) => {
          setHsb(next);
          apply(hsbToHex(next));
        }}
      />
      <div className="cpanel__tabs">
        {['HSB', 'RGB'].map((name) => (
          <button
            type="button"
            key={name}
            className={(name === 'RGB') === rgbTab ? 'is-on' : ''}
            onClick={() => setRgbTab(name === 'RGB')}
          >
            {name}
          </button>
        ))}
      </div>
      {rows.map(([name, value, max, change]) => (
        <label key={name} className="cpanel__row">
          {name}
          <input
            type="range"
            className={name === 'H' ? 'cpanel__hue' : ''}
            min={0}
            max={max}
            value={value}
            onChange={(e) => change(Number(e.target.value))}
          />
          <b>{value}</b>
        </label>
      ))}
      <label className="cpanel__row">
        A
        <input
          type="range"
          min={0}
          max={100}
          value={alpha}
          onChange={(e) => {
            setAlpha(Number(e.target.value));
            apply(hex, Number(e.target.value));
          }}
        />
        <b>{alpha}</b>
      </label>
    </aside>
  );
}
