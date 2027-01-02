import { create } from 'zustand';
import type { Layer } from '../engine/layers';

export interface ClipDragInfo {
  mode: 'move' | 'left' | 'right';
  before: Layer;
  after: Layer;
}

interface TimelineState {
  /** Horizontal zoom. */
  pps: number;
  /** Zoom to return to when Fit is tapped again. */
  beforeFit: number | null;
  /** Multi-select; empty = off. */
  selectedIds: string[];
  drag: ClipDragInfo | null;
  help: boolean;
}

export const useTimeline = create<TimelineState>(() => ({
  pps: 80,
  beforeFit: null,
  selectedIds: [],
  drag: null,
  help: false,
}));
