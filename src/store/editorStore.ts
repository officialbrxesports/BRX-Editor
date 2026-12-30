import { useTimelineUi } from "./timelineUiStore";
import { childrenOf, withDescendants } from "../engine/tree";
import { useHierarchy } from "./levelStore";
import { create } from "zustand";
import { History } from "../engine/history";
import type { Command } from "../engine/history";
import { computeDuration, splitLayer } from "../engine/clips";
import { createLayer, createLayerId } from "../engine/layers";
import type { FillId, Layer, LayerKind } from "../engine/layers";
import { fitToLimits, isFourKClass } from "../engine/media";
import type { MediaInfo } from "../engine/media";
import {
  MAX_SIZE,
  MIN_SIZE,
  createProject,
  resolutionForRatio,
} from "../engine/project";
import type {
  PreviewRenderMode,
  Project,
  RatioId,
  Resolution,
} from "../engine/project";
import { useInspectorUi } from "./inspectorUiStore";
import { useTimeStore } from "./timeStore";

export type PickerId =
  | "ratio"
  | "fps"
  | "previewResolution"
  | "previewRenderMode"
  | "linkTo"
  | "border"
  | "direction";
export type SizeField = "width" | "height";
export type NewLayerPage =
  | "root"
  | "media"
  | "shape"
  | "fill"
  | "threeD"
  | "import";
export type FillTab =
  | "pattern"
  | "procedural"
  | "audioVisualization"
  | "lensFlare";

export interface NewLayerSpec {
  kind: LayerKind;
  name: string;
  fillId: FillId | null;
  media?: MediaInfo | null;
}

/** Where the layer "..." menu hangs: horizontal centre and bottom edge of the pressed button. */
export interface LayerMenuAnchor {
  centerX: number;
  bottom: number;
}

const INSPECTOR_MIN = 0.25;
const INSPECTOR_MAX = 0.55;
const BAR_MIN = 0.12;
const BAR_MAX = 0.97;

// Defaults measured from the reference recording.
const INSPECTOR_DEFAULT = 0.368;
const BAR_DEFAULT = 0.534;

const history = new History();

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function isSame(before: Partial<Project>, after: Partial<Project>): boolean {
  const keys = Object.keys(after) as (keyof Project)[];
  return keys.every((key) => before[key] === after[key]);
}

interface EditorState {
  project: Project;
  canUndo: boolean;
  canRedo: boolean;
  /** Inspector width as a fraction of the editor width. */
  inspectorFrac: number;
  /** Top of the blue layer bar as a fraction of the area above the ruler. */
  barFrac: number;
  settingsExpanded: boolean;
  picker: PickerId | null;
  sizeField: SizeField | null;
  /** null = Root is selected. */
  selectedId: string | null;
  newLayerPage: NewLayerPage | null;
  fillTab: FillTab;
  layerMenu: LayerMenuAnchor | null;
  /** Set to the project size when the "4K Video is not recommended" dialog should show. */
  warning: Resolution | null;

  timelineOpen: boolean;
  toggleTimeline: () => void;
  splitSelected: () => void;
  newProject: () => void;
  setRatio: (ratio: RatioId) => void;
  setFps: (fps: number) => void;
  setPreviewResolution: (value: number) => void;
  setPreviewRenderMode: (mode: PreviewRenderMode) => void;
  swapResolution: () => void;
  setResolutionValue: (field: SizeField, value: number) => void;
  undo: () => void;
  redo: () => void;

  addLayer: (spec: NewLayerSpec) => void;
  importImageLayer: (media: MediaInfo, name: string) => void;
  /** Returns the removed layer (so the caller can show a toast), or null. */
  deleteSelectedLayer: () => Layer | null;
  duplicateSelectedLayer: () => void;
  toggleLayerVisible: (id: string) => void;
  selectLayer: (id: string | null) => void;

  toggleSettings: () => void;
  openPicker: (id: PickerId) => void;
  closePicker: () => void;
  openSizeDialog: (field: SizeField) => void;
  closeSizeDialog: () => void;
  setInspectorFrac: (value: number) => void;
  setBarFrac: (value: number) => void;

  openNewLayer: () => void;
  openNewLayerPage: (page: NewLayerPage) => void;
  /** One step back: sub-page -> menu -> closed. */
  newLayerBack: () => void;
  setFillTab: (tab: FillTab) => void;
  openLayerMenu: (anchor: LayerMenuAnchor) => void;
  closeLayerMenu: () => void;
  closeWarning: () => void;
}

export const useEditorStore = create<EditorState>()((set, get) => {
  const syncFlags = (): void => {
    set({ canUndo: history.canUndo, canRedo: history.canRedo });
  };

  const runCommand = (
    label: string,
    apply: () => void,
    revert: () => void,
  ): void => {
    const command: Command = { label, apply, revert };
    history.execute(command);
    syncFlags();
  };

  /** Records one undoable change of project fields. */
  const commit = (
    label: string,
    before: Partial<Project>,
    after: Partial<Project>,
  ): void => {
    if (isSame(before, after)) return;
    runCommand(
      label,
      () => set((s) => ({ project: { ...s.project, ...after } })),
      () => set((s) => ({ project: { ...s.project, ...before } })),
    );
  };

  const updateLayers = (update: (layers: Layer[]) => Layer[]): void => {
    set((s) => ({
      project: { ...s.project, layers: update(s.project.layers) },
    }));
  };

  return {
    project: createProject(),
    canUndo: false,
    canRedo: false,
    inspectorFrac: INSPECTOR_DEFAULT,
    barFrac: BAR_DEFAULT,
    settingsExpanded: true,
    picker: null,
    sizeField: null,
    selectedId: null,
    newLayerPage: null,
    fillTab: "pattern",
    layerMenu: null,
    warning: null,
    timelineOpen: false,
    toggleTimeline: () => set((s) => ({ timelineOpen: !s.timelineOpen })),

    splitSelected: () => {
      const { project, selectedId } = get();
      const original = project.layers.find((l) => l.id === selectedId);
      if (!original || original.kind === "group") return;
      const parts = splitLayer(
        original,
        useTimeStore.getState().time,
        createLayerId(),
      );
      if (!parts) return;
      const [first, second] = parts;
      const before = project.layers;
      const after = before.flatMap((l) =>
        l.id === original.id ? [first, second] : [l],
      );
      runCommand(
        "Split Layer",
        () =>
          set((s) => ({
            project: { ...s.project, layers: after },
            selectedId: second.id,
          })),
        () =>
          set((s) => ({
            project: { ...s.project, layers: before },
            selectedId: original.id,
          })),
      );
    },

    newProject: () => {
      history.clear();
      useInspectorUi.getState().resetTransient();
      set({
        project: createProject(),
        canUndo: false,
        canRedo: false,
        settingsExpanded: true,
        picker: null,
        sizeField: null,
        selectedId: null,
        newLayerPage: null,
        fillTab: "pattern",
        layerMenu: null,
        warning: null,
      });
    },

    setRatio: (ratio) => {
      const p = get().project;
      const before = { ratio: p.ratio, width: p.width, height: p.height };
      const after =
        ratio === "custom"
          ? { ratio, width: p.width, height: p.height }
          : { ratio, ...resolutionForRatio(ratio) };
      commit("Ratio", before, after);
    },

    setFps: (fps) => commit("FPS", { fps: get().project.fps }, { fps }),

    setPreviewResolution: (value) =>
      commit(
        "Preview Resolution",
        { previewResolution: get().project.previewResolution },
        { previewResolution: value },
      ),

    setPreviewRenderMode: (mode) =>
      commit(
        "Preview Render Mode",
        { previewRenderMode: get().project.previewRenderMode },
        { previewRenderMode: mode },
      ),

    swapResolution: () => {
      const p = get().project;
      commit(
        "Swap Resolution",
        { width: p.width, height: p.height },
        { width: p.height, height: p.width },
      );
    },

    setResolutionValue: (field, value) => {
      if (!Number.isFinite(value)) return;
      const next = Math.round(clamp(value, MIN_SIZE, MAX_SIZE));
      const p = get().project;
      if (field === "width") {
        commit("Resolution", { width: p.width }, { width: next });
      } else {
        commit("Resolution", { height: p.height }, { height: next });
      }
      const q = get().project;
      if (q[field] !== p[field] && isFourKClass(q.width, q.height)) {
        set({ warning: { width: q.width, height: q.height } });
      }
    },

    undo: () => {
      history.undo();
      syncFlags();
    },

    redo: () => {
      history.redo();
      syncFlags();
    },

    addLayer: (spec) => {
      const layer = createLayer({
        kind: spec.kind,
        name: spec.name,
        fillId: spec.fillId,
        media: spec.media ?? null,
      });
      layer.start = useTimeStore.getState().time;
      layer.parentId = useHierarchy.getState().level;
      // An empty group has no length until layers enter it.
      if (layer.kind === "group") layer.duration = 0;
      const previous = get().selectedId;
      runCommand(
        "Add Layer",
        () => {
          updateLayers((layers) => [...layers, layer]);
          set({ selectedId: layer.id });
        },
        () => {
          updateLayers((layers) => layers.filter((l) => l.id !== layer.id));
          set({ selectedId: previous });
        },
      );
      set({ newLayerPage: null });
    },

    importImageLayer: (media, name) => {
      const p = get().project;
      const layer = createLayer({
        kind: media.kind ?? "image",
        name,
        fillId: null,
        media,
      });
      if (media.duration !== undefined) layer.duration = media.duration;
      if (media.kind === "video" && isFourKClass(media.width, media.height)) {
        set({ warning: { width: media.width, height: media.height } });
      }
      layer.start = useTimeStore.getState().time;
      layer.parentId = useHierarchy.getState().level;
      // Assumption: the first imported media sets the project to a Custom ratio at the
      // media's own size (screenshots 05, 12). Later media leave the project unchanged.
      const firstMedia =
        media.width > 0 && !p.layers.some((l) => (l.media?.width ?? 0) > 0);
      const size = fitToLimits(media.width, media.height);
      const before: Partial<Project> = {
        ratio: p.ratio,
        width: p.width,
        height: p.height,
      };
      const after: Partial<Project> = firstMedia
        ? { ratio: "custom", width: size.width, height: size.height }
        : before;
      const previous = get().selectedId;

      runCommand(
        "Import Image",
        () => {
          set((s) => ({
            project: {
              ...s.project,
              ...after,
              layers: [...s.project.layers, layer],
            },
            selectedId: layer.id,
          }));
        },
        () => {
          set((s) => ({
            project: {
              ...s.project,
              ...before,
              layers: s.project.layers.filter((l) => l.id !== layer.id),
            },
            selectedId: previous,
          }));
        },
      );
      set({ newLayerPage: null });
      if (firstMedia && isFourKClass(size.width, size.height)) {
        set({ warning: size });
      }
    },

    deleteSelectedLayer: () => {
      const { project, selectedId } = get();
      const layer = project.layers.find((l) => l.id === selectedId);
      if (!layer) return null;
      const before = project.layers;
      // "Select All Layers" makes Delete apply to the whole level.
      const ids = useTimelineUi.getState().selectAll
        ? childrenOf(before, layer.parentId ?? null).map((l) => l.id)
        : [layer.id];
      const gone = withDescendants(before, ids);
      const after = before
        .filter((l) => !gone.has(l.id))
        .map((l) =>
          l.linkTo !== null && gone.has(l.linkTo) ? { ...l, linkTo: null } : l,
        );
      runCommand(
        "Delete Layer",
        () => {
          updateLayers(() => after);
          set({ selectedId: null });
        },
        () => {
          updateLayers(() => before);
          set({ selectedId: layer.id });
        },
      );
      return layer;
    },

    duplicateSelectedLayer: () => {
      const { project, selectedId } = get();
      if (selectedId === null) return;
      const index = project.layers.findIndex((l) => l.id === selectedId);
      if (index < 0) return;
      const original = project.layers[index];
      if (useTimelineUi.getState().selectAll) {
        const level = original.parentId ?? null;
        const tops = childrenOf(project.layers, level).map((l) => l.id);
        const inside = withDescendants(project.layers, tops);
        const ids = new Map([...inside].map((id) => [id, createLayerId()]));
        const copies = project.layers
          .filter((l) => inside.has(l.id))
          .map((l) => ({
            ...l,
            id: ids.get(l.id) ?? l.id,
            parentId: ids.get(l.parentId ?? "") ?? l.parentId,
          }));
        const after = [...project.layers, ...copies];
        runCommand(
          "Duplicate Layers",
          () => updateLayers(() => after),
          () => updateLayers(() => project.layers),
        );
        return;
      }
      // Assumption: the copy keeps the same name and sits right after the original.
      const copy: Layer = { ...original, id: createLayerId() };
      const inside = withDescendants(project.layers, [original.id]);
      const ids = new Map(
        [...inside].map((id) => [
          id,
          id === original.id ? copy.id : createLayerId(),
        ]),
      );
      const children = project.layers
        .filter((l) => l.id !== original.id && inside.has(l.id))
        .map((l) => ({
          ...l,
          id: ids.get(l.id) ?? l.id,
          parentId: ids.get(l.parentId ?? "") ?? null,
        }));
      runCommand(
        "Duplicate Layer",
        () => {
          updateLayers((layers) => {
            const next = [...layers];
            const at = next.findIndex((l) => l.id === original.id);
            next.splice(at < 0 ? next.length : at + 1, 0, ...children, copy);
            return next;
          });
          set({ selectedId: copy.id });
        },
        () => {
          updateLayers((layers) =>
            layers.filter((l) => ![...ids.values()].includes(l.id)),
          );
          set({ selectedId: original.id });
        },
      );
    },

    toggleLayerVisible: (id) => {
      const layer = get().project.layers.find((l) => l.id === id);
      if (!layer) return;
      const before = layer.visible;
      const setVisible = (visible: boolean): void =>
        updateLayers((layers) =>
          layers.map((l) => (l.id === id ? { ...l, visible } : l)),
        );
      runCommand(
        "Layer Visibility",
        () => setVisible(!before),
        () => setVisible(before),
      );
    },

    selectLayer: (id) => {
      useInspectorUi.getState().resetTransient();
      set({ selectedId: id, picker: null });
    },

    toggleSettings: () =>
      set((s) => ({ settingsExpanded: !s.settingsExpanded })),
    openPicker: (id) => set({ picker: id }),
    closePicker: () => set({ picker: null }),
    openSizeDialog: (field) => set({ sizeField: field }),
    closeSizeDialog: () => set({ sizeField: null }),
    setInspectorFrac: (value) =>
      set({ inspectorFrac: clamp(value, INSPECTOR_MIN, INSPECTOR_MAX) }),
    setBarFrac: (value) => set({ barFrac: clamp(value, BAR_MIN, BAR_MAX) }),

    openNewLayer: () => set({ newLayerPage: "root", layerMenu: null }),
    openNewLayerPage: (page) => set({ newLayerPage: page }),
    newLayerBack: () =>
      set((s) => ({
        newLayerPage:
          s.newLayerPage === null || s.newLayerPage === "root" ? null : "root",
      })),
    setFillTab: (tab) => set({ fillTab: tab }),
    openLayerMenu: (anchor) => set({ layerMenu: anchor }),
    closeLayerMenu: () => set({ layerMenu: null }),
    closeWarning: () => set({ warning: null }),
  };
});

/** Runs and records one undoable command from outside the store (layer edits). */
export function recordCommand(
  label: string,
  apply: () => void,
  revert: () => void,
): void {
  history.execute({ label, apply, revert });
  useEditorStore.setState({
    canUndo: history.canUndo,
    canRedo: history.canRedo,
  });
}

// Project duration always follows the layers.
useEditorStore.subscribe(({ project }) => {
  const duration = computeDuration(project.layers);
  if (duration !== project.duration)
    useEditorStore.setState({ project: { ...project, duration } });
});

// Choosing a single layer ends "Select All".
useEditorStore.subscribe((s, previous) => {
  if (s.selectedId !== previous.selectedId)
    useTimelineUi.setState({ selectAll: false });
});
