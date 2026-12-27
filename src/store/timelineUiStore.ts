import { create } from 'zustand';

export const useTimelineUi = create<{ selectAll: boolean; collapsed: boolean }>(() => ({
  selectAll: false,
  collapsed: false,
}));
