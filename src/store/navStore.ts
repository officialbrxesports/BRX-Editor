import { create } from 'zustand';

export type ScreenId = 'home' | 'settings' | 'support' | 'pro' | 'editor';

interface NavState {
  stack: ScreenId[];
  push: (id: ScreenId) => void;
  pop: () => void;
  reset: (id: ScreenId) => void;
}

export const useNavStore = create<NavState>()((set) => ({
  stack: ['home'],
  push: (id) => set((state) => ({ stack: [...state.stack, id] })),
  pop: () =>
    set((state) =>
      state.stack.length > 1 ? { stack: state.stack.slice(0, -1) } : state,
    ),
  reset: (id) => set({ stack: [id] }),
}));
