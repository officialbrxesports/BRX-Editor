import type { LayerMenuAnchor } from '../../store/editorStore';

/** Anchor for the layer menu: horizontal centre and bottom edge of the pressed button. */
export function anchorFromElement(element: HTMLElement): LayerMenuAnchor {
  const rect = element.getBoundingClientRect();
  return { centerX: rect.left + rect.width / 2, bottom: rect.bottom };
}
