import { t } from '../../i18n';
import { useHomeStore } from '../../store/homeStore';
import { useLibraryStore } from '../../store/libraryStore';
import {
  ArrowDownIcon,
  GridIcon,
  ListIcon,
  PencilIcon,
  TrashIcon,
} from '../../components/icons';

export function SortBar() {
  const tab = useHomeStore((s) => s.tab);
  const view = useHomeStore((s) => s.view);
  const sortKey = useHomeStore((s) => s.sortKey);
  const manage = useHomeStore((s) => s.manage);
  const selected = useHomeStore((s) => s.selected);
  const toggleView = useHomeStore((s) => s.toggleView);
  const toggleSort = useHomeStore((s) => s.toggleSort);
  const startManage = useHomeStore((s) => s.startManage);
  const cancelManage = useHomeStore((s) => s.cancelManage);
  const removeMany = useLibraryStore((s) => s.removeMany);

  const hasSelection = selected.length > 0;

  if (manage) {
    return (
      <div className="sortbar">
        <span />
        <div className="sortbar__tools">
          <button
            type="button"
            className="sortbar__btn sortbar__tool"
            disabled={!hasSelection}
            onClick={() => {
              // TODO(next recording): "Tag" action is not shown in the references.
            }}
          >
            <PencilIcon className="sortbar__icon" />
            <span>{t('tag')}</span>
          </button>
          <button
            type="button"
            className="sortbar__btn sortbar__tool"
            disabled={!hasSelection}
            onClick={() => {
              // TODO(next recording): the confirm dialog is not shown in the references.
              removeMany(tab, selected);
              cancelManage();
            }}
          >
            <TrashIcon className="sortbar__icon" />
            <span>{t('delete')}</span>
          </button>
        </div>
        <button type="button" className="sortbar__btn sortbar__manage" onClick={cancelManage}>
          {t('cancel')}
        </button>
      </div>
    );
  }

  return (
    <div className="sortbar">
      <button
        type="button"
        className="sortbar__btn sortbar__view"
        aria-label="View"
        onClick={toggleView}
      >
        {view === 'grid' ? (
          <GridIcon className="sortbar__icon" />
        ) : (
          <ListIcon className="sortbar__icon" />
        )}
      </button>
      <button type="button" className="sortbar__btn sortbar__sort" onClick={toggleSort}>
        <span>{sortKey === 'time' ? t('sortTime') : t('sortSize')}</span>
        <ArrowDownIcon className="sortbar__arrow" />
      </button>
      <button type="button" className="sortbar__btn sortbar__manage" onClick={startManage}>
        {t('manage')}
      </button>
    </div>
  );
}
