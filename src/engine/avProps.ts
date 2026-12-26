import type { Layer } from './layers';

export interface AvProps {
  /** Seconds into the source where the clip begins. */
  trimIn: number;
  /** Volumes are percentages, 0 - 200. */
  volume: number;
  leftVolume: number;
  rightVolume: number;
  leftEnabled: boolean;
  rightEnabled: boolean;
}

const DEFAULTS: AvProps = {
  trimIn: 0,
  volume: 100,
  leftVolume: 100,
  rightVolume: 100,
  leftEnabled: true,
  rightEnabled: true,
};

export const avOf = (layer: Layer): AvProps => ({ ...DEFAULTS, ...layer.av });
