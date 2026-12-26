import { recordCommand, useEditorStore } from './editorStore';

export const bookmarkAt = (list: readonly number[], time: number, fps: number): number | undefined =>
  list.find((b) => Math.abs(b - time) < 0.999 / fps);

/** Adds a bookmark at `time`, or removes the one there. */
export function toggleBookmark(time: number): void {
  const { fps, bookmarks = [] } = useEditorStore.getState().project;
  const found = bookmarkAt(bookmarks, time, fps);
  const after =
    found === undefined
      ? [...bookmarks, Math.round(time * fps) / fps].sort((a, b) => a - b)
      : bookmarks.filter((b) => b !== found);
  const set = (list: number[]) => () =>
    useEditorStore.setState((s) => ({ project: { ...s.project, bookmarks: list } }));
  recordCommand('Bookmark', set(after), set(bookmarks));
}
