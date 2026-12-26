import { create } from 'zustand';

interface Hierarchy {
  /** Group being edited; null = Root. */
  level: string | null;
  manager: boolean;
}

export const useHierarchy = create<Hierarchy>(() => ({ level: null, manager: false }));
