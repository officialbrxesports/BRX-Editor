export interface Beat {
  /** Seconds in source time. */
  time: number;
  /** 0 - 1. */
  strength: number;
}

export const WINDOW = 2048;
export const HOP = 512;

function fft(re: Float32Array, im: Float32Array): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i += 1) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const step = (-2 * Math.PI) / len;
    for (let k = 0; k < len / 2; k += 1) {
      const c = Math.cos(step * k);
      const s = Math.sin(step * k);
      for (let a = k; a < n; a += len) {
        const b = a + len / 2;
        const tr = re[b] * c - im[b] * s;
        const ti = re[b] * s + im[b] * c;
        re[b] = re[a] - tr;
        im[b] = im[a] - ti;
        re[a] += tr;
        im[a] += ti;
      }
    }
  }
}

/** Spectral-flux onset strength per hop, normalised to 0 - 1. */
export function onsetEnvelope(
  samples: Float32Array,
  sampleRate: number,
  onProgress: (fraction: number) => void,
): Float32Array {
  const frames = Math.max(0, Math.floor((samples.length - WINDOW) / HOP) + 1);
  const envelope = new Float32Array(frames);
  const hann = new Float32Array(WINDOW).map((_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / WINDOW));
  const re = new Float32Array(WINDOW);
  const im = new Float32Array(WINDOW);
  const previous = new Float32Array(WINDOW / 2);
  let max = 0;

  for (let f = 0; f < frames; f += 1) {
    for (let i = 0; i < WINDOW; i += 1) re[i] = samples[f * HOP + i] * hann[i];
    im.fill(0);
    fft(re, im);
    let flux = 0;
    for (let k = 1; k < WINDOW / 2; k += 1) {
      const hz = (k * sampleRate) / WINDOW;
      const magnitude = Math.log1p(10 * Math.hypot(re[k], im[k]));
      const weight = hz >= 40 && hz <= 4000 ? 1 : 0.2;
      if (f > 0) flux += Math.max(0, magnitude - previous[k]) * weight;
      previous[k] = magnitude;
    }
    envelope[f] = flux;
    max = Math.max(max, flux);
    if (f % 200 === 0) onProgress(f / frames);
  }
  return max > 0 ? envelope.map((v) => v / max) : envelope;
}

/** Peaks above a moving median; a higher threshold gives fewer beats. */
export function pickBeats(envelope: Float32Array, sampleRate: number, threshold: number): Beat[] {
  const hop = HOP / sampleRate;
  const half = Math.round(0.5 / hop);
  const offset = 0.02 + threshold * 0.5;
  const beats: Beat[] = [];
  for (let i = 1; i < envelope.length - 1; i += 1) {
    const v = envelope[i];
    if (v < envelope[i - 1] || v < envelope[i + 1]) continue;
    const near = envelope.slice(Math.max(0, i - half), i + half + 1).sort();
    if (v <= near[near.length >> 1] + offset) continue;
    // The window's centre is where the onset is heard.
    const beat = { time: i * hop + WINDOW / 2 / sampleRate, strength: v };
    const last = beats[beats.length - 1];
    if (!last || beat.time - last.time >= 0.12) beats.push(beat);
    else if (beat.strength > last.strength) beats[beats.length - 1] = beat;
  }
  return beats;
}
