import { t } from '../../i18n';
import { CheckIcon } from '../../components/icons';
import type { Layer } from '../../engine/layers';
import { useEditorStore } from '../../store/editorStore';
import { useInspectorUi } from '../../store/inspectorUiStore';
import { setMotionBlurEnabled } from '../../store/layerActions';
import { DragValue } from './DragValue';
import { ChevronDownIcon } from './editorIcons';
import { ChevronRightIcon } from './layerIcons';
import { PropRow } from './PropRow';

interface MoreSectionProps {
  layer: Layer;
}

function borderLabel(border: Layer['border']): string {
  if (border === 'extend') return t('borderExtend');
  if (border === 'mirror') return t('borderMirror');
  return t('borderClamp');
}

/** Content of "More...": Link To, Border and the Motion Blur block (screenshots 19, 22). */
export function MoreSection({ layer }: MoreSectionProps) {
  const openPicker = useEditorStore((s) => s.openPicker);
  const layers = useEditorStore((s) => s.project.layers);
  const blurExpanded = useInspectorUi((s) => s.blurExpanded);
  const toggleBlur = useInspectorUi((s) => s.toggleBlur);
  const mb = layer.motionBlur;

  let linkLabel = t('linkNone');
  if (layer.linkTo === layer.id) {
    linkLabel = t('linkSelf');
  } else if (layer.linkTo !== null) {
    linkLabel = layers.find((l) => l.id === layer.linkTo)?.name ?? t('linkNone');
  }

  const blurTitle = `${t('motionBlur')} (${mb.enabled ? t('on') : t('off')})`;

  return (
    <>
      <PropRow rowKey="linkTo" label={t('linkTo')} more onClick={() => openPicker('linkTo')}>
        <span className="prow__value">{linkLabel}</span>
      </PropRow>
      <PropRow rowKey="border" label={t('border')} more onClick={() => openPicker('border')}>
        <span className="prow__value">{borderLabel(layer.border)}</span>
      </PropRow>

      <div className="mbhead">
        <button
          type="button"
          className="mbhead__chev"
          aria-label={blurTitle}
          aria-expanded={blurExpanded}
          onClick={toggleBlur}
        >
          {blurExpanded ? <ChevronRightIcon /> : <ChevronDownIcon />}
        </button>
        <button
          type="button"
          role="checkbox"
          aria-checked={mb.enabled}
          className={mb.enabled ? 'mbhead__box mbhead__box--on' : 'mbhead__box'}
          onClick={() => setMotionBlurEnabled(!mb.enabled)}
        >
          {mb.enabled ? <CheckIcon /> : null}
        </button>
        <span className="mbhead__title">{blurTitle}</span>
      </div>

      {blurExpanded ? (
        <>
          <PropRow
            rowKey="mbEnable"
            label={t('mbEnable')}
            more
            onClick={() => setMotionBlurEnabled(!mb.enabled)}
          >
            <span className="prow__value">{mb.enabled ? t('on') : t('off')}</span>
          </PropRow>
          <PropRow rowKey="mbDispersion" label={t('mbDispersion')} more>
            <DragValue
              layerId={layer.id}
              field="mbDispersion"
              rowKey="mbDispersion"
              className="prow__value prow__drag"
            />
          </PropRow>
          <PropRow rowKey="mbAmount" label={t('mbAmount')} more>
            <DragValue
              layerId={layer.id}
              field="mbAmount"
              rowKey="mbAmount"
              className="prow__value prow__drag"
            />
          </PropRow>
          <PropRow rowKey="mbStay" label={t('mbStay')} more>
            <DragValue
              layerId={layer.id}
              field="mbStay"
              rowKey="mbStay"
              className="prow__value prow__drag"
            />
          </PropRow>
          <PropRow rowKey="mbSamples" label={t('mbSamples')} more>
            <DragValue
              layerId={layer.id}
              field="mbSamples"
              rowKey="mbSamples"
              className="prow__value prow__drag"
            />
          </PropRow>
          <PropRow
            rowKey="mbDirection"
            label={t('direction')}
            more
            onClick={() => openPicker('direction')}
          >
            <span className="prow__value">
              {mb.direction === 'forward' ? t('dirForward') : t('dirBackward')}
            </span>
          </PropRow>
        </>
      ) : null}
    </>
  );
}
