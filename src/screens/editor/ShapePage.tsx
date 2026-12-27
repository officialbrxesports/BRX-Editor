import { t } from '../../i18n';
import { SHAPE_TYPES } from '../../engine/shapes';
import { addShapeLayer } from '../../store/shapeActions';
import { SHAPE_LABELS } from './shapeLabels';

export function ShapePage() {
  return (
    <>
      {SHAPE_TYPES.map((type) => (
        <button type="button" key={type} className="nitem" onClick={() => addShapeLayer(type)}>
          <span>{t(SHAPE_LABELS[type])}</span>
        </button>
      ))}
    </>
  );
}
