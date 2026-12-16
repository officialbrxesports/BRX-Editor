import { t } from '../../i18n';
import { KEYFRAME_EPSILON, rowKeyframeTimes } from '../../engine/animation';
import type { LayerField } from '../../engine/layerFields';
import type { Layer } from '../../engine/layers';
import { useEditorStore } from '../../store/editorStore';
import { keyTime, toggleRowKeyframe } from '../../store/layerActions';
import { useTimeStore } from '../../store/timeStore';
import { MinusCircleIcon, PlusCircleIcon } from './propIcons';

interface KeyframeLaneProps {
  layer: Layer;
  fields: readonly LayerField[];
  rowKey: string;
}

/**
 * The "KeyFrames" strip under an animated property (screenshots 24, 25). "+" adds keyframes
 * at the playhead; where a keyframe already exists it shows "-" and removes it. The strip
 * follows the ruler's visible time range. Tapping a diamond moves the playhead there.
 */
export function KeyframeLane({ layer, fields, rowKey }: KeyframeLaneProps) {
  const time = useTimeStore((s) => s.time);
  const zoom = useTimeStore((s) => s.zoom);
  const viewStart = useTimeStore((s) => s.viewStart);
  const seek = useTimeStore((s) => s.seek);
  const pause = useTimeStore((s) => s.pause);
  const duration = useEditorStore((s) => s.project.duration);

  const times = rowKeyframeTimes(layer, fields);
  const span = duration / zoom;
  // `time` is read so the "+" / "-" state follows the playhead.
  const here = times.some((t0) => Math.abs(t0 - keyTime()) < KEYFRAME_EPSILON) && time >= 0;

  return (
    <div className="klane">
      <button
        type="button"
        className="klane__add"
        aria-label={here ? 'Remove keyframe' : 'Add keyframe'}
        onClick={() => toggleRowKeyframe(layer.id, rowKey)}
      >
        {here ? <MinusCircleIcon /> : <PlusCircleIcon />}
      </button>
      <div className="klane__track">
        <span className="klane__label">{t('keyFrames')}</span>
        {times.map((keyTimeValue) => {
          const percent = ((keyTimeValue - viewStart) / span) * 100;
          if (percent < -1 || percent > 101) return null;
          return (
            <button
              key={keyTimeValue}
              type="button"
              className="klane__key"
              aria-label="Keyframe"
              style={{ left: `${percent}%` }}
              onClick={() => {
                pause();
                seek(keyTimeValue, duration);
              }}
            />
          );
        })}
      </div>
    </div>
  );
}
