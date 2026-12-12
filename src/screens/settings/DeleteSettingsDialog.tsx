import { t } from '../../i18n';
import { useBackHandler } from '../../platform/useBackHandler';

interface DeleteSettingsDialogProps {
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteSettingsDialog({ onCancel, onConfirm }: DeleteSettingsDialogProps) {
  // Back / Esc closes the dialog instead of leaving the screen.
  useBackHandler(() => {
    onCancel();
    return true;
  });

  return (
    <div className="dialog-backdrop" onClick={onCancel}>
      <div
        className="dialog"
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="dialog__title">{t('deleteSettings')}</h2>
        <p className="dialog__msg">{t('deleteSettingsMsg')}</p>
        <div className="dialog__buttons">
          <button type="button" className="dialog__btn dialog__btn--cancel" onClick={onCancel}>
            {t('cancel')}
          </button>
          <button type="button" className="dialog__btn dialog__btn--confirm" onClick={onConfirm}>
            {t('confirm')}
          </button>
        </div>
      </div>
    </div>
  );
}
