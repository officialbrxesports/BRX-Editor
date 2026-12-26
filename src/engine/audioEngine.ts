import { evaluateLayer } from './animation';
import { audioContext } from './audioContext';
import { avOf } from './avProps';
import type { Layer } from './layers';

export interface Mix {
  /** Applies the keyframed volumes of `time`. */
  update: (time: number) => void;
  stop: () => void;
}

/** Schedules every clip that has sound, starting from project time `from`. */
export function startMix(layers: readonly Layer[], from: number, out: AudioNode): Mix {
  const ctx = audioContext();
  void ctx.resume();
  const tracks: { layer: Layer; source: AudioBufferSourceNode; gains: GainNode[] }[] = [];

  for (const layer of layers) {
    const buffer = layer.media?.audio;
    const begin = Math.max(from, layer.start);
    const end = layer.start + layer.duration;
    let hidden = !layer.visible;
    for (let p = layer.parentId, n = 0; p && n < 9; n += 1) {
      const group = layers.find((l) => l.id === p);
      hidden ||= group?.visible === false;
      p = group?.parentId;
    }
    if (!buffer || hidden || begin >= end) continue;

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = 1 / layer.stretch;
    // Mono files are upmixed so that both channels have sound.
    const stereo = ctx.createGain();
    stereo.channelCount = 2;
    stereo.channelCountMode = 'explicit';
    const split = ctx.createChannelSplitter(2);
    const merge = ctx.createChannelMerger(2);
    const [left, right, master] = [ctx.createGain(), ctx.createGain(), ctx.createGain()];
    source.connect(stereo).connect(split);
    split.connect(left, 0);
    split.connect(right, 1);
    left.connect(merge, 0, 0);
    right.connect(merge, 0, 1);
    merge.connect(master).connect(out);

    const offset = avOf(layer).trimIn + (begin - layer.start) / layer.stretch;
    source.start(ctx.currentTime + (begin - from), offset, (end - begin) / layer.stretch);
    tracks.push({ layer, source, gains: [left, right, master] });
  }

  const update = (time: number): void => {
    for (const { layer, gains } of tracks) {
      const av = avOf(evaluateLayer(layer, time));
      const values = [
        av.leftEnabled ? av.leftVolume : 0,
        av.rightEnabled ? av.rightVolume : 0,
        av.volume,
      ];
      gains.forEach((g, i) => g.gain.setTargetAtTime(values[i] / 100, ctx.currentTime, 0.02));
    }
  };
  update(from);

  return {
    update,
    stop: () =>
      tracks.forEach(({ source, gains }) => {
        source.stop();
        gains[2].disconnect();
      }),
  };
}
