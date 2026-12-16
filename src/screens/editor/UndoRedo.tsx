import { useEditorStore } from '../../store/editorStore';
import { RedoIcon, UndoIcon } from './editorIcons';

interface UndoRedoProps {
  className: string;
}

/** Undo/redo pair. Every instance reads the same store, so all pairs stay in sync. */
export function UndoRedo({ className }: UndoRedoProps) {
  const canUndo = useEditorStore((s) => s.canUndo);
  const canRedo = useEditorStore((s) => s.canRedo);
  const undo = useEditorStore((s) => s.undo);
  const redo = useEditorStore((s) => s.redo);

  return (
    <div className={className}>
      <button type="button" className="ur" aria-label="Undo" disabled={!canUndo} onClick={undo}>
        <UndoIcon />
      </button>
      <button type="button" className="ur" aria-label="Redo" disabled={!canRedo} onClick={redo}>
        <RedoIcon />
      </button>
    </div>
  );
}
