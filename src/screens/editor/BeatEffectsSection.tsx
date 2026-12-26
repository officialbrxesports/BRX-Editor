import { useState } from 'react';
import { t } from '../../i18n';
import { BEAT_FIELDS } from '../../engine/beatFields';
import type { Layer } from '../../engine/layers';
import { DragValue } from './DragValue';
import { FIELD_SPECS } from './fieldSpecs';
import { PropRow } from './PropRow';

export function BeatEffectsSection({ layer }: { layer: Layer }) {
  const [open, setOpen] = useState(false);
  return (
    <section className="lsect">
      <div className="lsect__head" onClick={() => setOpen(!open)}>
        <span className="lsect__title">{t('beatEffects')}</span>
      </div>
      {open
        ? BEAT_FIELDS.map((field) => (
            <PropRow key={field} rowKey={field} label={t(FIELD_SPECS[field].labelKey)}>
              <DragValue layerId={layer.id} field={field} rowKey={field} />
            </PropRow>
          ))
        : null}
    </section>
  );
}
