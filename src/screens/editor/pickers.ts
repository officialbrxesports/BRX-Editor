import { t } from '../../i18n';
import type { TKey } from '../../i18n';
import { BLUR_DIRECTIONS, BORDER_MODES } from '../../engine/layers';
import type { FillId } from '../../engine/layers';
import {
  FPS_VALUES,
  PREVIEW_RESOLUTIONS,
  RATIO_IDS,
  RENDER_MODES,
} from '../../engine/project';
import { useEditorStore } from '../../store/editorStore';
import type { PickerId } from '../../store/editorStore';
import { setBorder, setLinkTo, setMotionBlurDirection } from '../../store/layerActions';

export interface PickerThumb {
  url: string | null;
  fillId: FillId | null;
}

export interface PickerOption {
  id: string;
  label: string;
  /** Small picture at the left of the row (Link To list). */
  thumb?: PickerThumb;
}

export interface PickerConfig {
  titleKey: TKey;
  options: PickerOption[];
  apply: (optionId: string) => void;
}

const NONE_ID = '__none__';

function borderLabel(mode: (typeof BORDER_MODES)[number]): string {
  if (mode === 'extend') return t('borderExtend');
  if (mode === 'mirror') return t('borderMirror');
  return t('borderClamp');
}

// TODO(next recording): the project-setting option lists were not shown (assumed).
export function getPickerConfig(id: PickerId): PickerConfig {
  const store = useEditorStore.getState();

  switch (id) {
    case 'ratio':
      return {
        titleKey: 'ratio',
        options: RATIO_IDS.map((r) => ({
          id: r,
          label: r === 'custom' ? t('ratioCustom') : r,
        })),
        apply: (optionId) => {
          const ratio = RATIO_IDS.find((r) => r === optionId);
          if (ratio) store.setRatio(ratio);
        },
      };
    case 'fps':
      return {
        titleKey: 'fps',
        options: FPS_VALUES.map((v) => ({ id: String(v), label: v.toFixed(1) })),
        apply: (optionId) => store.setFps(Number(optionId)),
      };
    case 'previewResolution':
      return {
        titleKey: 'previewResolution',
        options: PREVIEW_RESOLUTIONS.map((v) => ({ id: String(v), label: `${v}%` })),
        apply: (optionId) => store.setPreviewResolution(Number(optionId)),
      };
    case 'previewRenderMode':
      return {
        titleKey: 'previewRenderMode',
        options: RENDER_MODES.map((m) => ({
          id: m,
          label: m === 'full' ? t('renderFull') : t('renderCurrentLayer'),
        })),
        apply: (optionId) => {
          const mode = RENDER_MODES.find((m) => m === optionId);
          if (mode) store.setPreviewRenderMode(mode);
        },
      };
    case 'linkTo':
      return {
        titleKey: 'linkTo',
        options: [
          { id: NONE_ID, label: t('linkNone') },
          // Layers that already follow the selected one would make a cycle.
          ...store.project.layers.filter((layer) => !follows(layer.id, store.selectedId)).map((layer) => ({
            id: layer.id,
            label: layer.name,
            thumb: { url: layer.media?.url ?? null, fillId: layer.fillId },
          })),
        ],
        apply: (optionId) => setLinkTo(optionId === NONE_ID ? null : optionId),
      };
    case 'border':
      return {
        titleKey: 'border',
        options: BORDER_MODES.map((m) => ({ id: m, label: borderLabel(m) })),
        apply: (optionId) => {
          const mode = BORDER_MODES.find((m) => m === optionId);
          if (mode) setBorder(mode);
        },
      };
    case 'direction':
      return {
        titleKey: 'direction',
        options: BLUR_DIRECTIONS.map((d) => ({
          id: d,
          label: d === 'forward' ? t('dirForward') : t('dirBackward'),
        })),
        apply: (optionId) => {
          const direction = BLUR_DIRECTIONS.find((d) => d === optionId);
          if (direction) setMotionBlurDirection(direction);
        },
      };
  }
}

/** Whether `id` is `target` or is linked to it, directly or indirectly. */
function follows(id: string, target: string | null): boolean {
  const { layers } = useEditorStore.getState().project;
  const seen = new Set<string>();
  for (let next: string | null = id; next !== null && !seen.has(next); ) {
    if (next === target) return true;
    seen.add(next);
    next = layers.find((l) => l.id === next)?.linkTo ?? null;
  }
  return false;
}
