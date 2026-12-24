import type { Layer } from './layers';

export const FONTS = {
  roboto: 'Roboto',
  arial: 'Arial',
  times: 'Times New Roman',
  courier: 'Courier New',
  georgia: 'Georgia',
  impact: 'Impact',
} as const;

export const ANIMATIONS = ['none', 'Fade In', 'Fade Out', 'Slide Up', 'Slide Down', 'Zoom In', 'Typewriter'] as const;

export interface TextProps {
  text: string;
  fontId: keyof typeof FONTS;
  fontSize: number;
  spacing: number;
  alignment: 'left' | 'center' | 'right';
  color: string;
  animationPreset: (typeof ANIMATIONS)[number];
  renderQuality: 'low' | 'normal' | 'high';
}

const DEFAULTS: TextProps = {
  text: 'Double tap to edit',
  fontId: 'roboto',
  fontSize: 0.5,
  spacing: 0,
  alignment: 'center',
  color: '#ffffff',
  animationPreset: 'none',
  renderQuality: 'normal',
};

/** Text properties with defaults, so older text layers need no migration. */
export function textOf(layer: Layer): TextProps {
  return { ...DEFAULTS, ...layer.textProps };
}

export function layerLabel(layer: Layer): string {
  return layer.kind === 'text' ? textOf(layer).text.replace(/\n/g, ' ') : layer.name;
}
