import { useState } from 'react';
import type { ReactNode } from 'react';
import { t } from '../../i18n';
import type { Layer } from '../../engine/layers';
import { fontLabel, textOf } from '../../engine/textProps';
import { useInspectorUi } from '../../store/inspectorUiStore';
import type { TextColorKey } from './ColorPanel';
import { DragValue } from './DragValue';
import { ChevronDownIcon } from './editorIcons';
import { ChevronRightIcon } from './layerIcons';
import { StyleSection } from './StyleSection';
import { PropRow } from './PropRow';
import { textPage } from './textPages';
import type { PageKey } from './textPages';

// Remembered while picker pages and the colour panel replace the Inspector.
const openSections = new Set<string>();

function Section({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(openSections.has(title));
  const toggle = () => {
    if (open) openSections.delete(title);
    else openSections.add(title);
    setOpen(!open);
  };
  return (
    <>
      <div className="mbhead">
        <button type="button" className="mbhead__chev" aria-expanded={open} aria-label={title} onClick={toggle}>
          {open ? <ChevronRightIcon /> : <ChevronDownIcon />}
        </button>
        <span className="mbhead__title">{title}</span>
      </div>
      {open ? children : null}
    </>
  );
}

export function TextInspector({ layer }: { layer: Layer }) {
  const props = textOf(layer);
  const open = (page: string) => useInspectorUi.getState().setTextPage({ layerId: layer.id, page });

  const pick = (key: PageKey, label: string) => (
    <PropRow rowKey="textStatic" label={label} onClick={() => open(key)}>
      <span className="prow__value">{textPage(key).options.find((o) => o.id === props[key as 'alignment'])?.label}</span>
    </PropRow>
  );
  const drag = (field: 'fontSize' | 'spacing' | 'dilate' | 'marginLeft' | 'marginTop' | 'marginRight' | 'marginBottom', label: string) => (
    <PropRow rowKey={field} label={label}>
      <DragValue layerId={layer.id} field={field} rowKey={field} />
    </PropRow>
  );
  const color = (key: TextColorKey, label: string) => (
    <PropRow rowKey="textStatic" label={label}>
      <button type="button" className="cbar" aria-label={label} style={{ background: props[key] }} onClick={() => open(key)} />
    </PropRow>
  );

  return (
    <>
      <PropRow rowKey="textStatic" label={t('propFont')} onClick={() => open('fontId')}>
        <span className="prow__value">{fontLabel(props.fontId)}</span>
      </PropRow>
      <PropRow rowKey="textStatic" label={t('propText')}>
        <button type="button" className="ttext" onClick={() => useInspectorUi.getState().setTextEdit(layer.id)}>
          {props.text}
        </button>
      </PropRow>
      {drag('fontSize', t('propFontSize'))}
      {drag('spacing', t('propSpacing'))}
      {pick('animationPreset', t('propAnim'))}
      {pick('renderQuality', t('propRenderQuality'))}
      <Section title={t('secFill')}>
        {drag('dilate', t('propDilate'))}
        {pick('fillType', t('propType'))}
        {props.fillType === 'texture' ? (
          <PropRow rowKey="textStatic" label={t('optTexture')} onClick={() => open('textureId')}>
            <span className="prow__value">
              {textPage('textureId', layer.id).options.find((o) => o.id === (props.textureId ?? 'self'))?.label}
            </span>
          </PropRow>
        ) : null}
        {props.fillType !== 'gradient' ? (
          color('color', t('propFillColor'))
        ) : (
          <>
            {pick('gradientAxis', t('propAxis'))}
            {color('gradStart', t('propStartColor'))}
            {color('gradEnd', t('propEndColor'))}
          </>
        )}
      </Section>
      <Section title={t('fxStyle')}>
        <StyleSection layer={layer} />
      </Section>
      <Section title={t('secMargin')}>
        {pick('alignment', t('propTextAlignment'))}
        {drag('marginLeft', t('optLeft'))}
        {drag('marginTop', t('optTop'))}
        {drag('marginRight', t('optRight'))}
        {drag('marginBottom', t('optBottom'))}
      </Section>
    </>
  );
}
