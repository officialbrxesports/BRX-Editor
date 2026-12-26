import { create } from 'zustand';
import type { Layer } from './layers';

/** `version` grows when a seek finishes, so the preview knows to repaint. */
export const useFrames = create<{ version: number }>(() => ({ version: 0 }));

interface Player {
  video: HTMLVideoElement;
  canvas: HTMLCanvasElement;
  src: string;
}

const players = new Map<string, Player>();
let playing = false;

export function setVideoPlaying(value: boolean): void {
  playing = value;
  if (!value) players.forEach((p) => p.video.pause());
}

function playerOf(layer: Layer): Player | null {
  const media = layer.media;
  if (media?.kind !== 'video' || !media.src) return null;
  let player = players.get(layer.id);
  if (!player || player.src !== media.src) {
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.src = media.src;
    const bump = () => useFrames.setState((s) => ({ version: s.version + 1 }));
    video.addEventListener('seeked', bump);
    video.addEventListener('loadeddata', bump);
    const canvas = document.createElement('canvas');
    canvas.width = media.width;
    canvas.height = media.height;
    // Thumbnail until the first frame arrives.
    canvas.getContext('2d')?.drawImage(media.image, 0, 0, media.width, media.height);
    player = { video, canvas, src: media.src };
    players.set(layer.id, player);
  }
  return player;
}

const sourceTime = (layer: Layer, time: number): number =>
  (layer.av?.trimIn ?? 0) + (time - layer.start) / layer.stretch;

/** The canvas holding the layer's latest decoded frame. */
export function videoCanvas(layer: Layer): HTMLCanvasElement | null {
  return playerOf(layer)?.canvas ?? null;
}

/** Brings the layer's video to `time` (without waiting) and copies the frame it has. */
export function syncFrame(layer: Layer, time: number): void {
  const player = playerOf(layer);
  if (!player) return;
  const { video, canvas } = player;
  const target = Math.max(0, sourceTime(layer, time));
  if (playing) {
    video.playbackRate = Math.min(16, Math.max(0.0625, 1 / layer.stretch));
    if (video.paused) void video.play().catch(() => undefined);
    if (Math.abs(video.currentTime - target) > 0.08 && !video.seeking) video.currentTime = target;
  } else if (!video.seeking && Math.abs(video.currentTime - target) > 0.01) {
    video.currentTime = target;
    return;
  }
  if (video.readyState >= 2 && !video.seeking) {
    canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height);
  }
}

/** Seeks every video active at `time` and waits, so that the first exported frame is right. */
export async function prepareFrames(layers: readonly Layer[], time: number): Promise<void> {
  await Promise.all(
    layers.map(
      (layer) =>
        new Promise<void>((resolve) => {
          const player = playerOf(layer);
          if (!player) return resolve();
          const done = () => resolve();
          player.video.addEventListener('seeked', done, { once: true });
          window.setTimeout(done, 1500);
          player.video.currentTime = Math.max(0.001, sourceTime(layer, time));
        }),
    ),
  );
}
