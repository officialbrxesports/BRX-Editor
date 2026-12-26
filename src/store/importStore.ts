import { create } from 'zustand';

/** Progress (0 - 100) of the media file being imported, or null. */
export const useImport = create<{ percent: number | null }>(() => ({ percent: null }));
