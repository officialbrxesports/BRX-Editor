import { create } from 'zustand';

export type ExportState = 'running' | 'done' | 'error' | 'unsupported';

interface ExportJob {
  name: string;
  /** 0 to 1. */
  progress: number;
  state: ExportState;
  controller: AbortController;
}

interface ExportStoreState {
  job: ExportJob | null;
  begin: (name: string, controller: AbortController) => void;
  setProgress: (progress: number) => void;
  finish: (state: ExportState) => void;
  close: () => void;
}

export const useExportStore = create<ExportStoreState>()((set) => ({
  job: null,
  begin: (name, controller) => set({ job: { name, progress: 0, state: 'running', controller } }),
  setProgress: (progress) =>
    set((s) => (s.job === null ? s : { job: { ...s.job, progress } })),
  finish: (state) => set((s) => (s.job === null ? s : { job: { ...s.job, state } })),
  close: () => set({ job: null }),
}));
