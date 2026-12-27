import { createId } from './ids';
import type { Layer } from './layers';

// TODO(next recording): the option lists below were not shown in the recording.
export const RATIO_IDS = ['16:9', '9:16', '1:1', '4:3', '3:4', '21:9', 'custom'] as const;
export type RatioId = (typeof RATIO_IDS)[number];

export const FPS_VALUES = [24, 25, 30, 50, 60] as const;
export const PREVIEW_RESOLUTIONS = [25, 50, 75, 100] as const;

export const RENDER_MODES = ['currentLayer', 'full'] as const;
export type PreviewRenderMode = (typeof RENDER_MODES)[number];

export const MIN_SIZE = 16;
export const MAX_SIZE = 8192;

export interface Resolution {
  width: number;
  height: number;
}

export interface Project {
  /** Storage id. */
  id: string;
  name: string;
  ratio: RatioId;
  width: number;
  height: number;
  fps: number;
  previewResolution: number;
  previewRenderMode: PreviewRenderMode;
  /** Seconds. */
  duration: number;
  /** Project seconds. */
  bookmarks?: number[];
  copyright?: Copyright;
  /** Label shown in the Home list. */
  tag?: string;
  layers: Layer[];
}

// Assumption: 1080 on the short side for every ratio.
export function resolutionForRatio(ratio: Exclude<RatioId, 'custom'>): Resolution {
  switch (ratio) {
    case '16:9':
      return { width: 1920, height: 1080 };
    case '9:16':
      return { width: 1080, height: 1920 };
    case '1:1':
      return { width: 1080, height: 1080 };
    case '4:3':
      return { width: 1440, height: 1080 };
    case '3:4':
      return { width: 1080, height: 1440 };
    case '21:9':
      return { width: 2520, height: 1080 };
  }
}

export function createProject(): Project {
  const { width, height } = resolutionForRatio('16:9');
  return {
    id: createId(),
    name: 'Untitled',
    ratio: '16:9',
    width,
    height,
    fps: 30,
    previewResolution: 50,
    previewRenderMode: 'currentLayer',
    duration: 10,
    layers: [],
  };
}

export interface Copyright {
  author: string;
  info: string;
}
