import type { PointerEvent } from 'react';
import type { Hsb } from '../../engine/color';

const clamp = (v: number): number => Math.min(100, Math.max(0, v));

/** Hue ring with the saturation / brightness square inside. */
export function HueRing({ hsb, onChange }: { hsb: Hsb; onChange: (next: Hsb) => void }) {
  const drag = (pick: (fx: number, fy: number) => Hsb) => {
    const run = (e: PointerEvent<HTMLDivElement>) => {
      const r = e.currentTarget.getBoundingClientRect();
      onChange(pick((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height));
    };
    return {
      onPointerDown: (e: PointerEvent<HTMLDivElement>) => {
        e.stopPropagation();
        e.currentTarget.setPointerCapture(e.pointerId);
        run(e);
      },
      onPointerMove: (e: PointerEvent<HTMLDivElement>) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) run(e);
      },
    };
  };
  const angle = (hsb.h * Math.PI) / 180;

  return (
    <div
      className="ring"
      {...drag((x, y) => ({ ...hsb, h: ((Math.atan2(x - 0.5, 0.5 - y) * 180) / Math.PI + 360) % 360 }))}
    >
      <i style={{ left: `${50 + 43 * Math.sin(angle)}%`, top: `${50 - 43 * Math.cos(angle)}%` }} />
      <div
        className="ring__sq"
        style={{ backgroundColor: `hsl(${hsb.h} 100% 50%)` }}
        {...drag((x, y) => ({ ...hsb, s: clamp(x * 100), b: clamp(100 - y * 100) }))}
      >
        <i style={{ left: `${hsb.s}%`, top: `${100 - hsb.b}%` }} />
      </div>
    </div>
  );
}
