import '@fontsource/roboto/400.css';
import type { Layer } from './layers';
import { loadCustomFonts } from './customFonts';
import { fontFamily, textOf } from './textProps';

let measureCtx: CanvasRenderingContext2D | null = null;

const custom = loadCustomFonts().catch(() => undefined);

export async function loadFonts(): Promise<void> {
  await custom;
  await document.fonts.load('32px Roboto');
  await document.fonts.ready;
}
void loadFonts();

export interface TextLine {
  text: string;
  width: number;
  /** Wrapped line that is not the end of its paragraph (can be justified). */
  soft: boolean;
}

export function textLayout(layer: Layer, canvasW: number) {
  const props = textOf(layer);
  const fontPx = Math.max(1, props.fontSize * canvasW * 0.28);
  const slant = props.fontStyle === 'bold' ? 'bold ' : props.fontStyle === 'italic' ? 'italic ' : '';
  const font = `${slant}${fontPx}px ${fontFamily(props.fontId)}, sans-serif`;
  const gap = (props.spacing * fontPx) / 20;
  measureCtx ??= document.createElement('canvas').getContext('2d');
  const measure = (s: string): number => {
    if (!measureCtx) return 0;
    measureCtx.font = font;
    return measureCtx.measureText(s).width + gap * Math.max(0, Array.from(s).length - 1);
  };
  // Margin unit: 1.0 = 10% of the canvas width.
  const unit = canvasW / 10;
  const width = Math.max(1, canvasW - (props.marginLeft + props.marginRight) * unit);

  const lines: TextLine[] = [];
  const push = (text: string, soft: boolean) => lines.push({ text, width: measure(text), soft });
  for (const paragraph of props.text.split('\n')) {
    let line = '';
    for (const word of paragraph.split(' ')) {
      const joined = line === '' ? word : `${line} ${word}`;
      if (measure(joined) <= width) {
        line = joined;
        continue;
      }
      if (line !== '') push(line, true);
      line = '';
      // A word wider than the box is broken between letters.
      for (const c of Array.from(word)) {
        if (line !== '' && measure(line + c) > width) {
          push(line, false);
          line = c;
        } else line += c;
      }
    }
    push(line, false);
  }
  const lineHeight = fontPx * 1.2;
  const textHeight = lineHeight * lines.length;
  return { props, fontPx, font, gap, lines, lineHeight, width, textHeight, unit, measure };
}

/** The text box in project pixels (the margins inset it from the canvas). */
export function textBox(layer: Layer, canvasW: number, canvasH: number) {
  const { props, width, textHeight, unit } = textLayout(layer, canvasW);
  const top = (canvasH - textHeight) / 2 + props.marginTop * unit;
  const bottom = (canvasH + textHeight) / 2 - props.marginBottom * unit;
  const anchor = { x: 0, y: (canvasH - textHeight) / 2, width: canvasW, height: textHeight };
  return { x: props.marginLeft * unit, y: top, width, height: Math.max(1, bottom - top), anchor };
}
