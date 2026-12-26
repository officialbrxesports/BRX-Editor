import { loadAv } from './avMedia';
import { createId } from './ids';
import { MAX_SIZE, MIN_SIZE } from './project';
import type { Resolution } from './project';

export interface MediaInfo {
  id: string;
  /** Object URL of the file (lives for this session). */
  url: string;
  /** The decoded image, used by the preview renderer. */
  image: HTMLImageElement;
  /** The original file bytes, kept so the project can be saved. */
  blob: Blob;
  width: number;
  height: number;
  fileName: string;
  /** Video and audio only (`url` is then the thumbnail). Missing = image. */
  kind?: 'video' | 'audio';
  src?: string;
  duration?: number;
  audio?: AudioBuffer;
}

/** 3840 x 2160. A project at or above this many pixels is "4K class". */
export const FOUR_K_PIXELS = 3840 * 2160;

export function isFourKClass(width: number, height: number): boolean {
  return width * height >= FOUR_K_PIXELS;
}

/** Scales a media size down (never up) so both sides stay inside the allowed project range. */
export function fitToLimits(width: number, height: number): Resolution {
  const scale = Math.min(1, MAX_SIZE / Math.max(width, height));
  return {
    width: Math.max(MIN_SIZE, Math.round(width * scale)),
    height: Math.max(MIN_SIZE, Math.round(height * scale)),
  };
}

async function loadImage(
  blob: Blob,
  fileName: string,
  id: string,
): Promise<MediaInfo> {
  const url = URL.createObjectURL(blob);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    if (image.naturalWidth <= 0 || image.naturalHeight <= 0) {
      throw new Error('Image has no size');
    }
    return {
      id,
      url,
      image,
      blob,
      width: image.naturalWidth,
      height: image.naturalHeight,
      fileName,
    };
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}

export function loadMediaFromBlob(
  blob: Blob,
  fileName: string,
  id: string,
  onProgress: (percent: number) => void = () => undefined,
): Promise<MediaInfo> {
  if (/\.(mp4|webm|mov|mkv|m4v)$/i.test(fileName)) return loadAv(blob, fileName, id, 'video', onProgress);
  if (/\.(mp3|wav|m4a|aac|ogg|flac)$/i.test(fileName)) return loadAv(blob, fileName, id, 'audio', onProgress);
  return loadImage(blob, fileName, id);
}

export function loadImageMedia(file: File): Promise<MediaInfo> {
  return loadMediaFromBlob(file, file.name, createId());
}
