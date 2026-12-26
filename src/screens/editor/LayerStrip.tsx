import { useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import { childrenOf, shift } from '../../engine/tree';
import { commitLayers, enterLevel, setLayers } from '../../store/hierarchy';
import { useHierarchy } from '../../store/levelStore';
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

/** Long press lifts a chip; dragging then reorders it. */
function useChipDrag(id: string) {
  const state = useRef({ timer: 0, x: 0, lifted: false, moved: false, before: [] as Layer[] });
  const [lifted, setLifted] = useState(false);
  const stop = (e: TouchEvent) => state.current.lifted && e.preventDefault();

  const end = () => {
    const s = state.current;
    window.clearTimeout(s.timer);
    window.removeEventListener('touchmove', stop);
    if (s.lifted) commitLayers('Move Layer', s.before, useEditorStore.getState().project.layers);
    s.lifted = false;
    setLifted(false);
  };

  return {
    lifted,
    moved: () => state.current.moved,
    handlers: {
      onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
        const s = state.current;
        const element = e.currentTarget;
        const pointer = e.pointerId;
        s.x = e.clientX;
        s.moved = false;
        s.timer = window.setTimeout(() => {
          s.lifted = true;
          s.moved = true;
          s.before = useEditorStore.getState().project.layers;
          element.setPointerCapture(pointer);
          window.addEventListener('touchmove', stop, { passive: false });
          setLifted(true);
        }, 400);
      },
      onPointerMove: (e: PointerEvent<HTMLButtonElement>) => {
        const s = state.current;
        if (!s.lifted) {
          if (Math.abs(e.clientX - s.x) > 6) window.clearTimeout(s.timer);
          return;
        }
        const by = Math.round((e.clientX - s.x) / e.currentTarget.offsetWidth);
        setLayers(shift(s.before, id, by));
      },
      onPointerUp: end,
      onPointerCancel: end,
    },
  };
}

function LayerChip({ layer, selected, onSelect }: LayerChipProps) {
  const drag = useChipDrag(layer.id);
  let className = drag.lifted ? 'lchip lchip--lifted' : 'lchip';
  if (selected) className += ' lchip--on';
  if (!layer.visible) className += ' lchip--hidden';

  return (
    <button
      type="button"
      className={className}
      onClick={() => !drag.moved() && onSelect()}
      onDoubleClick={() => layer.kind === 'group' && enterLevel(layer.id)}
      {...drag.handlers}
    >
      {layer.kind === 'fill' && layer.fillId !== null ? (
        <div className={`fthumb fthumb--${layer.fillId}`} />
      ) : null}
      {layer.media !== null && layer.kind !== 'audio' ? (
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
  const level = useHierarchy((s) => s.level);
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
              onClick={() => enterLevel(null)}
            >
              {t('root')}
            </button>
            {level !== null ? (
              <button type="button" className="chip chip--root">
                › {layers.find((l) => l.id === level)?.name}
              </button>
            ) : null}
            {childrenOf(layers, level).map((layer) => (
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
