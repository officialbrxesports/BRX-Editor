import '../settings/settings.css';
import './pro.css';
import { t } from '../../i18n';
import { BoltIcon } from '../../components/navIcons';
import { useNavStore } from '../../store/navStore';
import { SettingsHeader } from '../settings/SettingsHeader';

// Assumption: BRX Editor has no paywall, so the page always shows the Lifetime member state.
export function ProScreen() {
  const pop = useNavStore((s) => s.pop);

  return (
    <div className="settings">
      <SettingsHeader title={t('proTitle')} onBack={pop} />

      <div className="pro__body">
        <div className="pro__card">
          {/* TODO(next recording): real BRX logo; this is a placeholder. */}
          <div className="pro__logo">
            <BoltIcon />
          </div>
          <div className="pro__text">
            <div className="pro__title">{t('proThanks')}</div>
            <div className="pro__sub">{t('proLifetime')}</div>
          </div>
        </div>
      </div>

      <div className="pro__footer">
        <button
          type="button"
          className="pro__link pro__link--start"
          onClick={() => {
            // TODO(next recording): Terms of Use page is not shown in the references.
          }}
        >
          {t('termsOfUse')}
        </button>
        <button
          type="button"
          className="pro__link"
          onClick={() => {
            // TODO(next recording): Privacy Policy page is not shown in the references.
          }}
        >
          {t('privacyPolicy')}
        </button>
        <button
          type="button"
          className="pro__link pro__link--end"
          onClick={() => {
            // TODO(next recording): store purchase restore (no payment system yet).
          }}
        >
          {t('restorePurchases')}
        </button>
      </div>
    </div>
  );
}
