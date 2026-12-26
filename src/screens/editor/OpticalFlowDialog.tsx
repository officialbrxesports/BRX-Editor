import '../settings/settings.css';
import { t } from '../../i18n';
import { useBackHandler } from '../../platform/useBackHandler';

const CHOICES: [string, string[]][] = [
  ['Usage', ['Frame Mix', 'Motion Blur']],
  ['Preview', ['Off', 'On']],
  ['HD(slow)', ['Off', 'On']],
  ['Remove Duplicate', ['Off', 'On']],
];

/** Placeholder only: optical flow is not implemented. */
export function OpticalFlowDialog({ onClose }: { onClose: () => void }) {
  useBackHandler(() => {
    onClose();
    return true;
  });
  return (
    <div className="dialog-backdrop" onClick={onClose}>
      <div className="dialog flow" role="dialog" onClick={(e) => e.stopPropagation()}>
        <h2 className="dialog__title">Optical Flow 10.0</h2>
        {CHOICES.map(([name, options]) => (
          <div key={name} className="flow__row">
            <span>{name}</span>
            {options.map((option, i) => (
              <label key={option}>
                <input type="radio" name={name} defaultChecked={i === 0} /> {option}
              </label>
            ))}
          </div>
        ))}
        {['Motion Sensitivity', 'Smooth'].map((name) => (
          <label key={name} className="flow__row">
            <span>{name}</span>
            <input type="range" />
          </label>
        ))}
        <div className="dialog__buttons">
          <button type="button" className="dialog__btn dialog__btn--cancel" onClick={onClose}>
            {t('flowDisable')}
          </button>
          <button type="button" className="dialog__btn dialog__btn--confirm" onClick={onClose}>
            {t('flowEnable')}
          </button>
        </div>
      </div>
    </div>
  );
}
