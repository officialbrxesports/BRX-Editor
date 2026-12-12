import { create } from 'zustand';
import type { HomeTab } from './homeStore';
import { INITIAL_PROJECTS, INITIAL_TEMPLATES } from './projectsData';
import type { ProjectItem } from './projectsData';

let copyCounter = 0;

interface LibraryState {
  projects: ProjectItem[];
  templates: ProjectItem[];
  removeMany: (tab: HomeTab, ids: readonly string[]) => void;
  duplicate: (id: string) => void;
}

export const useLibraryStore = create<LibraryState>()((set) => ({
  projects: [...INITIAL_PROJECTS],
  templates: [...INITIAL_TEMPLATES],
  removeMany: (tab, ids) =>
    set((s) =>
      tab === 'mini'
        ? { templates: s.templates.filter((i) => !ids.includes(i.id)) }
        : { projects: s.projects.filter((i) => !ids.includes(i.id)) },
    ),
  duplicate: (id) =>
    set((s) => {
      const src = s.projects.find((i) => i.id === id);
      if (!src) return s;
      copyCounter += 1;
      const copy: ProjectItem = {
        ...src,
        id: `${src.id}-copy-${copyCounter}`,
        modified: Date.now(),
      };
      return { projects: [copy, ...s.projects] };
    }),
}));
