import { fillCanvas } from './fills';
import type { Layer } from './layers';

export interface LayerSource {
  source: CanvasImageSource;
  sourceWidth: number;
  sourceHeight: number;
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
  return null;
}
