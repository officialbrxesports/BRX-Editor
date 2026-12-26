import { BeatTool } from './BeatTool';
import { useState } from 'react';
import { t } from '../../i18n';
import { avOf } from '../../engine/avProps';
import type { AvProps } from '../../engine/avProps';
import type { Layer } from '../../engine/layers';
import { recordCommand, useEditorStore } from '../../store/editorStore';
import { DragValue } from './DragValue';
import { PropRow } from './PropRow';

function toggle(layer: Layer, key: 'leftEnabled' | 'rightEnabled'): void {
  const before = layer.av;
  const set = (av: Partial<AvProps> | undefined) => () =>
    useEditorStore.setState((s) => ({
      project: {
        ...s.project,
        layers: s.project.layers.map((l) => (l.id === layer.id ? { ...l, av } : l)),
      },
    }));
  recordCommand('Channel', set({ ...before, [key]: !avOf(layer)[key] }), set(before));
}

export function AudioSection({ layer }: { layer: Layer }) {
  const [open, setOpen] = useState(false);
  const av = avOf(layer);
  const volume = (field: 'volume' | 'leftVolume' | 'rightVolume') => (
    <PropRow rowKey={field} label={`${t('propVolume')} %`}>
      <DragValue layerId={layer.id} field={field} rowKey={field} />
    </PropRow>
  );
  const channel = (key: 'leftEnabled' | 'rightEnabled', label: string) => (
    <PropRow rowKey="textStatic" label={label} onClick={() => toggle(layer, key)}>
      <span className="prow__value">{av[key] ? t('on') : t('off')}</span>
    </PropRow>
  );

  return (
    <section className="lsect">
      <div className="lsect__head" onClick={() => setOpen(!open)}>
        <span>🔊</span>
        <span className="lsect__title">{t('secAudio')}</span>
      </div>
      {open ? (
        <>
          <BeatTool layer={layer} />
          {volume('volume')}
          {channel('leftEnabled', t('propLeftChannel'))}
          {volume('leftVolume')}
          {channel('rightEnabled', t('propRightChannel'))}
          {volume('rightVolume')}
        </>
      ) : null}
    </section>
  );
}
