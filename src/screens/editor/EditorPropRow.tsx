import { t } from '../../i18n';
import { evaluateLayer, isAnimated } from '../../engine/animation';
import { readField } from '../../engine/layerFields';
import type { LayerField } from '../../engine/layerFields';
import type { Layer } from '../../engine/layers';
import { toggleRowAnimation } from '../../store/layerActions';
import { useTimeStore } from '../../store/timeStore';
import { FIELD_SPECS, formatNumber } from './fieldSpecs';
import { StopwatchIcon } from './layerIcons';
import { CodeFileIcon, CurveIcon } from './propIcons';

interface Props {
  layer: Layer;
  fields: readonly LayerField[];
  rowKey: string;
  expr?: boolean;
}

/** Property row on top of the Curve and Expression editors. */
export function EditorPropRow({ layer, fields, rowKey, expr }: Props) {
  const time = useTimeStore((s) => s.time);
  const shown = evaluateLayer(layer, time);
  const spec = FIELD_SPECS[fields[0]];
  return (
    <div className="eprow">
      <button
        type="button"
        className={isAnimated(layer, fields) ? 'is-on' : ''}
        aria-label="Keyframes"
        onClick={() => toggleRowAnimation(layer.id, rowKey)}
      >
        <StopwatchIcon />
      </button>
      {expr ? <CodeFileIcon /> : <CurveIcon />}
      <span className="eprow__name">{t(spec.labelKey)}</span>
      {fields.length > 1 && layer.transform.scaleLinked && fields[0] === 'scaleX' ? <span>🔗</span> : null}
      <span className="eprow__value">
        {fields.map((f) => formatNumber(readField(shown, f), FIELD_SPECS[f].decimals)).join('  ')}
      </span>
    </div>
  );
}
