import { create } from "zustand";
import type { LayerField } from "../engine/layerFields";
import type { Transform } from "../engine/layers";

export interface ValueDialogTarget {
  layerId: string;
  field: LayerField;
}

/** Where the property (gear) menu hangs: the pressed gear button, in viewport pixels. */
export interface PropertyMenuState {
  rowKey: string;
  centerX: number;
  top: number;
  bottom: number;
}

interface InspectorUiState {
  moreExpanded: boolean;
  blurExpanded: boolean;
  transformMenuOpen: boolean;
  /** Key of the property row that is being dragged (highlighted), or null. */
  dragRow: string | null;
  valueDialog: ValueDialogTarget | null;
  propertyMenu: PropertyMenuState | null;
  /** Transform copied with "Copy" in the Transform menu. */
  clipboard: Transform | null;

  toggleMore: () => void;
  toggleBlur: () => void;
  toggleTransformMenu: () => void;
  closeTransformMenu: () => void;
  setDragRow: (key: string | null) => void;
  curveRow: { layerId: string; rowKey: string; expr?: boolean } | null;
  setCurveRow: (
    row: { layerId: string; rowKey: string; expr?: boolean } | null,
  ) => void;
  keySel: { layerId: string; rowKey: string; time: number } | null;
  setKeySel: (
    sel: { layerId: string; rowKey: string; time: number } | null,
  ) => void;
  textEditId: string | null;
  setTextEdit: (id: string | null) => void;
  textPage: { layerId: string; page: string } | null;
  setTextPage: (textPage: { layerId: string; page: string } | null) => void;
  openValueDialog: (layerId: string, field: LayerField) => void;
  closeValueDialog: () => void;
  openPropertyMenu: (menu: PropertyMenuState) => void;
  closePropertyMenu: () => void;
  setClipboard: (transform: Transform) => void;
  /** Closes menus and dialogs (used when the selection changes or a project is created). */
  resetTransient: () => void;
}

export const useInspectorUi = create<InspectorUiState>()((set) => ({
  moreExpanded: false,
  blurExpanded: false,
  transformMenuOpen: false,
  dragRow: null,
  valueDialog: null,
  propertyMenu: null,
  clipboard: null,
  curveRow: null,
  textEditId: null,
  textPage: null,
  setTextPage: (textPage) => set({ textPage }),
  setTextEdit: (textEditId) => set({ textEditId }),
  keySel: null,
  setKeySel: (keySel) => set({ keySel }),
  setCurveRow: (curveRow) => set({ curveRow }),

  toggleMore: () => set((s) => ({ moreExpanded: !s.moreExpanded })),
  toggleBlur: () => set((s) => ({ blurExpanded: !s.blurExpanded })),
  toggleTransformMenu: () =>
    set((s) => ({ transformMenuOpen: !s.transformMenuOpen })),
  closeTransformMenu: () => set({ transformMenuOpen: false }),
  setDragRow: (key) => set({ dragRow: key }),
  openValueDialog: (layerId, field) => set({ valueDialog: { layerId, field } }),
  closeValueDialog: () => set({ valueDialog: null }),
  openPropertyMenu: (menu) => set({ propertyMenu: menu }),
  closePropertyMenu: () => set({ propertyMenu: null }),
  setClipboard: (transform) => set({ clipboard: transform }),
  resetTransient: () =>
    set({
      transformMenuOpen: false,
      dragRow: null,
      curveRow: null,
      textEditId: null,
      textPage: null,
      keySel: null,
      valueDialog: null,
      propertyMenu: null,
    }),
}));

/** Folded state per section kind, kept while the editor is open. */
export const useFolds = create<{ folds: Record<string, boolean> }>(() => ({
  folds: {},
}));

export function useFold(
  kind: string,
  initiallyOpen = true,
): [boolean, () => void] {
  const open = useFolds((s) => s.folds[kind] ?? initiallyOpen);
  return [
    open,
    () => useFolds.setState((s) => ({ folds: { ...s.folds, [kind]: !open } })),
  ];
}
