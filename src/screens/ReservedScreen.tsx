import './reserved.css';
import { t } from '../i18n';
import { useNavStore } from '../store/navStore';

interface ReservedScreenProps {
  name: string;
}

export function ReservedScreen({ name }: ReservedScreenProps) {
  const pop = useNavStore((s) => s.pop);

  return (
    <div className="reserved">
      <h1 className="reserved__title">{name}</h1>
      <p className="reserved__line">{t('notBuilt')}</p>
      <button type="button" className="reserved__back" onClick={pop}>
        {t('back')}
      </button>
    </div>
  );
}
