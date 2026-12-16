import { create } from 'zustand';

interface ToastItem {
  id: number;
  text: string;
  /** Pointer height (px) for drag toasts, which stay until hidden. Null = normal timed toast. */
  anchorY: number | null;
}

interface ToastState {
  toast: ToastItem | null;
  show: (text: string) => void;
  showAt: (text: string, anchorY: number) => void;
  hide: () => void;
  hideAfter: (ms: number) => void;
}

let counter = 0;

export const useToastStore = create<ToastState>()((set, get) => ({
  toast: null,
  show: (text) => {
    counter += 1;
    set({ toast: { id: counter, text, anchorY: null } });
  },
  showAt: (text, anchorY) => {
    counter += 1;
    set({ toast: { id: counter, text, anchorY } });
  },
  hide: () => set({ toast: null }),
  hideAfter: (ms) => {
    const current = get().toast;
    if (current === null) return;
    const id = current.id;
    window.setTimeout(() => {
      const now = get().toast;
      if (now !== null && now.id === id) set({ toast: null });
    }, ms);
  },
}));

export function showToast(text: string): void {
  useToastStore.getState().show(text);
}

/** Toast that follows the pointer while a value is dragged. */
export function showToastAt(text: string, anchorY: number): void {
  useToastStore.getState().showAt(text, anchorY);
}

export function hideToastAfter(ms: number): void {
  useToastStore.getState().hideAfter(ms);
}
