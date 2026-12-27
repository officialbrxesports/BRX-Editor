import { useState } from 'react';
import { HelpOverlay } from './HelpOverlay';
import { beatTimes } from '../../engine/beatEffects';
import { bookmarkAt, toggleBookmark } from '../../store/bookmarkActions';
import { formatTimecode } from '../../engine/timecode';
import { keyframeTimes, nextFrameTime, prevFrameTime } from '../../engine/timeline';
import { ExportIcon } from '../../components/icons';
import { useEditorStore } from '../../store/editorStore';
import { runVideoExport } from '../../store/exportActions';
import { useNavStore } from '../../store/navStore';
import { useTimeStore } from '../../store/timeStore';
import {
  BookmarkIcon,
  HelpIcon,
  HomeIcon,
  NextFrameIcon,
  NextKeyIcon,
  PlayIcon,
  PrevFrameIcon,
  PrevKeyIcon,
} from './editorIcons';
import { PauseIcon } from './transportIcons';
import { ZoomSlider } from './ZoomSlider';

const EPSILON = 1e-6;

export function TransportBar() {
  const pop = useNavStore((s) => s.pop);
  const fps = useEditorStore((s) => s.project.fps);
  const time = useTimeStore((s) => s.time);
  const [help, setHelp] = useState(false);
  const playing = useTimeStore((s) => s.playing);
  const bookmarks = useEditorStore((s) => s.project.bookmarks);
  const marked = bookmarkAt(bookmarks ?? [], time, fps) !== undefined;

  const duration = (): number => useEditorStore.getState().project.duration;

  const goTo = (target: number): void => {
    const clock = useTimeStore.getState();
    clock.pause();
    clock.seek(target, duration());
  };

  const togglePlay = (): void => {
    const state = useTimeStore.getState();
    if (state.playing) {
      state.pause();
      return;
    }
    if (state.time >= duration() - EPSILON) state.seek(0, duration());
    state.play();
  };

  // Assumption: with no keyframe in that direction, the buttons jump to the start / end.
  const jumpKeyframe = (direction: -1 | 1): void => {
    const now = useTimeStore.getState().time;
    const { project } = useEditorStore.getState();
    const times = [
      ...keyframeTimes(project),
      ...(project.bookmarks ?? []),
      ...project.layers.flatMap((l) => beatTimes(l).map((b) => b.time)),
    ];
    if (direction < 0) {
      const earlier = times.filter((t) => t < now - EPSILON);
      goTo(earlier.length > 0 ? Math.max(...earlier) : 0);
    } else {
      const later = times.filter((t) => t > now + EPSILON);
      goTo(later.length > 0 ? Math.min(...later) : duration());
    }
  };

  return (
    <div className="transport">
      <div className="transport__left">
        <button type="button" className="tbtn" aria-label="Home" onClick={pop}>
          <HomeIcon />
        </button>
        <button
          type="button"
          className="tbtn"
          aria-label="Export"
          onClick={() => {
            void runVideoExport(useEditorStore.getState().project);
          }}
        >
          <ExportIcon />
        </button>
        <span className="transport__time">{formatTimecode(time, fps)}</span>
      </div>

      <div className="transport__center">
        <button
          type="button"
          className="tbtn tbtn--wide"
          aria-label="Previous keyframe"
          onClick={() => jumpKeyframe(-1)}
        >
          <PrevKeyIcon />
        </button>
        <button
          type="button"
          className="tbtn tbtn--wide"
          aria-label="Previous frame"
          onClick={() => goTo(prevFrameTime(useTimeStore.getState().time, fps))}
        >
          <PrevFrameIcon />
        </button>
        <button
          type="button"
          className="tbtn tbtn--wide tbtn--play"
          aria-label={playing ? 'Pause' : 'Play'}
          onClick={togglePlay}
        >
          {playing ? <PauseIcon /> : <PlayIcon />}
        </button>
        <button
          type="button"
          className="tbtn tbtn--wide"
          aria-label="Next frame"
          onClick={() => goTo(nextFrameTime(useTimeStore.getState().time, fps))}
        >
          <NextFrameIcon />
        </button>
        <button
          type="button"
          className="tbtn tbtn--wide"
          aria-label="Next keyframe"
          onClick={() => jumpKeyframe(1)}
        >
          <NextKeyIcon />
        </button>
      </div>

      <div className="transport__right">
        <ZoomSlider />
        <button type="button" className="tbtn" aria-label="Bookmark"
          style={marked ? { color: 'var(--clip-select)' } : undefined}
          onClick={() => toggleBookmark(useTimeStore.getState().time)}
        >
          <BookmarkIcon />
        </button>
        <button type="button" className={help ? 'tbtn tbtn--help is-on' : 'tbtn tbtn--help'}
          aria-label="Help"
          onClick={() => setHelp(!help)}
        >
          <HelpIcon />
        </button>
      </div>
      {help ? <HelpOverlay onClose={() => setHelp(false)} /> : null}
    </div>
  );
}
