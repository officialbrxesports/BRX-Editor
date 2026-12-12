import { t } from '../../i18n';
import { useNavStore } from '../../store/navStore';
import { ClipboardIcon, DiamondIcon, GearIcon } from '../../components/icons';

export function TopBar() {
  const push = useNavStore((s) => s.push);

  return (
    <header className="topbar">
      <h1 className="topbar__title">{t('appName')}</h1>
      <div className="topbar__actions">
        <button type="button" className="pro-badge" onClick={() => push('pro')}>
          <DiamondIcon className="pro-badge__icon" />
          <span>{t('pro')}</span>
        </button>
        {/* Assumption: the clipboard icon opens the Support page. */}
        <button
          type="button"
          className="icon-btn"
          aria-label="Support"
          onClick={() => push('support')}
        >
          <ClipboardIcon className="icon-btn__svg" />
        </button>
        <button
          type="button"
          className="icon-btn"
          aria-label="Settings"
          onClick={() => push('settings')}
        >
          <GearIcon className="icon-btn__svg" />
        </button>
      </div>
    </header>
  );
}
