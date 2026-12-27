import { create } from 'zustand';
import {
  deleteProject,
  duplicateProject,
  listProjects,
  renameProject,
} from '../engine/storage/projectStore';
import type { HomeTab } from './homeStore';
import { INITIAL_TEMPLATES } from './projectsData';
import type { ProjectItem } from './projectsData';

const PLACEHOLDER_THUMB = 'linear-gradient(160deg,#2a2d33,#14161a)';

/** Object URLs of the project thumbnails currently shown. */
let thumbUrls: string[] = [];

interface Renaming {
  id: string;
  name: string;
}

interface LibraryState {
  projects: ProjectItem[];
  templates: ProjectItem[];
  renaming: Renaming | null;
  /** Items waiting for the delete confirmation. */
  deleting: { tab: HomeTab; ids: readonly string[] } | null;
  /** Projects waiting for a tag. */
  tagging: readonly string[] | null;
  /** Project whose copyright dialog or assets page is open. */
  copyrightId: string | null;
  assetsId: string | null;

  /** Reads the saved projects from storage. */
  refresh: () => Promise<void>;
  removeMany: (tab: HomeTab, ids: readonly string[]) => void;
  duplicate: (id: string) => void;
  startRename: (id: string) => void;
  cancelRename: () => void;
  confirmRename: (name: string) => void;
}

export const useLibraryStore = create<LibraryState>()((set, get) => ({
  projects: [],
  templates: [...INITIAL_TEMPLATES],
  renaming: null,
  deleting: null,
  tagging: null,
  copyrightId: null,
  assetsId: null,

  refresh: async () => {
    try {
      const summaries = await listProjects();
      const urls: string[] = [];
      const items = summaries.map((s): ProjectItem => {
        let thumb = PLACEHOLDER_THUMB;
        if (s.thumbnail !== null) {
          const url = URL.createObjectURL(s.thumbnail);
          urls.push(url);
          thumb = `url("${url}") center / cover no-repeat`;
        }
        return { author: s.author, tag: s.tag, id: s.id, name: s.name, thumb, modified: s.modified, sizeMb: s.sizeBytes / 1048576 };
      });
      const old = thumbUrls;
      thumbUrls = urls;
      set({ projects: items });
      old.forEach((url) => URL.revokeObjectURL(url));
    } catch {
      set({ projects: [] });
    }
  },

  removeMany: (tab, ids) => {
    if (tab === 'mini') {
      set((s) => ({ templates: s.templates.filter((i) => !ids.includes(i.id)) }));
      return;
    }
    set((s) => ({ projects: s.projects.filter((i) => !ids.includes(i.id)) }));
    void Promise.all(ids.map((id) => deleteProject(id)))
      .catch(() => undefined)
      .then(() => get().refresh());
  },

  duplicate: (id) => {
    void duplicateProject(id)
      .catch(() => null)
      .then(() => get().refresh());
  },

  startRename: (id) => {
    const item = get().projects.find((p) => p.id === id);
    if (item) set({ renaming: { id, name: item.name } });
  },

  cancelRename: () => set({ renaming: null }),

  confirmRename: (name) => {
    const target = get().renaming;
    set({ renaming: null });
    const trimmed = name.trim();
    if (target === null || trimmed === '') return;
    void renameProject(target.id, trimmed)
      .catch(() => undefined)
      .then(() => get().refresh());
  },
}));
