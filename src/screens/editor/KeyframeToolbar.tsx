import { toggleKeyframeAt, upsertKeyframe } from '../../engine/animation';
import type { LayerField } from '../../engine/layerFields';
import type { Layer } from '../../engine/layers';
import { useInspectorUi } from '../../store/inspectorUiStore';
import { commitAnimation, same } from '../../store/keyframeEdit';
import { keyTime } from '../../store/layerActions';
import { CopyIcon, TrashIcon } from './timeline/icons';
import { CurveIcon } from './propIcons';

interface Props {
  layer: Layer;
  fields: readonly LayerField[];
  rowKey: string;
  time: number;
}

export function KeyframeToolbar({ layer, fields, rowKey, time }: Props) {
  const ui = useInspectorUi.getState();

  // Assumption: Copy places a copy of the selected key at the playhead.
  const copy = () => {
    const after = { ...layer.animation };
    for (const field of fields) {
      const frames = after[field];
      const key = frames?.find((k) => same(k.time, time));
      if (!frames || !key) continue;
      const at = keyTime();
      after[field] = upsertKeyframe(frames, at, key.value).map((k) =>
        same(k.time, at) ? { ...key, time: at } : k,
      );
    }
    commitAnimation(layer.id, layer.animation, after);
  };

  const remove = () => {
    const patch = toggleKeyframeAt(layer, fields, time);
    if (patch.animation) commitAnimation(layer.id, layer.animation, patch.animation);
    ui.setKeySel(null);
  };

  return (
    <span className="ktools">
      <button type="button" aria-label="Curve" onClick={() => ui.setCurveRow({ layerId: layer.id, rowKey })}>
        <CurveIcon />
      </button>
      <button type="button" aria-label="Copy" onClick={copy}><CopyIcon /></button>
      <button type="button" aria-label="Delete" onClick={remove}><TrashIcon /></button>
    </span>
  );
}
