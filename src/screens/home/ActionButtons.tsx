import { t } from '../../i18n';
import { useHomeStore } from '../../store/homeStore';
import { ImportIcon, PlusIcon } from '../../components/icons';

export function ActionButtons() {
  const openSheet = useHomeStore((s) => s.openSheet);

  return (
    <div className="actions">
      <div className="actions__cell">
        <button
          type="button"
          className="big-btn big-btn--new"
          onClick={() => {
            // TODO(next recording): New project flow (not shown in the references).
          }}
        >
          <PlusIcon className="big-btn__icon" />
          <span>{t('newProject')}</span>
        </button>
      </div>
      <div className="actions__cell">
        <button
          type="button"
          className="big-btn big-btn--import"
          onClick={() => openSheet({ kind: 'import' })}
        >
          <ImportIcon className="big-btn__icon" />
          <span>{t('importLabel')}</span>
        </button>
      </div>
    </div>
  );
}
