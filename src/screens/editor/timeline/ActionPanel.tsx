import { useRef, useState } from 'react';
import { t } from '../../../i18n';
import { avOf } from '../../../engine/avProps';
import type { Layer } from '../../../engine/layers';
import { moveToLevel } from '../../../engine/reparent';
import { splitLayer } from '../../../engine/clips';
import { createLayerId } from '../../../engine/layers';
import { childrenOf, withDescendants } from '../../../engine/tree';
import { useEditorStore } from '../../../store/editorStore';
import { commitLayers, deleteLayers, enterLevel, groupLayers } from '../../../store/hierarchy';
import { useInspectorUi } from '../../../store/inspectorUiStore';
import { moveSelectedLayer } from '../../../store/layerActions';
import { editLayer } from '../../../store/layerEdit';
import { useTimeStore } from '../../../store/timeStore';
import { useTimeline } from '../../../store/timelineStore';
import { anchorFromElement } from '../anchor';
import { ValuePrompt } from '../ValuePrompt';
import { setVisible } from './RowControls';

interface Action {
  icon: string;
  label: string;
  run: (element: HTMLElement) => void;
  long?: () => void;
  off?: boolean;
}

function Button({ action }: { action: Action }) {
  const press = useRef({ timer: 0, long: false });
  return (
    <button
      type="button"
      className="tld-act"
      disabled={action.off}
      aria-label={action.label}
      onPointerDown={() => {
        press.current.long = false;
        if (!action.long) return;
        press.current.timer = window.setTimeout(() => {
          press.current.long = true;
          action.long?.();
        }, 450);
      }}
      onPointerUp={() => window.clearTimeout(press.current.timer)}
      onClick={(e) => !press.current.long && action.run(e.currentTarget)}
    >
      <b>{action.icon}</b>
      <span>{action.label}</span>
    </button>
  );
}

/** Removes the part before (-1) or after (1) the playhead. */
export function cut(layer: Layer, side: -1 | 1): void {
  const time = useTimeStore.getState().time;
  if (time <= layer.start || time >= layer.start + layer.duration) return;
  if (side > 0) return editLayer('Cut Right', layer.id, { duration: time - layer.start });
  const gone = time - layer.start;
  editLayer('Cut Left', layer.id, {
    start: time,
    duration: layer.duration - gone,
    av: layer.media?.duration ? { ...layer.av, trimIn: avOf(layer).trimIn + gone / layer.stretch } : layer.av,
  });
}

function ungroup(group: Layer): void {
  const { project, selectLayer } = useEditorStore.getState();
  const time = useTimeStore.getState().time;
  let after = project.layers;
  for (const child of childrenOf(project.layers, group.id)) {
    after = moveToLevel(after, child.id, group.parentId ?? null, time, project);
  }
  selectLayer(null);
  commitLayers('Ungroup', project.layers, after.filter((l) => l.id !== group.id));
}

export function ActionPanel({ layer }: { layer: Layer }) {
  const time = useTimeStore((s) => s.time);
  const [slider, setSlider] = useState<'speed' | 'volume' | null>(null);
  const [renaming, setRenaming] = useState(false);
  const [asking, setAsking] = useState(false);
  const saved = useRef(100);
  const inside = time > layer.start && time < layer.start + layer.duration;
  const media = Boolean(layer.media?.duration);
  const sound = Boolean(layer.media?.audio);
  const volume = avOf(layer).volume;
  const group = layer.kind === 'group';
  const hasChildren = childrenOf(useEditorStore.getState().project.layers, layer.id).length > 0;

  const timing: Action[] = [
    { icon: 'â±', label: t('tlSpeed'), off: !media, run: () => setSlider(slider === 'speed' ? null : 'speed') },
    { icon: '[âœ‚', label: t('tlCutLeft'), off: !inside, run: () => cut(layer, -1) },
    { icon: 'âœ‚', label: t('tlSplit'), off: !inside || group, run: () => useEditorStore.getState().splitSelected() },
    { icon: 'âœ‚]', label: t('tlCutRight'), off: !inside, run: () => cut(layer, 1) },
    {
      icon: sound && volume > 0 ? 'ðŸ”Š' : 'ðŸ”‡',
      label: t('propVolume'),
      off: !sound,
      long: () => setSlider('volume'),
      run: () => {
        if (volume > 0) saved.current = volume;
        editLayer('Volume', layer.id, { av: { ...layer.av, volume: volume > 0 ? 0 : saved.current } });
      },
    },
  ];
  const layerActions: Action[] = [
    ...(group ? [{ icon: 'â†³', label: t('tlEditGroup'), run: () => enterLevel(layer.id) }] : []),
    { icon: 'â§‰', label: t('tlDuplicate'), run: () => useEditorStore.getState().duplicateSelectedLayer() },
    { icon: 'âœŽ', label: t('menuRename'), run: () => setRenaming(true) },
    {
      icon: 'ðŸ—‘',
      label: t('delete'),
      run: () => (hasChildren ? setAsking(true) : deleteLayers([layer.id])),
    },
    { icon: 'â†‘', label: t('menuMoveUp'), run: () => moveSelectedLayer(1) },
    { icon: 'â†“', label: t('menuMoveDown'), run: () => moveSelectedLayer(-1) },
    {
      icon: 'â˜°',
      label: t('tlProperties'),
      run: () => {
        useInspectorUi.getState().setCurveRow(null);
        useInspectorUi.getState().setTextPage(null);
        document.querySelector('.inspector__body')?.scrollTo({ top: 0, behavior: 'smooth' });
      },
    },
    ...(group ? [{ icon: 'âŠŸ', label: t('tlUngroup'), run: () => ungroup(layer) }] : []),
    { icon: 'â‹¯', label: t('tlMore'), run: (el) => useEditorStore.getState().openLayerMenu(anchorFromElement(el)) },
  ];

  return (
    <div className="tld-panel">
      <div className="tld-acts">{timing.map((a) => <Button key={a.label} action={a} />)}</div>
      {slider ? (
        <label className="tld-slider">
          <input
            type="range"
            min={slider === 'speed' ? 25 : 0}
            max={slider === 'speed' ? 400 : 200}
            defaultValue={slider === 'speed' ? Math.round(100 / layer.stretch) : volume}
            onPointerUp={(e) => {
              const v = Number(e.currentTarget.value);
              if (slider === 'volume') return editLayer('Volume', layer.id, { av: { ...layer.av, volume: v } });
              const stretch = 100 / v;
              editLayer('Speed', layer.id, { stretch, duration: (layer.duration / layer.stretch) * stretch });
            }}
          />
          <span>{slider === 'speed' ? `${Math.round(100 / layer.stretch)}%` : `${volume}%`}</span>
        </label>
      ) : null}
      <div className="tld-acts">{layerActions.map((a) => <Button key={a.label} action={a} />)}</div>
      {renaming ? (
        <ValuePrompt
          title={t('menuRename')}
          initial={layer.name}
          onOk={(name) => name && editLayer('Rename', layer.id, { name, renamed: true })}
          onClose={() => setRenaming(false)}
        />
      ) : null}
      {asking ? (
        <div className="tld-confirm">
          <span>{t('deleteAsk')}</span>
          <button type="button" onClick={() => setAsking(false)}>{t('cancel')}</button>
          <button type="button" className="is-danger" onClick={() => deleteLayers([layer.id])}>{t('confirm')}</button>
        </div>
      ) : null}
    </div>
  );
}

function duplicateMany(ids: readonly string[]): void {
  const before = useEditorStore.getState().project.layers;
  const inside = withDescendants(before, ids);
  const fresh = new Map([...inside].map((id) => [id, createLayerId()]));
  const copies = before
    .filter((l) => inside.has(l.id))
    .map((l) => ({ ...l, id: fresh.get(l.id) ?? l.id, parentId: fresh.get(l.parentId ?? '') ?? l.parentId }));
  commitLayers('Duplicate', before, [...before, ...copies]);
}

function splitMany(ids: readonly string[]): void {
  const before = useEditorStore.getState().project.layers;
  const time = useTimeStore.getState().time;
  const after = before.flatMap((l) => {
    const parts = ids.includes(l.id) && l.kind !== 'group' ? splitLayer(l, time, createLayerId()) : null;
    return parts ?? [l];
  });
  if (after.length !== before.length) commitLayers('Split All', before, after);
}

export function MultiPanel({ ids }: { ids: string[] }) {
  const done = () => useTimeline.setState({ selectedIds: [] });
  const actions: Action[] = [
    { icon: 'ðŸ“', label: t('menuGroup'), run: () => (groupLayers(ids), done()) },
    { icon: 'â§‰', label: t('tlDuplicate'), run: () => (duplicateMany(ids), done()) },
    { icon: 'ðŸ—‘', label: t('delete'), run: () => (deleteLayers(ids), done()) },
    {
      icon: 'ðŸ‘',
      label: t('tlHideShow'),
      run: () => {
        const show = useEditorStore.getState().project.layers.some((l) => ids.includes(l.id) && !l.visible);
        setVisible(new Set(ids), () => show);
      },
    },
    { icon: 'âœ‚', label: t('tlSplit'), run: () => splitMany(ids) },
    { icon: 'âœ•', label: t('cancel'), run: done },
  ];
  return (
    <div className="tld-panel">
      <div className="tld-acts">{actions.map((a) => <Button key={a.label} action={a} />)}</div>
    </div>
  );
}
