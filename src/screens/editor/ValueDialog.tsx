import '../settings/settings.css';
import { useState } from 'react';
import type { ChangeEvent, KeyboardEvent } from 'react';
import { t } from '../../i18n';
import { evaluateLayer } from '../../engine/animation';
import { readField } from '../../engine/layerFields';
import type { LayerField } from '../../engine/layerFields';
import type { Layer } from '../../engine/layers';
import { useEditorStore } from '../../store/editorStore';
import { useInspectorUi } from '../../store/inspectorUiStore';
import { commitFieldValue } from '../../store/layerActions';
import { useTimeStore } from '../../store/timeStore';
import { FIELD_SPECS, clampField, formatNumber } from './fieldSpecs';

interface ValueFormProps {
  layer: Layer;
  field: LayerField;
}

// TODO(next recording): placeholder numeric input dialog (the real one was not recorded).
function ValueForm({ layer, field }: ValueFormProps) {
  const close = useInspectorUi((s) => s.closeValueDialog);
  const spec = FIELD_SPECS[field];
  const shown = evaluateLayer(layer, useTimeStore.getState().time);
  const [text, setText] = useState(formatNumber(readField(shown, field), spec.decimals));

  const submit = () => {
    const value = Number.parseFloat(text);
    if (Number.isFinite(value)) {
      commitFieldValue(layer.id, field, clampField(field, value), spec.history);
    }
    close();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') submit();
    if (e.key === 'Escape') close();
  };

  return (
    <div className="dialog-backdrop" onClick={close}>
      <div className="dialog" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <h2 className="dialog__title">
          {t(spec.labelKey)}
          {spec.axis}
        </h2>
        <input
          className="edialog__input"
          type="number"
          step="any"
          value={text}
          autoFocus
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e: ChangeEvent<HTMLInputElement>) => setText(e.target.value)}
          onKeyDown={onKeyDown}
        />
        <div className="dialog__buttons">
          <button type="button" className="dialog__btn dialog__btn--cancel" onClick={close}>
            {t('cancel')}
          </button>
          <button type="button" className="dialog__btn dialog__btn--confirm" onClick={submit}>
            {t('confirm')}
          </button>
        </div>
      </div>
    </div>
  );
}

export function ValueDialog() {
  const target = useInspectorUi((s) => s.valueDialog);
  const layer = useEditorStore((s) =>
    target === null ? null : (s.project.layers.find((l) => l.id === target.layerId) ?? null),
  );

  if (target === null || layer === null) return null;
  return <ValueForm key={`${target.layerId}:${target.field}`} layer={layer} field={target.field} />;
}
