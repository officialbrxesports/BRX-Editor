import './home.css';
import { useBackHandler } from '../../platform/useBackHandler';
import { useHomeStore } from '../../store/homeStore';
import { TopBar } from './TopBar';
import { ActionButtons } from './ActionButtons';
import { HomeTabs } from './HomeTabs';
import { SortBar } from './SortBar';
import { ProjectGrid } from './ProjectGrid';
import { ImportSheet } from './ImportSheet';
import { ProjectMenuSheet } from './ProjectMenuSheet';

export function HomeScreen() {
  const tab = useHomeStore((s) => s.tab);
  const sheet = useHomeStore((s) => s.sheet);

  // Back / Esc: close an open sheet first, then leave Manage mode.
  useBackHandler(() => {
    const state = useHomeStore.getState();
    if (state.sheet !== null) {
      state.closeSheet();
      return true;
    }
    if (state.manage) {
      state.cancelManage();
      return true;
    }
    return false;
  });

  return (
    <div className={tab === 'mini' ? 'home home--mini' : 'home'}>
      <div className="home__head">
        <TopBar />
        <ActionButtons />
        <HomeTabs />
      </div>
      <SortBar />
      <ProjectGrid />
      {sheet?.kind === 'import' ? <ImportSheet /> : null}
      {sheet?.kind === 'more' ? <ProjectMenuSheet id={sheet.id} /> : null}
    </div>
  );
}
