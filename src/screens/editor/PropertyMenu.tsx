import type { ReactNode } from 'react';
import { t } from '../../i18n';
import { useBackHandler } from '../../platform/useBackHandler';
import { useInspectorUi } from '../../store/inspectorUiStore';
import { resetRow } from '../../store/layerActions';
import { CodeFileIcon, CurveIcon, MusicIcon, ResetIcon, WiggleIcon } from './propIcons';

interface MenuRowProps {
  icon: ReactNode;
  label: string;
  onClick: () => void;
}

function MenuRow({ icon, label, onClick }: MenuRowProps) {
  return (
    <button type="button" className="lmenu__item" onClick={onClick}>
      <span className="lmenu__icon">{icon}</span>
      <span>{label}</span>
    </button>
  );
}

interface PropertyMenuProps {
  layerId: string;
  rowKey: string;
}

/** Popup of a property's gear button (screenshot 26), over a dimmed screen. */
export function PropertyMenu({ layerId, rowKey }: PropertyMenuProps) {
  const menu = useInspectorUi((s) => s.propertyMenu);
  const close = useInspectorUi((s) => s.closePropertyMenu);

  useBackHandler(() => {
    close();
    return true;
  });

  if (menu === null) return null;

  // Opens below the gear, or above it when the gear is in the lower half of the window.
  const below = menu.bottom <= window.innerHeight / 2;
  const position = below
    ? { top: `calc(${menu.bottom}px + 1.18em)` }
    : { bottom: `calc(100vh - ${menu.top}px + 1.18em)` };

  // TODO(next recording): the Audio Reactor, Wiggle, Curve and Expression editors were not
  // recorded; their entries only close the menu for now.
  const later = () => close();

  return (
    <div className="lmenu__backdrop" onClick={close}>
      <div
        className="pmenu"
        style={{ left: `min(${menu.centerX + 3}px, calc(100vw - 12.25em))`, ...position }}
        onClick={(e) => e.stopPropagation()}
      >
        <MenuRow
          icon={<ResetIcon />}
          label={t('menuReset')}
          onClick={() => {
            resetRow(layerId, rowKey);
            close();
          }}
        />
        <MenuRow icon={<MusicIcon />} label={t('audioReactor')} onClick={later} />
        <MenuRow icon={<WiggleIcon />} label={t('wiggleEditor')} onClick={later} />
        <MenuRow icon={<CurveIcon />} label={t('curveEditor')}
          onClick={() => {
            close();
            useInspectorUi.getState().setCurveRow({ layerId, rowKey });
          }}
         />
        <MenuRow icon={<CodeFileIcon />} label={t('expressionEditor')}
          onClick={() => {
            close();
            useInspectorUi.getState().setCurveRow({ layerId, rowKey, expr: true });
          }}
         />
      </div>
    </div>
  );
}
