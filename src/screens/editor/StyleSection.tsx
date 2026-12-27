import { useState } from 'react';
import { CheckIcon } from '../../components/icons';
import { t } from '../../i18n';
import type { TKey } from '../../i18n';
import type { Layer } from '../../engine/layers';
import { textOf } from '../../engine/textProps';
import type { EffectKey, StyleField } from '../../engine/textStyle';
import { STYLE_NUMBERS } from '../../engine/textStyle';
import { useInspectorUi } from '../../store/inspectorUiStore';
import { setTextProps } from '../../store/textActions';
import type { TextColorKey } from './ColorPanel';
import { DragValue } from './DragValue';
import { ChevronDownIcon } from './editorIcons';
import { ChevronRightIcon } from './layerIcons';
import { PropRow } from './PropRow';
import { textPage } from './textPages';

const openEffects = new Set<EffectKey>();

type Row = StyleField | TextColorKey | 'bvType' | 'bvLight';

const EFFECTS: readonly { key: EffectKey; title: TKey; rows: readonly Row[] }[] = [
  { key: 'olOn', title: 'fxOutline', rows: ['olColor', 'olWidth', 'olSoft'] },
  { key: 'glOn', title: 'fxGlow', rows: ['glColor', 'glOffset', 'glInner', 'glOuter', 'glPower'] },
  { key: 'shOn', title: 'fxShadow', rows: ['shColor', 'shX', 'shY', 'shDilate', 'shSoft'] },
  {
    key: 'bvOn',
    title: 'fxBevel',
    rows: ['bvType', 'bvAmount', 'bvOffset', 'bvWidth', 'bvRound', 'bvLight', 'bvSpecColor', 'bvSpecPow', 'bvReflect', 'bvDiffuse', 'bvAmbient'],
  },
];

export function StyleSection({ layer }: { layer: Layer }) {
  const props = textOf(layer);
  const [, refresh] = useState(0);
  const open = (page: string) => useInspectorUi.getState().setTextPage({ layerId: layer.id, page });
  const value = (key: 'fontStyle' | 'bvType') => textPage(key).options.find((o) => o.id === props[key])?.label;

  const row = (id: Row) => {
    if (id === 'bvType') {
      return (
        <PropRow key={id} rowKey="textStatic" label={t('propType')} onClick={() => open(id)}>
          <span className="prow__value">{value(id)}</span>
        </PropRow>
      );
    }
    if (id === 'bvLight') {
      return (
        <PropRow key={id} rowKey={id} label={t('fxLight')}>
          <span className="prow__cells">
            <DragValue layerId={layer.id} field="bvAzim" rowKey={id} />
            <span className="tcell tcell--mid">x</span>
            <DragValue layerId={layer.id} field="bvElev" rowKey={id} />
          </span>
        </PropRow>
      );
    }
    if (id === 'olColor' || id === 'glColor' || id === 'shColor' || id === 'bvSpecColor' || id === 'color' || id === 'gradStart' || id === 'gradEnd') {
      const label = id === 'bvSpecColor' ? t('fxSpecColor') : t('propColor');
      const c = props[id];
      return (
        <PropRow key={id} rowKey="textStatic" label={label}>
          <button
            type="button"
            className="cbar"
            aria-label={label}
            style={{ background: `linear-gradient(${c}, ${c}), repeating-conic-gradient(#ccc 0 25%, #777 0 50%) 0 0 / 10px 10px` }}
            onClick={() => open(id)}
          />
        </PropRow>
      );
    }
    return (
      <PropRow key={id} rowKey={id} label={t(STYLE_NUMBERS[id][5])}>
        <DragValue layerId={layer.id} field={id} rowKey={id} />
      </PropRow>
    );
  };

  return (
    <>
      <PropRow rowKey="textStatic" label={t('fxFontStyle')} onClick={() => open('fontStyle')}>
        <span className="prow__value">{value('fontStyle')}</span>
      </PropRow>
      {EFFECTS.map((fx) => {
        const on = props[fx.key];
        const shown = openEffects.has(fx.key);
        const title = `${t(fx.title)} (${on ? t('on') : t('off')})`;
        const toggleOn = () => setTextProps(layer.id, { [fx.key]: !on });
        return (
          <div key={fx.key}>
            <div className="mbhead">
              <button
                type="button"
                className="mbhead__chev"
                aria-label={title}
                aria-expanded={shown}
                onClick={() => {
                  if (shown) openEffects.delete(fx.key);
                  else openEffects.add(fx.key);
                  refresh((n) => n + 1);
                }}
              >
                {shown ? <ChevronRightIcon /> : <ChevronDownIcon />}
              </button>
              <button
                type="button"
                role="checkbox"
                aria-checked={on}
                className={on ? 'mbhead__box mbhead__box--on' : 'mbhead__box'}
                onClick={toggleOn}
              >
                {on ? <CheckIcon /> : null}
              </button>
              <span className="mbhead__title">{title}</span>
            </div>
            {shown ? (
              <>
                <PropRow rowKey="textStatic" label={t('mbEnable')} onClick={toggleOn}>
                  <span className="prow__value">{on ? t('on') : t('off')}</span>
                </PropRow>
                {fx.rows.map(row)}
              </>
            ) : null}
          </div>
        );
      })}
    </>
  );
}
