import { useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { t } from '../../i18n';
import type { Layer } from '../../engine/layers';
import { layerLabel } from '../../engine/textProps';
import { arrange, childrenOf } from '../../engine/tree';
import { useBackHandler } from '../../platform/useBackHandler';
import { useEditorStore } from '../../store/editorStore';
import { commitLayers, deleteLayers, groupLayers } from '../../store/hierarchy';
import { editLayer } from '../../store/layerEdit';
import { useHierarchy } from '../../store/levelStore';
import { LayerTypeIcon } from './layerIcons';
import { UndoRedo } from './UndoRedo';
import { TrashIcon } from './timeline/icons';
import { ValuePrompt } from './ValuePrompt';

const ROW = 48;

export function LayerManager() {
  const layers = useEditorStore((s) => s.project.layers);
  const level = useHierarchy((s) => s.level);
  const [selected, setSelected] = useState<string[]>([]);
  const [multi, setMulti] = useState(false);
  const [asking, setAsking] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [closed, setClosed] = useState<string[]>([]);
  const press = useRef({ timer: 0, y: 0, lifted: false, dragged: false });
  const close = () => useHierarchy.setState({ manager: false });
  useBackHandler(() => {
    close();
    return true;
  });

  const picked = layers.filter((l) => selected.includes(l.id));
  const only = picked.length === 1 ? picked[0] : null;

  // Long press, then drag: the row lands where the finger is released.
  const drop = (layer: Layer, dy: number) => {
    const parent = layer.parentId ?? null;
    // Rows are listed top-most first.
    const ids = childrenOf(layers, parent).map((l) => l.id).reverse();
    const from = ids.indexOf(layer.id);
    const to = Math.min(ids.length - 1, Math.max(0, from + Math.round(dy / ROW)));
    if (to === from) return;
    ids.splice(to, 0, ...ids.splice(from, 1));
    commitLayers('Move Layer', layers, arrange(layers, parent, ids.reverse()));
  };

  const rows = (parent: string | null, depth: number): ReactElement[] =>
    childrenOf(layers, parent)
      .reverse()
      .flatMap((layer) => [
        <div
          key={layer.id}
          className={selected.includes(layer.id) ? 'mgr__row is-on' : 'mgr__row'}
          style={{ paddingLeft: 8 + depth * 20 }}
          onPointerDown={(e) => {
            const p = press.current;
            const element = e.currentTarget;
            const pointer = e.pointerId;
            p.y = e.clientY;
            p.dragged = false;
            p.timer = window.setTimeout(() => {
              p.lifted = true;
              p.dragged = true;
              element.setPointerCapture(pointer);
              element.classList.add('is-lifted');
              element.style.touchAction = 'none';
            }, 400);
          }}
          onPointerMove={(e) => {
            if (!press.current.lifted) {
              if (Math.abs(e.clientY - press.current.y) > 6) window.clearTimeout(press.current.timer);
              return;
            }
            e.currentTarget.style.transform = `translateY(${e.clientY - press.current.y}px)`;
          }}
          onPointerUp={(e) => {
            const p = press.current;
            window.clearTimeout(p.timer);
            e.currentTarget.style.transform = '';
            e.currentTarget.classList.remove('is-lifted');
            if (p.lifted) drop(layer, e.clientY - p.y);
            p.lifted = false;
          }}
          onPointerCancel={() => window.clearTimeout(press.current.timer)}
          onClick={() => {
            if (press.current.dragged) return;
            setAsking(false);
            setSelected((s) =>
              !multi ? [layer.id] : s.includes(layer.id) ? s.filter((i) => i !== layer.id) : [...s, layer.id],
            );
          }}
        >
          {layer.kind === 'group' ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setClosed((c) => (c.includes(layer.id) ? c.filter((i) => i !== layer.id) : [...c, layer.id]));
              }}
            >
              {closed.includes(layer.id) ? 'â–¸' : 'â–¾'}
            </button>
          ) : null}
          {layer.kind === 'group' ? <span>ðŸ“</span> : <LayerTypeIcon kind={layer.kind} className="mgr__icon" />}
          {layer.media && layer.kind !== 'audio' ? <img src={layer.media.url} alt="" /> : null}
          <span>{layerLabel(layer)}</span>
        </div>,
        ...(layer.kind === 'group' && !closed.includes(layer.id) ? rows(layer.id, depth + 1) : []),
      ]);

  return (
    <div className="mgr">
      <header className="mgr__head">
        <button type="button" aria-label={t('back')} onClick={close}>â€¹</button>
        <h2>{t('layerManager')}</h2>
      </header>
      <div className="mgr__bar">
        <UndoRedo className="mgr__undo" />
        <button type="button" aria-label={t('delete')} disabled={selected.length === 0} onClick={() => setAsking(true)}>
          <TrashIcon />
        </button>
        {asking ? (
          <button
            type="button"
            className="mgr__confirm"
            onClick={() => {
              deleteLayers(selected);
              setSelected([]);
              setAsking(false);
            }}
          >
            {t('delete')}?
          </button>
        ) : null}
        <button
          type="button"
          aria-label="Group"
          onClick={() => {
            // Only layers of one level can be grouped together.
            groupLayers(picked.filter((l) => (l.parentId ?? null) === level).map((l) => l.id));
            setSelected([]);
          }}
        >
          ðŸ“
        </button>
        <button type="button" disabled={!only} onClick={() => setRenaming(true)}>
          âœŽ {only ? layerLabel(only) : ''}
        </button>
        <button type="button" className={multi ? 'mgr__multi is-on' : 'mgr__multi'} onClick={() => setMulti(!multi)}>
          {t('multiSelect')}
        </button>
      </div>
      <div className="mgr__list">{rows(level, 0)}</div>
      {renaming && only ? (
        <ValuePrompt
          title={t('menuRename')}
          initial={only.name}
          onOk={(name) => name && editLayer('Rename', only.id, { name, renamed: true })}
          onClose={() => setRenaming(false)}
        />
      ) : null}
    </div>
  );
}
