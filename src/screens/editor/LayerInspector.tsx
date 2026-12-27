import { AdjustInspector } from './AdjustInspector';
import { ShapeInspector } from './ShapeInspector';
import { t } from '../../i18n';
import type { TKey } from '../../i18n';
import { GearIcon, PlusIcon } from '../../components/icons';
import type { Layer } from '../../engine/layers';
import { useEditorStore } from '../../store/editorStore';
import { anchorFromElement } from './anchor';
import {
  CubeIcon,
  EyeIcon,
  EyeOffIcon,
  LayerTypeIcon,
  MenuLinesIcon,
  MoveIcon,
  StopwatchIcon,
  WarnIcon,
} from './layerIcons';
import { TextSection } from './TextSection';
import { AudioSection } from './AudioSection';
import { TransformSection } from './TransformSection';

interface PropRow {
  labelKey: TKey;
  value: string;
  small?: boolean;
}

// TODO(next recording): only the first six Text 3D rows were visible (more are below
// "Layout"); values are static, editing comes with the Text 3D phase.
function text3dRows(): PropRow[] {
  return [
    { labelKey: 'propFont', value: 'English/Roboto' },
    { labelKey: 'propText', value: t('doubleTapToEdit'), small: true },
    { labelKey: 'propSize', value: '1.00' },
    { labelKey: 'propDepth', value: '0.50' },
    { labelKey: 'propTextAlignment', value: t('alignCenter') },
    { labelKey: 'propLayout', value: t('layoutHorizontal') },
  ];
}

interface LayerInspectorProps {
  layer: Layer;
}

export function LayerInspector({ layer }: LayerInspectorProps) {
  const toggleLayerVisible = useEditorStore((s) => s.toggleLayerVisible);
  const openLayerMenu = useEditorStore((s) => s.openLayerMenu);

  if (layer.kind === 'text') {
    return (
      <>
        <TransformSection layer={layer} />
        <TextSection layer={layer} />
      </>
    );
  }

  if (layer.kind === 'shape') {
    return (
      <>
        <ShapeInspector layer={layer} />
        <TransformSection layer={layer} />
      </>
    );
  }
  if (layer.kind === 'adjustment') {
    return (
      <>
        <TransformSection layer={layer} />
        <AdjustInspector layer={layer} />
      </>
    );
  }
  if (layer.kind === 'group') return <TransformSection layer={layer} />;

  if (layer.kind === 'video' || layer.kind === 'audio') {
    return (
      <>
        {layer.kind === 'video' ? <TransformSection layer={layer} /> : null}
        <AudioSection layer={layer} />
      </>
    );
  }

  if (layer.kind === 'image') {
    return (
      <>
        <TransformSection layer={layer} />
        <button
          type="button"
          className="export"
          aria-label="New property"
          onClick={() => {
            // TODO(next recording): "New Property" is built in E7.
          }}
        >
          <PlusIcon className="export__icon" />
        </button>
      </>
    );
  }

  return (
    <>
      {layer.kind === 'text3d' ? (
        <div className="tbar">
          <MoveIcon className="tbar__move" />
          <span className="tbar__cube">
            <CubeIcon />
          </span>
          {/* TODO(next recording): Transform(3D) is not built yet; only Image has Transform. */}
          <span className="tbar__title">{t('transform3d')}</span>
        </div>
      ) : null}

      <section className="lsect">
        <div className="lsect__head">
          <LayerTypeIcon kind={layer.kind} className="lsect__type" />
          <button
            type="button"
            className="lsect__btn lsect__eye"
            aria-label="Visibility"
            onClick={() => toggleLayerVisible(layer.id)}
          >
            {layer.visible ? <EyeIcon /> : <EyeOffIcon />}
          </button>
          <span className="lsect__title">{layer.name}</span>
          <button
            type="button"
            className="lsect__btn lsect__menu"
            aria-label="Layer menu"
            onClick={(e) => openLayerMenu(anchorFromElement(e.currentTarget))}
          >
            <MenuLinesIcon />
          </button>
        </div>

        {layer.kind === 'text3d' ? (
          <>
            <div className="lwarn">
              <WarnIcon className="lwarn__icon" />
              <span>{t('textAnimationsNote')}</span>
            </div>
            {text3dRows().map((row) => (
              <div key={row.labelKey} className="prow">
                <span className="prow__kf">
                  <StopwatchIcon />
                </span>
                <span className="prow__gear">
                  <GearIcon />
                </span>
                <span className="prow__label">{t(row.labelKey)}</span>
                <span className={row.small ? 'prow__value prow__value--small' : 'prow__value'}>
                  {row.value}
                </span>
              </div>
            ))}
          </>
        ) : null}
      </section>
    </>
  );
}
