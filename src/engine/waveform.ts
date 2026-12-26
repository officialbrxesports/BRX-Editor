const BUCKETS = 2000;
const cache = new WeakMap<AudioBuffer, Float32Array>();

function peaks(buffer: AudioBuffer): Float32Array {
  let out = cache.get(buffer);
  if (out) return out;
  out = new Float32Array(BUCKETS);
  const data = buffer.getChannelData(0);
  const size = data.length / BUCKETS;
  for (let i = 0; i < BUCKETS; i += 1) {
    for (let j = Math.floor(i * size); j < (i + 1) * size; j += 1) {
      out[i] = Math.max(out[i], Math.abs(data[j]));
    }
  }
  cache.set(buffer, out);
  return out;
}

/** SVG path (viewBox 0 0 200 100) of the source seconds `from` ... `to`. */
export function wavePath(buffer: AudioBuffer, from: number, to: number): string {
  const all = peaks(buffer);
  let path = '';
  for (let x = 0; x < 200; x += 1) {
    const at = from + ((to - from) * x) / 200;
    const value = all[Math.floor((at / buffer.duration) * BUCKETS)] ?? 0;
    path += `M${x + 0.5} ${50 - value * 48}V${50 + value * 48 + 0.5}`;
  }
  return path;
}
