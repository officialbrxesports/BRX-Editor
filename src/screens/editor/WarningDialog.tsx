import { t } from '../../i18n';
import { useEditorStore } from '../../store/editorStore';
import { YellowWarnIcon } from './layerIcons';

/** "4K Video is not recommended(WxH)" dialog (screenshot 12). */
export function WarningDialog() {
  const warning = useEditorStore((s) => s.warning);
  const closeWarning = useEditorStore((s) => s.closeWarning);

  if (warning === null) return null;

  return (
    <div className="wbackdrop">
      <div className="wdialog" role="alertdialog" aria-modal="true">
        <h2 className="wdialog__title">
          <YellowWarnIcon className="wdialog__icon" />
          <span>
            {t('warn4kTitle')}({warning.width}x{warning.height})
          </span>
        </h2>
        <p className="wdialog__body">{t('warn4kBody')}</p>
        <button type="button" className="wdialog__ok" autoFocus onClick={closeWarning}>
          {t('ok')}
        </button>
      </div>
    </div>
  );
}
