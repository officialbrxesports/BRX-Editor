import { useMemo } from 'react';
import { avOf } from '../../engine/avProps';
import type { Layer } from '../../engine/layers';
import { wavePath } from '../../engine/waveform';

/** The sound of the part of the source the clip plays. */
export function Waveform({ layer }: { layer: Layer }) {
  const buffer = layer.media?.audio;
  const { trimIn } = avOf(layer);
  const to = trimIn + layer.duration / layer.stretch;
  const path = useMemo(() => (buffer ? wavePath(buffer, trimIn, to) : ''), [buffer, trimIn, to]);
  return buffer ? (
    <svg className="wave" viewBox="0 0 200 100" preserveAspectRatio="none">
      <path d={path} />
    </svg>
  ) : null;
}
