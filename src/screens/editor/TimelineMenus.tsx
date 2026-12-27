import { t } from '../../i18n';
import { childrenOf } from '../../engine/tree';
import { useBackHandler } from '../../platform/useBackHandler';
import { useEditorStore } from '../../store/editorStore';
import { useHierarchy } from '../../store/levelStore';
import { useSettingsStore } from '../../store/settingsStore';
import { useTimelineUi } from '../../store/timelineUiStore';
import { useTimeStore } from '../../store/timeStore';

export function TimelineMenu({ kind, onClose }: { kind: 'time' | 'more'; onClose: () => void }) {
  const { snap, timecode, setSnap, setTimecode } = useSettingsStore();
  const collapsed = useTimelineUi((s) => s.collapsed);
  useBackHandler(() => {
    onClose();
    return true;
  });

  const selectAll = () => {
    const { project, selectLayer } = useEditorStore.getState();
    const top = childrenOf(project.layers, useHierarchy.getState().level).at(-1);
    if (!top) return;
    selectLayer(top.id);
    useTimelineUi.setState({ selectAll: true });
  };
  const run = (action: () => void) => () => {
    action();
    onClose();
  };

  return (
    <>
      <div className="tmback" onClick={onClose} />
      <div className="tmpop">
        {kind === 'time' ? (
          <>
            <strong>{t('timeTitle')}</strong>
            <label>
              {t('timeSnap')}
              <input type="checkbox" checked={snap} onChange={(e) => setSnap(e.target.checked)} />
            </label>
            <span>{t('timeCode')}</span>
            <label>
              H:MM:SS:FF
              <input type="radio" checked={timecode === 'time'} onChange={() => setTimecode('time')} />
            </label>
            <label>
              {t('timeFrames')}
              <input type="radio" checked={timecode === 'frames'} onChange={() => setTimecode('frames')} />
            </label>
          </>
        ) : (
          <>
            <button type="button" onClick={run(selectAll)}>{t('selectAll')}</button>
            <button type="button" onClick={run(() => useTimeStore.setState({ zoom: 1, viewStart: 0 }))}>
              {t('zoomFit')}
            </button>
            <button type="button" onClick={run(() => useTimelineUi.setState({ collapsed: !collapsed }))}>
              {t(collapsed ? 'lanesExpand' : 'lanesCollapse')}
            </button>
          </>
        )}
      </div>
    </>
  );
}
