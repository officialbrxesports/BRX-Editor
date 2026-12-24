import { t } from '../../i18n';
import type { Layer } from '../../engine/layers';
import { ANIMATIONS, FONTS, textOf } from '../../engine/textProps';
import type { TextProps } from '../../engine/textProps';
import { useInspectorUi } from '../../store/inspectorUiStore';
import { setTextProps } from '../../store/textActions';
import { DragValue } from './DragValue';
import { PropRow } from './PropRow';

interface SelectProps {
  value: string;
  options: readonly (readonly [string, string])[];
  onPick: (value: string) => void;
}

function Select({ value, options, onPick }: SelectProps) {
  return (
    <select className="tsel" value={value} onChange={(e) => onPick(e.target.value)}>
      {options.map(([id, label]) => (
        <option key={id} value={id}>
          {label}
        </option>
      ))}
    </select>
  );
}

export function TextInspector({ layer }: { layer: Layer }) {
  const props = textOf(layer);
  const set = (patch: Partial<TextProps>) => setTextProps(layer.id, patch);
  return (
    <>
      <PropRow rowKey="textStatic" label={t('propFont')}>
        <Select
          value={props.fontId}
          options={Object.entries(FONTS).map(([id, name]) => [id, `English/${name}`] as const)}
          onPick={(v) => set({ fontId: v as TextProps['fontId'] })}
        />
      </PropRow>
      <PropRow rowKey="textStatic" label={t('propText')}>
        <button type="button" className="ttext" onClick={() => useInspectorUi.getState().setTextEdit(layer.id)}>
          {props.text}
        </button>
      </PropRow>
      <PropRow rowKey="fontSize" label={t('propFontSize')}>
        <DragValue layerId={layer.id} field="fontSize" rowKey="fontSize" />
      </PropRow>
      <PropRow rowKey="spacing" label={t('propSpacing')}>
        <DragValue layerId={layer.id} field="spacing" rowKey="spacing" />
      </PropRow>
      <PropRow rowKey="textStatic" label={t('propAnim')}>
        <Select
          value={props.animationPreset}
          options={ANIMATIONS.map((a) => [a, a === 'none' ? t('optNone') : a] as const)}
          onPick={(v) => set({ animationPreset: v as TextProps['animationPreset'] })}
        />
      </PropRow>
      <PropRow rowKey="textStatic" label={t('propRenderQuality')}>
        <Select
          value={props.renderQuality}
          options={[['low', t('optLow')], ['normal', t('optNormal')], ['high', t('optHigh')]]}
          onPick={(v) => set({ renderQuality: v as TextProps['renderQuality'] })}
        />
      </PropRow>
      <PropRow rowKey="textStatic" label={t('propTextAlignment')}>
        <Select
          value={props.alignment}
          options={[['left', '⇤'], ['center', t('alignCenter')], ['right', '⇥']]}
          onPick={(v) => set({ alignment: v as TextProps['alignment'] })}
        />
      </PropRow>
      <PropRow rowKey="textStatic" label={t('propColor')}>
        <input type="color" value={props.color} onChange={(e) => set({ color: e.target.value })} />
      </PropRow>
    </>
  );
}
