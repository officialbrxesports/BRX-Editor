import '@fontsource/roboto/400.css';
import type { Layer } from './layers';
import { FONTS, textOf } from './textProps';

let measureCtx: CanvasRenderingContext2D | null = null;

export async function loadFonts(): Promise<void> {
  await document.fonts.load('32px Roboto');
}
void loadFonts();

export function textLayout(layer: Layer, canvasW: number) {
  const props = textOf(layer);
  const fontPx = Math.max(1, props.fontSize * canvasW * 0.28);
  const font = `${fontPx}px "${FONTS[props.fontId]}", sans-serif`;
  const gap = (props.spacing * fontPx) / 20;
  measureCtx ??= document.createElement('canvas').getContext('2d');
  const measure = (s: string): number => {
    if (!measureCtx) return 0;
    measureCtx.font = font;
    return measureCtx.measureText(s).width + gap * Math.max(0, Array.from(s).length - 1);
  };
  const lines = props.text.split('\n').map((text) => ({ text, width: measure(text) }));
  const lineHeight = fontPx * 1.2;
  const width = Math.max(1, ...lines.map((l) => l.width));
  return { props, font, gap, lines, lineHeight, width, height: lineHeight * lines.length, measure };
}
