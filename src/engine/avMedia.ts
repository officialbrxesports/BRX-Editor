import { audioContext } from './audioContext';
import type { MediaInfo } from './media';

async function decode(blob: Blob): Promise<AudioBuffer | undefined> {
  try {
    return await audioContext().decodeAudioData(await blob.arrayBuffer());
  } catch {
    return undefined; // no sound track
  }
}

function once(target: HTMLMediaElement, name: string): Promise<void> {
  return new Promise((resolve, reject) => {
    target.addEventListener(name, () => resolve(), { once: true });
    target.addEventListener('error', () => reject(new Error('Unsupported media')), { once: true });
  });
}

/** Loads a video (first frame = thumbnail) or an audio file. */
export async function loadAv(
  blob: Blob,
  fileName: string,
  id: string,
  kind: 'video' | 'audio',
): Promise<MediaInfo> {
  const src = URL.createObjectURL(blob);
  const audio = await decode(blob);
  const canvas = document.createElement('canvas');
  let duration = audio?.duration ?? 0;
  let width = 0;
  let height = 0;

  if (kind === 'video') {
    const video = document.createElement('video');
    video.muted = true;
    video.preload = 'auto';
    const loaded = once(video, 'loadeddata');
    video.src = src;
    await loaded;
    width = video.videoWidth;
    height = video.videoHeight;
    if (Number.isFinite(video.duration)) duration = video.duration;
    if (width <= 0 || height <= 0) throw new Error('Video has no size');
    canvas.width = 160;
    canvas.height = Math.max(1, Math.round((160 * height) / width));
    canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height);
  } else {
    if (!audio) throw new Error('No audio');
    canvas.width = canvas.height = 2;
  }
  if (duration <= 0) throw new Error('Unknown duration');

  const image = new Image();
  image.src = canvas.toDataURL();
  await image.decode();
  return { id, url: image.src, image, blob, width, height, fileName, kind, src, duration, audio };
}
