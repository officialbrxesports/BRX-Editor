import { EFFECTS } from '../../engine/beatEffects';
import type { PickerThumb } from './pickers';
import { t } from '../../i18n';
import { useEditorStore } from '../../store/editorStore';
import { ANIMATIONS, CJK_FONTS, FONTS, layerLabel } from '../../engine/textProps';

export type PageKey =
  | 'fontId'
  | 'beatEffect'
  | 'beatTarget'
  | 'fontStyle'
  | 'bvType'
  | 'fontFamily'
  | 'fontEnglish'
  | 'fontChinese'
  | 'textureId'
  | 'animationPreset'
  | 'renderQuality'
  | 'alignment'
  | 'fillType'
  | 'gradientAxis';

interface Page {
  title: string;
  note?: string;
  options: { id: string; label: string; thumb?: PickerThumb }[];
}

export function textPage(key: PageKey, layerId = ''): Page {
  const list = (...pairs: [string, string][]) => pairs.map(([id, label]) => ({ id, label }));
  switch (key) {
    case 'fontId':
    case 'fontFamily':
      return {
        title: t('propFont'),
        options: list(['fontEnglish', `${t('fontEnglish')} >`], ['fontChinese', `${t('fontChinese')} >`], ['fontCustom', `${t('fontCustom')} >`]),
      };
    case 'fontEnglish':
      return { title: t('fontEnglish'), options: Object.entries(FONTS).map(([id, label]) => ({ id, label })) };
    case 'fontChinese':
      return { title: t('fontChinese'), options: Object.entries(CJK_FONTS).map(([id, f]) => ({ id, label: f.label })) };
    case 'textureId': {
      const layers = useEditorStore.getState().project.layers;
      const right = layers.slice(layers.findIndex((l) => l.id === layerId) + 1).filter((l) => l.kind !== 'audio');
      return {
        title: t('optTexture'),
        note: t('textureWarn'),
        options: [
          { id: 'self', label: t('linkSelf') },
          ...right.map((l) => ({ id: l.id, label: layerLabel(l), thumb: { url: l.media?.url ?? null, fillId: l.fillId } })),
        ],
      };
    }
    case 'animationPreset': {
      const names = { none: t('optNone'), fadeIn: t('optFadeIn'), jump: t('optJump') };
      return { title: t('propAnim'), options: ANIMATIONS.map((id) => ({ id, label: names[id] })) };
    }
    case 'fontStyle':
      return {
        title: t('fxFontStyle'),
        options: list(['normal', t('optNormal')], ['bold', t('fxBold')], ['italic', t('fxItalic')], ['underline', t('fxUnderline')], ['strike', t('fxStrike')]),
      };
    case 'bvType':
      return { title: t('propType'), options: list(['outer', t('fxOuterBevel')], ['inner', t('fxInnerBevel')]) };
    case 'beatEffect': {
      const names = ['fxScale', 'fxJumpName', 'fxRandom', 'beatFlash', 'fxGlow', 'beatGhost', 'beatRgb', 'beatGlitch', 'fxVelocity'] as const;
      return { title: t('beatEffect'), options: EFFECTS.map((id, i) => ({ id, label: t(names[i]) })) };
    }
    case 'beatTarget':
      return {
        title: t('beatApply'),
        options: [
          { id: 'self', label: t('linkSelf') },
          ...useEditorStore
            .getState()
            .project.layers.filter((l) => l.id !== layerId && l.kind !== 'audio')
            .map((l) => ({ id: l.id, label: layerLabel(l), thumb: { url: l.media?.url ?? null, fillId: l.fillId } })),
        ],
      };
    case 'renderQuality':
      return {
        title: t('propRenderQuality'),
        options: list(['low', t('optLow')], ['normal', t('optNormal')], ['high', t('optHigh')]),
      };
    case 'alignment':
      return {
        title: t('propTextAlignment'),
        options: list(['left', t('optLeft')], ['center', t('alignCenter')], ['right', t('optRight')], ['justified', t('optJustified')]),
      };
    case 'fillType':
      return {
        title: t('propType'),
        options: list(['color', t('propColor')], ['gradient', t('optGradient')], ['texture', t('optTexture')]),
      };
    case 'gradientAxis':
      return {
        title: t('propAxis'),
        options: list(['horizontal', t('layoutHorizontal')], ['vertical', t('optVertical')]),
      };
  }
}
