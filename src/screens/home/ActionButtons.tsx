import { t } from '../../i18n';
import { useEditorStore } from '../../store/editorStore';
import { useHomeStore } from '../../store/homeStore';
import { useNavStore } from '../../store/navStore';
import { ImportIcon, PlusIcon } from '../../components/icons';

export function ActionButtons() {
  const openSheet = useHomeStore((s) => s.openSheet);
  const push = useNavStore((s) => s.push);

  const createNew = () => {
    useEditorStore.getState().newProject();
    push('editor');
  };

  return (
    <div className="actions">
      <div className="actions__cell">
        <button type="button" className="big-btn big-btn--new" onClick={createNew}>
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
