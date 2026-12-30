import { create } from "zustand";

/** `target`: a group id, 'parent', or null. */
export const useDrop = create<{ dragging: boolean; target: string | null }>(
  () => ({
    dragging: false,
    target: null,
  }),
);
