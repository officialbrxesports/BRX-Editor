import { create } from 'zustand';

export type HomeTab = 'projects' | 'mini';
export type ViewMode = 'grid' | 'list';
export type SortKey = 'time' | 'size';
export type HomeSheet = { kind: 'import' } | { kind: 'more'; id: string } | null;

interface HomeState {
  tab: HomeTab;
  view: ViewMode;
  sortKey: SortKey;
  manage: boolean;
  selected: string[];
  sheet: HomeSheet;
  setTab: (tab: HomeTab) => void;
  toggleView: () => void;
  toggleSort: () => void;
  startManage: () => void;
  cancelManage: () => void;
  toggleSelected: (id: string) => void;
  openSheet: (sheet: HomeSheet) => void;
  closeSheet: () => void;
}

export const useHomeStore = create<HomeState>()((set) => ({
  tab: 'projects',
  view: 'grid',
  sortKey: 'time',
  manage: false,
  selected: [],
  sheet: null,
  setTab: (tab) => set({ tab, manage: false, selected: [], sheet: null }),
  toggleView: () => set((s) => ({ view: s.view === 'grid' ? 'list' : 'grid' })),
  toggleSort: () => set((s) => ({ sortKey: s.sortKey === 'time' ? 'size' : 'time' })),
  startManage: () => set({ manage: true, selected: [] }),
  cancelManage: () => set({ manage: false, selected: [] }),
  toggleSelected: (id) =>
    set((s) => ({
      selected: s.selected.includes(id)
        ? s.selected.filter((x) => x !== id)
        : [...s.selected, id],
    })),
  openSheet: (sheet) => set({ sheet }),
  closeSheet: () => set({ sheet: null }),
}));
