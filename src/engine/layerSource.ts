import { videoCanvas } from './videoFrames';
import { fillCanvas } from './fills';
import type { Layer } from './layers';

export interface LayerSource {
  source: CanvasImageSource;
  sourceWidth: number;
  sourceHeight: number;
  /** Changes when the picture changes (texture cache). */
  stamp?: string;
}

/** The picture a layer draws (decoded image or generated fill), or null if it has none. */
export function layerSource(layer: Layer): LayerSource | null {
  if (layer.kind === 'image' && layer.media !== null) {
    const image = layer.media.image;
    return { source: image, sourceWidth: image.naturalWidth, sourceHeight: image.naturalHeight };
  }
  if (layer.kind === 'fill' && layer.fillId !== null) {
    const canvas = fillCanvas(layer.fillId);
    return { source: canvas, sourceWidth: canvas.width, sourceHeight: canvas.height };
  }
  if (layer.kind === 'video' && layer.media !== null) {
    const canvas = videoCanvas(layer);
    if (canvas) return { source: canvas, sourceWidth: canvas.width, sourceHeight: canvas.height };
  }
  return null;
}
