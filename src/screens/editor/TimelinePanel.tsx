import './timelineLanes.css';
import { t } from '../../i18n';
import { formatTimecode } from '../../engine/timecode';
import { useEditorStore } from '../../store/editorStore';
import { useTimeStore } from '../../store/timeStore';
import { ClipBar } from './ClipBar';
import { timeToPercent } from './timelineMap';

export function TimelinePanel() {
  const { layers, duration, fps } = useEditorStore((s) => s.project);
  const selected = useEditorStore((s) => s.project.layers.find((l) => l.id === s.selectedId));
  const selectLayer = useEditorStore((s) => s.selectLayer);
  const split = useEditorStore((s) => s.splitSelected);
  const { time, zoom, viewStart, playing } = useTimeStore();
  const span = duration / zoom;

  return (
    <div className="tl">
      <div className="tl__bar">
        {selected ? (
          <span className="tl__info">
            {t('clipStart')} <b>{formatTimecode(selected.start, fps)}</b> {t('clipDuration')}{' '}
            <b>{formatTimecode(selected.duration, fps)}</b>
          </span>
        ) : (
          <span className="tl__title">{t('timelineRoot')}</span>
        )}
        {/* TODO(next recording): clock and "..." actions. */}
        <button type="button" className="tl__btn">◷</button>
        {selected ? <button type="button" className="tl__btn" onClick={split}>✂</button> : null}
        <button type="button" className="tl__btn">⋯</button>
      </div>
      <div className="tl__body" onClick={() => selectLayer(null)}>
        <div className="tl__gutter" />
        <div className="tl__lanes">
          {[...layers].reverse().map((layer) => (
            <div className="tl__lane" key={layer.id}>
              <ClipBar layer={layer} span={span} />
            </div>
          ))}
          <span
            className={playing ? 'tl__head is-playing' : 'tl__head'}
            style={{ left: `${timeToPercent(time, viewStart, span)}%` }}
          />
        </div>
      </div>
    </div>
  );
}
