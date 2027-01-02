import { useEffect } from 'react';
import { toggleBookmark } from '../../../store/bookmarkActions';
import { useEditorStore } from '../../../store/editorStore';
import { useHierarchy } from '../../../store/levelStore';
import { enterLevel } from '../../../store/hierarchy';
import { useTimeStore } from '../../../store/timeStore';
import { useTimeline } from '../../../store/timelineStore';
import { cut } from './ActionPanel';
import { seek, togglePlay, zoomTo } from './points';

/** Desktop shortcuts. */
export function useKeys(width: () => number): void {
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as Element).closest('input, textarea, select')) return;
      const editor = useEditorStore.getState();
      const { time } = useTimeStore.getState();
      const { fps, duration, layers } = editor.project;
      const layer = layers.find((l) => l.id === editor.selectedId);
      const step = e.shiftKey ? 1 : 1 / fps;
      const zoom = (f: number) => zoomTo(useTimeline.getState().pps * f, width());
      const actions: Record<string, () => void> = {
        ' ': togglePlay,
        ArrowLeft: () => seek(time - step),
        ArrowRight: () => seek(time + step),
        Home: () => seek(0),
        End: () => seek(duration),
        m: () => toggleBookmark(time),
        s: () => editor.splitSelected(),
        '[': () => layer && cut(layer, -1),
        ']': () => layer && cut(layer, 1),
        Delete: () => editor.deleteSelectedLayer(),
        '+': () => zoom(1.25),
        '=': () => zoom(1.25),
        '-': () => zoom(0.8),
        Escape: () => {
          if (editor.selectedId) editor.selectLayer(null);
          else enterLevel(layers.find((l) => l.id === useHierarchy.getState().level)?.parentId ?? null);
        },
      };
      if (e.ctrlKey || e.metaKey) {
        if (e.key === 'z') editor.undo();
        else if (e.key === 'y') editor.redo();
        else return;
        e.preventDefault();
        return;
      }
      // Escape is left to the Back handling when there is nothing to deselect or leave.
      if (e.key === 'Escape' && !editor.selectedId && useHierarchy.getState().level === null) return;
      const run = actions[e.key];
      if (!run) return;
      e.preventDefault();
      e.stopPropagation();
      run();
    };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  });
}
