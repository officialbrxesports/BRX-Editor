import { STYLE_DEFAULTS } from './textStyle';
import type { StyleProps } from './textStyle';
import { fontFamilyOf, useCustomFonts } from './customFonts';
import type { Layer } from './layers';

export const FONTS = {
  roboto: 'Roboto',
  arial: 'Arial',
  times: 'Times New Roman',
  courier: 'Courier New',
  georgia: 'Georgia',
  impact: 'Impact',
} as const;

// TODO(next recording): the Chinese list was not fully shown.
export const CJK_FONTS = {
  cnSans: { label: 'Sans', family: '"Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC"' },
  cnSerif: { label: 'Serif', family: '"SimSun", "Songti SC", "Noto Serif CJK SC"' },
} as const;

export function fontFamily(id: string): string {
  if (id in FONTS) return `"${FONTS[id as keyof typeof FONTS]}"`;
  if (id in CJK_FONTS) return CJK_FONTS[id as keyof typeof CJK_FONTS].family;
  return `"${fontFamilyOf(id)}"`;
}

export function fontLabel(id: string): string {
  if (id in FONTS) return `English/${FONTS[id as keyof typeof FONTS]}`;
  if (id in CJK_FONTS) return `Chinese/${CJK_FONTS[id as keyof typeof CJK_FONTS].label}`;
  return useCustomFonts.getState().fonts.find((f) => f.id === id)?.name ?? 'English/Roboto';
}

export const ANIMATIONS = ['none', 'fadeIn', 'jump'] as const;

export interface TextProps extends StyleProps {
  text: string;
  fontId: string;
  fontSize: number;
  spacing: number;
  alignment: 'left' | 'center' | 'right' | 'justified';
  fillType: 'color' | 'gradient' | 'texture';
  /** Source layer of the texture fill; null = Self. */
  textureId: string | null;
  gradientAxis: 'horizontal' | 'vertical';
  gradStart: string;
  gradEnd: string;
  dilate: number;
  marginLeft: number;
  marginTop: number;
  marginRight: number;
  marginBottom: number;
  color: string;
  animationPreset: (typeof ANIMATIONS)[number];
  renderQuality: 'low' | 'normal' | 'high';
}

export const TEXT_DEFAULTS: TextProps = {
  ...STYLE_DEFAULTS,
  text: 'Double tap to edit',
  fontId: 'roboto',
  fontSize: 0.5,
  spacing: 0,
  alignment: 'center',
  color: '#ffffff',
  animationPreset: 'none',
  fillType: 'color',
  textureId: null,
  gradientAxis: 'horizontal',
  gradStart: '#000000',
  gradEnd: '#ffffff',
  dilate: 0,
  marginLeft: 0,
  marginTop: 0,
  marginRight: 0,
  marginBottom: 0,
  renderQuality: 'normal',
};

/** Text properties with defaults, so older text layers need no migration. */
export function textOf(layer: Layer): TextProps {
  return { ...TEXT_DEFAULTS, ...layer.textProps };
}

export function layerLabel(layer: Layer): string {
  return layer.kind === 'text' && !layer.renamed ? textOf(layer).text.replace(/\n/g, ' ') : layer.name;
}
