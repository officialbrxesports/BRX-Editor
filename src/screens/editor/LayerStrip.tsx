import { useImport } from '../../store/importStore';
import { layerLabel } from '../../engine/textProps';
import { t } from '../../i18n';
import { PlusIcon } from '../../components/icons';
import type { Layer } from '../../engine/layers';
import { useEditorStore } from '../../store/editorStore';
import { ChevronDownIcon, ListSquareIcon } from './editorIcons';
import { ChevronRightIcon, LayerTypeIcon } from './layerIcons';

interface LayerChipProps {
  layer: Layer;
  selected: boolean;
  onSelect: () => void;
}

function LayerChip({ layer, selected, onSelect }: LayerChipProps) {
  let className = 'lchip';
  if (selected) className += ' lchip--on';
  if (!layer.visible) className += ' lchip--hidden';

  return (
    <button type="button" className={className} onClick={onSelect}>
      {layer.kind === 'fill' && layer.fillId !== null ? (
        <div className={`fthumb fthumb--${layer.fillId}`} />
      ) : null}
      {layer.kind === 'image' && layer.media !== null ? (
        <div className="lchip__img" style={{ backgroundImage: `url("${layer.media.url}")` }} />
      ) : null}
      <span className="lchip__band">{layer.visible ? layerLabel(layer) : t('hided')}</span>
      <LayerTypeIcon kind={layer.kind} className="lchip__icon" />
    </button>
  );
}

export function LayerStrip() {
  const layers = useEditorStore((s) => s.project.layers);
  const selectedId = useEditorStore((s) => s.selectedId);
  const selectLayer = useEditorStore((s) => s.selectLayer);
  const timelineOpen = useEditorStore((s) => s.timelineOpen);
  const toggleTimeline = useEditorStore((s) => s.toggleTimeline);
  const percent = useImport((s) => s.percent);
  const openNewLayer = useEditorStore((s) => s.openNewLayer);

  const rootSelected = selectedId === null || !layers.some((l) => l.id === selectedId);

  return (
    <div className={rootSelected ? 'strip' : 'strip strip--layer'}>
      <button
        type="button"
        className="strip__list"
        aria-label="Layers"
        onClick={toggleTimeline}
      >
        <ListSquareIcon className="strip__list-icon" />
        {timelineOpen ? (
          <ChevronRightIcon className="strip__list-chevron" />
        ) : (
          <ChevronDownIcon className="strip__list-chevron" />
        )}
      </button>

      <div className="strip__track">
        <div className="strip__bracket" />
        <div className="strip__scroll">
          <div className="strip__items">
            <button
              type="button"
              className={rootSelected ? 'chip chip--root' : 'chip chip--root chip--off'}
              onClick={() => selectLayer(null)}
            >
              {t('root')}
            </button>
            {layers.map((layer) => (
              <LayerChip
                key={layer.id}
                layer={layer}
                selected={layer.id === selectedId}
                onSelect={() => selectLayer(layer.id)}
              />
            ))}
            {percent !== null ? <span className="chip chip--loading">Loading {percent}%</span> : null}
            <button
              type="button"
              className="chip chip--add"
              aria-label="New layer"
              onClick={openNewLayer}
            >
              <PlusIcon className="chip__plus" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
