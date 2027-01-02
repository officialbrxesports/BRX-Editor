import { useRef } from 'react';
import { t } from '../../../i18n';
import type { Layer } from '../../../engine/layers';
import { useEditorStore } from '../../../store/editorStore';
import { commitLayers, enterLevel } from '../../../store/hierarchy';
import { EyeIcon, EyeOffIcon, LayerTypeIcon } from '../layerIcons';
import { toggleMulti } from './Clip';
import { ROW } from './points';

/** Visibility before "solo", so that a second long press can restore it. */
let beforeSolo: Map<string, boolean> | null = null;

export function setVisible(ids: ReadonlySet<string>, visible: (l: Layer) => boolean): void {
  const before = useEditorStore.getState().project.layers;
  const after = before.map((l) => (ids.has(l.id) ? { ...l, visible: visible(l) } : l));
  commitLayers('Visibility', before, after);
}

function solo(layer: Layer): void {
  const level = layer.parentId ?? null;
  const siblings = useEditorStore.getState().project.layers.filter((l) => (l.parentId ?? null) === level);
  const ids = new Set(siblings.map((l) => l.id));
  if (beforeSolo) {
    const saved = beforeSolo;
    beforeSolo = null;
    setVisible(ids, (l) => saved.get(l.id) ?? true);
  } else {
    beforeSolo = new Map(siblings.map((l) => [l.id, l.visible]));
    setVisible(ids, (l) => l.id === layer.id);
  }
}

export function Pill({ layer, top }: { layer: Layer; top: number }) {
  const press = useRef({ timer: 0, long: false });
  const thumb = layer.media && layer.kind !== 'audio' ? layer.media.url : null;
  return (
    <div className="tld-pill" style={{ top, height: ROW - 6 }}>
      <button
        type="button"
        className="tld-eye"
        aria-label={t('helpEye')}
        onPointerDown={() => {
          press.current.long = false;
          press.current.timer = window.setTimeout(() => {
            press.current.long = true;
            solo(layer);
          }, 500);
        }}
        onPointerUp={() => window.clearTimeout(press.current.timer)}
        onPointerLeave={() => window.clearTimeout(press.current.timer)}
        onClick={() => {
          if (!press.current.long) useEditorStore.getState().toggleLayerVisible(layer.id);
        }}
      >
        {layer.visible ? <EyeIcon /> : <EyeOffIcon />}
      </button>
      <button
        type="button"
        className="tld-chip"
        aria-label={layer.name}
        onClick={() => useEditorStore.getState().selectLayer(layer.id)}
        onContextMenu={(e) => {
          e.preventDefault();
          toggleMulti(layer.id);
        }}
      >
        {thumb ? <img src={thumb} alt="" /> : layer.kind === 'group' ? 'ðŸ“' : layer.kind === 'audio' ? 'ðŸ”Š' : <LayerTypeIcon kind={layer.kind} className="tld-chip__icon" />}
      </button>
      {layer.kind === 'group' ? (
        <button type="button" className="tld-enter" aria-label={t('tlEnterGroup')} onClick={() => enterLevel(layer.id)}>â†³</button>
      ) : null}
    </div>
  );
}
