import { useEffect } from 'react';
import { useEditorStore } from '../../store/editorStore';
import { useToastStore } from '../../store/toastStore';

const TOAST_MS = 2000; // Assumption: not measurable from a still screenshot.

/**
 * Orange toast. Normal toasts sit over the Inspector column (screenshot 11); drag toasts
 * float 1.5em above the pointer (screenshots 14 to 16) and stay until hidden.
 */
export function Toast() {
  const toast = useToastStore((s) => s.toast);
  const hide = useToastStore((s) => s.hide);
  const inspectorFrac = useEditorStore((s) => s.inspectorFrac);

  useEffect(() => {
    if (toast === null || toast.anchorY !== null) return;
    const id = window.setTimeout(hide, TOAST_MS);
    return () => window.clearTimeout(id);
  }, [toast, hide]);

  // Do not leave a toast behind when the editor is closed.
  useEffect(() => hide, [hide]);

  if (toast === null) return null;

  if (toast.anchorY !== null) {
    return (
      <div
        className="toast toast--drag"
        style={{ left: `${inspectorFrac * 50}vw`, top: `calc(${toast.anchorY}px - 3.39em)` }}
        role="status"
      >
        <span className="toast__text">{toast.text}</span>
      </div>
    );
  }

  return (
    <div className="toast" style={{ left: `${inspectorFrac * 50}%` }} role="status">
      <span className="toast__text">{toast.text}</span>
    </div>
  );
}
