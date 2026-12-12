import { t } from '../../i18n';
import { useHomeStore } from '../../store/homeStore';

export function HomeTabs() {
  const tab = useHomeStore((s) => s.tab);
  const setTab = useHomeStore((s) => s.setTab);

  return (
    <div className="tabs" role="tablist">
      <button
        type="button"
        role="tab"
        aria-selected={tab === 'projects'}
        className={tab === 'projects' ? 'tabs__tab tabs__tab--active' : 'tabs__tab'}
        onClick={() => setTab('projects')}
      >
        {t('tabProjects')}
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={tab === 'mini'}
        className={tab === 'mini' ? 'tabs__tab tabs__tab--active' : 'tabs__tab'}
        onClick={() => setTab('mini')}
      >
        {t('tabMini')}
      </button>
    </div>
  );
}
