import type { TKey } from '../../i18n';
import type { FillId } from '../../engine/layers';
import type { FillTab } from '../../store/editorStore';

export interface FillEntry {
  id: FillId;
  labelKey: TKey;
}

/** The "Pattern" tab of New Layer > Fill (screenshot 08). */
export const PATTERN_FILLS: readonly FillEntry[] = [
  { id: 'solid', labelKey: 'fillSolid' },
  { id: 'gradient', labelKey: 'fillGradient' },
  { id: 'fourColor', labelKey: 'fillFourColor' },
  { id: 'radialRays', labelKey: 'fillRadialRays' },
  { id: 'glowingRays', labelKey: 'fillGlowingRays' },
  { id: 'grid', labelKey: 'fillGrid' },
  { id: 'checker', labelKey: 'fillChecker' },
  { id: 'cardWipe', labelKey: 'fillCardWipe' },
  { id: 'stripes', labelKey: 'fillStripes' },
  { id: 'dots', labelKey: 'fillDots' },
  { id: 'speedLine', labelKey: 'fillSpeedLine' },
  { id: 'heartSpread', labelKey: 'fillHeartSpread' },
];

export interface FillTabEntry {
  id: FillTab;
  labelKey: TKey;
}

export const FILL_TABS: readonly FillTabEntry[] = [
  { id: 'pattern', labelKey: 'tabPattern' },
  { id: 'procedural', labelKey: 'tabProcedural' },
  { id: 'audioVisualization', labelKey: 'tabAudioVis' },
  { id: 'lensFlare', labelKey: 'tabLensFlare' },
];
