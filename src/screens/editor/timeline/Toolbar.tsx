import { useRef, useState } from 'react';
import { t } from '../../../i18n';
import { formatTimecode } from '../../../engine/timecode';
import { useBackHandler } from '../../../platform/useBackHandler';
import { toggleBookmark } from '../../../store/bookmarkActions';
import { useEditorStore } from '../../../store/editorStore';
import { runVideoExport } from '../../../store/exportActions';
import { useHierarchy } from '../../../store/levelStore';
import { useNavStore } from '../../../store/navStore';
import { useSettingsStore } from '../../../store/settingsStore';
import { useTimeStore } from '../../../store/timeStore';
import { useTimeline } from '../../../store/timelineStore';
import { childrenOf } from '../../../engine/tree';
import { BookmarkIcon, NextKeyIcon, PlayIcon, PrevKeyIcon } from '../editorIcons';
import { HierarchyMenu } from '../HierarchyMenu';
import { UndoRedo } from '../UndoRedo';
import { ClipTimeDialog } from '../ClipTimeDialog';
import type { ClipTimeKey } from '../ClipTimeDialog';
import { PauseIcon } from './icons';
import { fit, jump, seek, togglePlay } from './points';
import { setVisible } from './RowControls';

function JumpButton({ way }: { way: -1 | 1 }) {
  const press = useRef({ timer: 0, long: false });
  return (
    <button
      type="button"
      className="tld-btn"
      aria-label={way < 0 ? 'Jump to start' : 'Jump to end'}
      onPointerDown={() => {
        press.current.long = false;
        press.current.timer = window.setTimeout(() => {
          press.current.long = true;
          jump(way);
        }, 450);
      }}
      onPointerUp={() => window.clearTimeout(press.current.timer)}
      onDoubleClick={() => jump(way)}
      onClick={() => {
        if (!press.current.long) seek(way < 0 ? 0 : useEditorStore.getState().project.duration);
      }}
    >
      {way < 0 ? <PrevKeyIcon /> : <NextKeyIcon />}
    </button>
  );
}

function Overflow({ onClose, onHierarchy }: { onClose: () => void; onHierarchy: () => void }) {
  const { snap, timecode, setSnap, setTimecode } = useSettingsStore();
  useBackHandler(() => {
    onClose();
    return true;
  });
  const all = (visible: boolean) => {
    const { layers } = useEditorStore.getState().project;
    setVisible(new Set(layers.map((l) => l.id)), () => visible);
  };
  const selectAll = () => {
    const { layers } = useEditorStore.getState().project;
    useEditorStore.getState().selectLayer(null);
    useTimeline.setState({ selectedIds: childrenOf(layers, useHierarchy.getState().level).map((l) => l.id) });
  };
  const items: [string, () => void][] = [
    [t('tlHome'), () => useNavStore.getState().pop()],
    [t('export'), () => void runVideoExport(useEditorStore.getState().project)],
    [t('tlHelp'), () => useTimeline.setState({ help: true })],
    [`${t('timeSnap')}: ${snap ? t('on') : t('off')}`, () => setSnap(!snap)],
    [`${t('timeCode')}: ${timecode === 'time' ? 'H:MM:SS:FF' : t('timeFrames')}`, () => setTimecode(timecode === 'time' ? 'frames' : 'time')],
    [`${t('layerManager')} / ${t('captureSave')} â€¦`, onHierarchy],
    [t('tlShowAll'), () => all(true)],
    [t('tlHideAll'), () => all(false)],
    [t('selectAll'), selectAll],
  ];
  return (
    <>
      <div className="tld-back-drop" onClick={onClose} />
      <div className="tld-menu">
        {items.map(([label, run]) => (
          <button
            type="button"
            key={label}
            onClick={() => {
              run();
              onClose();
            }}
          >
            {label}
          </button>
        ))}
      </div>
    </>
  );
}

export function Toolbar({ width }: { width: () => number }) {
  const playing = useTimeStore((s) => s.playing);
  const [menu, setMenu] = useState(false);
  const [hierarchy, setHierarchy] = useState(false);
  return (
    <div className="tld-bar">
      <UndoRedo className="tld-ur" />
      <JumpButton way={-1} />
      <button type="button" className="tld-btn" aria-label={playing ? 'Pause' : 'Play'} onClick={togglePlay}>
        {playing ? <PauseIcon /> : <PlayIcon />}
      </button>
      <JumpButton way={1} />
      <button type="button" className="tld-btn" aria-label={t('helpMarker')} onClick={() => toggleBookmark(useTimeStore.getState().time)}>
        <BookmarkIcon />
      </button>
      <button type="button" className="tld-btn" aria-label="Fit" onClick={() => fit(width())}>â¤¢</button>
      <button type="button" className="tld-btn" aria-label="Menu" onClick={() => setMenu(!menu)}>â‹¯</button>
      {menu ? <Overflow onClose={() => setMenu(false)} onHierarchy={() => setHierarchy(true)} /> : null}
      {hierarchy ? <HierarchyMenu onClose={() => setHierarchy(false)} /> : null}
    </div>
  );
}

/** Replaces the toolbar while a clip is dragged or trimmed. */
export function InfoBar() {
  const drag = useTimeline((s) => s.drag);
  const fps = useEditorStore((s) => s.project.fps);
  if (!drag) return null;
  const { before, after, mode } = drag;
  const time = (v: number) => formatTimecode(Math.abs(v), fps);
  const signed = (v: number) => `${v < 0 ? 'âˆ’' : '+'}${time(v)}`;
  const inside = (l: typeof after) => l.av?.trimIn ?? 0;
  const length = (l: typeof after) => l.duration / l.stretch;
  const cells =
    mode === 'move'
      ? [`|â† ${time(after.start)}`, `â‡” ${signed(after.start - before.start)}`]
      : [
          `Start ${time(after.start)}`,
          `In ${time(inside(after))}`,
          `End ${time(after.start + after.duration)}`,
          `Out ${time(inside(after) + length(after))}`,
          `${t('clipDuration')} ${time(after.duration)}`,
          `Î” ${signed(after.duration - before.duration)}`,
        ];
  return (
    <div className="tld-info">
      {cells.map((c, i) => (
        <span key={i}>{c}</span>
      ))}
    </div>
  );
}

/** Start and Duration of the selected layer; tapping one opens the timecode dialog. */
export function Timing({ id }: { id: string }) {
  const layer = useEditorStore((s) => s.project.layers.find((l) => l.id === id));
  const fps = useEditorStore((s) => s.project.fps);
  const [editing, setEditing] = useState<ClipTimeKey | null>(null);
  if (!layer) return null;
  return (
    <div className="tld-timing">
      {(['start', 'duration'] as const).map((key) => (
        <button type="button" key={key} onClick={() => setEditing(key)}>
          {t(key === 'start' ? 'clipStart' : 'clipDuration')} <b>{formatTimecode(layer[key], fps)}</b>
        </button>
      ))}
      {editing ? <ClipTimeDialog layer={layer} field={editing} onClose={() => setEditing(null)} /> : null}
    </div>
  );
}
