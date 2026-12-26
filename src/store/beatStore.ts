import { create } from 'zustand';
import { beatTimes, generateEffect } from '../engine/beatEffects';
import type { BeatEffect } from '../engine/beatEffects';
import { pickBeats } from '../engine/beats';
import type { Beat } from '../engine/beats';
import { avOf } from '../engine/avProps';
import type { Layer } from '../engine/layers';
import { t } from '../i18n';
import { recordCommand, useEditorStore } from './editorStore';
import { commitAnimation } from './keyframeEdit';
import { showToast } from './toastStore';

interface Settings {
  threshold: number;
  effect: BeatEffect;
  /** Layer id; 'self' = the layer with the beats. */
  target: string;
  duration: number;
  amount: number;
  /** Analysis progress 0 - 1, or null. */
  progress: number | null;
}

export const useBeats = create<Settings>(() => ({
  threshold: 0.5,
  effect: 'scale',
  target: 'self',
  duration: 0.2,
  amount: 0.3,
  progress: null,
}));

/** Onset envelopes, recomputed only when the audio or the channel flags change. */
const envelopes = new Map<string, Float32Array>();

const layerOf = (id: string) => useEditorStore.getState().project.layers.find((l) => l.id === id);

const keyOf = (layer: Layer): string =>
  `${layer.media?.id}:${avOf(layer).leftEnabled}:${avOf(layer).rightEnabled}`;

export function setBeats(id: string, beats: Beat[] | undefined): void {
  useEditorStore.setState((s) => ({
    project: { ...s.project, layers: s.project.layers.map((l) => (l.id === id ? { ...l, beats } : l)) },
  }));
}

export function commitBeats(id: string, before: Beat[] | undefined, after: Beat[] | undefined): void {
  recordCommand('Beats', () => setBeats(id, after), () => setBeats(id, before));
}

function mono(layer: Layer, buffer: AudioBuffer): Float32Array {
  const av = avOf(layer);
  const channels = [av.leftEnabled ? 0 : -1, av.rightEnabled ? Math.min(1, buffer.numberOfChannels - 1) : -1]
    .filter((c) => c >= 0)
    .map((c) => buffer.getChannelData(c));
  const out = new Float32Array(buffer.length);
  for (const data of channels) {
    for (let i = 0; i < out.length; i += 1) out[i] += data[i] / channels.length;
  }
  return out;
}

async function envelopeOf(layer: Layer, buffer: AudioBuffer): Promise<Float32Array> {
  const known = envelopes.get(keyOf(layer));
  if (known) return known;
  const worker = new Worker(new URL('../engine/beatWorker.ts', import.meta.url), { type: 'module' });
  const slow = window.setTimeout(() => useBeats.setState((s) => ({ progress: s.progress ?? 0 })), 300);
  try {
    const envelope = await new Promise<Float32Array>((resolve, reject) => {
      worker.onmessage = (e: MessageEvent<{ progress?: number; envelope?: Float32Array }>) => {
        if (e.data.envelope) resolve(e.data.envelope);
        else if (useBeats.getState().progress !== null) useBeats.setState({ progress: e.data.progress ?? 0 });
      };
      worker.onerror = () => reject(new Error('Beat analysis failed'));
      const samples = mono(layer, buffer);
      worker.postMessage({ samples, sampleRate: buffer.sampleRate }, [samples.buffer]);
    });
    envelopes.set(keyOf(layer), envelope);
    return envelope;
  } finally {
    window.clearTimeout(slow);
    useBeats.setState({ progress: null });
    worker.terminate();
  }
}

/** Beats of the layer for the current threshold, or null when it has no sound. */
export async function findBeats(id: string): Promise<Beat[] | null> {
  const layer = layerOf(id);
  const buffer = layer?.media?.audio;
  if (!layer || !buffer) {
    showToast(t('beatNoAudio'));
    return null;
  }
  const envelope = await envelopeOf(layer, buffer);
  return pickBeats(envelope, buffer.sampleRate, useBeats.getState().threshold);
}

export function generate(sourceId: string): void {
  const { effect, target, duration, amount } = useBeats.getState();
  const source = layerOf(sourceId);
  const goal = layerOf(target === 'self' ? sourceId : target) ?? source;
  if (!source || !goal) return;
  const { fps } = useEditorStore.getState().project;
  const { animation, count } = generateEffect(goal, beatTimes(source), effect, duration, amount, fps);
  if (count > 0) commitAnimation(goal.id, goal.animation, animation);
  showToast(`${t('beatGenerated')}: ${count}`);
}
