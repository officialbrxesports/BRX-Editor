import { t } from '../../i18n';
import { ChevronLeftIcon } from '../../components/navIcons';

interface SettingsHeaderProps {
  title: string;
  onBack: () => void;
  compact?: boolean;
}

export function SettingsHeader({ title, onBack, compact = false }: SettingsHeaderProps) {
  return (
    <header className={compact ? 'sheader sheader--compact' : 'sheader'}>
      <button type="button" className="sheader__back" aria-label={t('back')} onClick={onBack}>
        <ChevronLeftIcon className="sheader__chev" />
      </button>
      <h1 className="sheader__title">{title}</h1>
    </header>
  );
}
