import { onsetEnvelope } from './beats';

self.onmessage = (e: MessageEvent<{ samples: Float32Array; sampleRate: number }>) => {
  const { samples, sampleRate } = e.data;
  const envelope = onsetEnvelope(samples, sampleRate, (progress) => self.postMessage({ progress }));
  self.postMessage({ envelope });
};
