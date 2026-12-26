import { useRef, useState } from 'react';
import { t } from '../../i18n';
import type { Beat } from '../../engine/beats';
import type { Layer } from '../../engine/layers';
import { commitBeats, findBeats, generate, setBeats, useBeats } from '../../store/beatStore';
import { useInspectorUi } from '../../store/inspectorUiStore';
import { ChevronDownIcon } from './editorIcons';
import { ChevronRightIcon } from './layerIcons';
import { Slider } from './Slider';
import { textPage } from './textPages';

export function BeatTool({ layer }: { layer: Layer }) {
  const [open, setOpen] = useState(true);
  const settings = useBeats();
  const before = useRef<{ beats: Beat[] | undefined } | null>(null);
  const timer = useRef(0);
  const beats = layer.beats;

  const detect = () => {
    void findBeats(layer.id).then((next) => {
      if (next) commitBeats(layer.id, beats, next);
    });
  };

  // Markers follow the slider live; releasing it makes one undo step.
  const slide = (threshold: number) => {
    useBeats.setState({ threshold });
    if (!beats) return;
    before.current ??= { beats };
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      void findBeats(layer.id).then((next) => next && setBeats(layer.id, next));
    }, 80);
  };
  const release = () => {
    const start = before.current;
    before.current = null;
    if (!start) return;
    window.clearTimeout(timer.current);
    void findBeats(layer.id).then((next) => next && commitBeats(layer.id, start.beats, next));
  };

  const picker = (page: 'beatEffect' | 'beatTarget', label: string, current: string) => (
    <button type="button" onClick={() => useInspectorUi.getState().setTextPage({ layerId: layer.id, page })}>
      {label} <b>{textPage(page, layer.id).options.find((o) => o.id === current)?.label}</b>
    </button>
  );

  return (
    <>
      <div className="mbhead" onClick={() => setOpen(!open)}>
        <span className="mbhead__chev">{open ? <ChevronRightIcon /> : <ChevronDownIcon />}</span>
        <span className="mbhead__title">{t('beatTool')}</span>
      </div>
      {open ? (
        <div className="beat">
          <div className="beat__row">
            <button type="button" className="beat__detect" disabled={settings.progress !== null} onClick={detect}>
              {settings.progress === null ? t('beatDetect') : `Loading ${Math.round(settings.progress * 100)}%`}
            </button>
            <button type="button" className="beat__clear" onClick={() => beats && commitBeats(layer.id, beats, undefined)}>
              {t('beatClear')}
            </button>
          </div>
          <Slider label={t('beatThreshold')} value={settings.threshold} min={0} max={1} step={0.01} onChange={slide} onCommit={release} />
          {beats ? (
            <>
              <div className="beat__row beat__picks">
                {picker('beatEffect', t('beatEffect'), settings.effect)}
                {picker('beatTarget', t('beatTarget'), settings.target)}
              </div>
              <Slider label={t('beatDuration')} value={settings.duration} min={0.05} max={1} step={0.05} text={`${settings.duration.toFixed(2)}s`} onChange={(duration) => useBeats.setState({ duration })} />
              <Slider label={t('mbAmount')} value={settings.amount} min={0} max={1} step={0.05} text={settings.amount.toFixed(2)} onChange={(amount) => useBeats.setState({ amount })} />
              <button type="button" className="beat__go" onClick={() => generate(layer.id)}>
                {t('beatGenerate')}
              </button>
            </>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
