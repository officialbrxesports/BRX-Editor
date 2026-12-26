import { audioContext } from './audioContext';
import { startMix } from './audioEngine';
import { prepareFrames, setVideoPlaying } from './videoFrames';
import { loadFonts } from './textLayout';
import { renderProject } from './render';
import type { Project } from './project';

export interface ExportResult {
  blob: Blob;
  extension: 'mp4' | 'webm';
}

export interface ExportOptions {
  onProgress: (fraction: number) => void;
  signal: AbortSignal;
}

export class ExportUnsupportedError extends Error {}

const MIME_CANDIDATES = [
  'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
  'video/webm;codecs=vp9,opus',
  'video/webm;codecs=vp8,opus',
  'video/mp4;codecs=avc1.42E01E',
  'video/webm;codecs=vp9',
  'video/webm;codecs=vp8',
  'video/webm',
];

const MAX_SIDE = 4096;

function pickMimeType(): string | null {
  if (typeof MediaRecorder === 'undefined') return null;
  return MIME_CANDIDATES.find((m) => MediaRecorder.isTypeSupported(m)) ?? null;
}

function evenSize(value: number): number {
  return Math.max(2, Math.round(value / 2) * 2);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

/**
 * Renders the project and records it with MediaRecorder.
 * TODO(next recording): this records in real time (a 10 s project takes 10 s),
 * and the export settings dialog (resolution, quality, format) was not recorded.
 */
export async function exportVideo(project: Project, options: ExportOptions): Promise<ExportResult> {
  await loadFonts();
  const mime = pickMimeType();
  if (mime === null) throw new ExportUnsupportedError('No video recorder available');

  const limit = Math.min(1, MAX_SIDE / Math.max(project.width, project.height));
  const canvas = document.createElement('canvas');
  canvas.width = evenSize(project.width * limit);
  canvas.height = evenSize(project.height * limit);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No 2D canvas');

  const scale = canvas.width / project.width;
  const draw = (time: number): void => {
    renderProject(ctx, project.layers, {
      fps: project.fps,
      width: project.width,
      height: project.height,
      scale,
      selectedId: null,
      mode: 'full',
      time,
    });
  };

  const stream = canvas.captureStream(project.fps);
  await prepareFrames(project.layers, 0);
  draw(0);
  const out = project.layers.some((l) => l.media?.audio) ? audioContext().createMediaStreamDestination() : null;
  out?.stream.getAudioTracks().forEach((track) => stream.addTrack(track));
  setVideoPlaying(true);
  const bits = Math.min(40_000_000, Math.max(2_000_000, canvas.width * canvas.height * project.fps * 0.1));
  const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: bits });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };
  const stopped = new Promise<void>((resolve) => {
    recorder.onstop = () => resolve();
  });

  recorder.start();
  const mix = out ? startMix(project.layers, 0, out) : null;

  try {
    await new Promise<void>((resolve, reject) => {
      const startedAt = performance.now();
      const tick = (now: number): void => {
        if (options.signal.aborted) {
          reject(new DOMException('Aborted', 'AbortError'));
          return;
        }
        const time = (now - startedAt) / 1000;
        if (time >= project.duration) {
          draw(project.duration);
          resolve();
          return;
        }
        mix?.update(time);
        draw(time);
        options.onProgress(time / project.duration);
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    await sleep(1000 / project.fps + 80);
  } finally {
    mix?.stop();
    setVideoPlaying(false);
    if (recorder.state !== 'inactive') recorder.stop();
    await stopped;
    stream.getTracks().forEach((track) => track.stop());
  }

  options.onProgress(1);
  const extension = mime.startsWith('video/mp4') ? 'mp4' : 'webm';
  return { blob: new Blob(chunks, { type: mime.split(';')[0] }), extension };
}
