import './home.css';
import { useEffect } from 'react';
import { useBackHandler } from '../../platform/useBackHandler';
import { useHomeStore } from '../../store/homeStore';
import { useLibraryStore } from '../../store/libraryStore';
import { TopBar } from './TopBar';
import { ActionButtons } from './ActionButtons';
import { HomeTabs } from './HomeTabs';
import { SortBar } from './SortBar';
import { ProjectGrid } from './ProjectGrid';
import { ImportSheet } from './ImportSheet';
import { ProjectMenuSheet } from './ProjectMenuSheet';
import { HomeDialogs } from './HomeDialogs';
import { RenameDialog } from './RenameDialog';

export function HomeScreen() {
  const tab = useHomeStore((s) => s.tab);
  const sheet = useHomeStore((s) => s.sheet);
  const refresh = useLibraryStore((s) => s.refresh);

  // Show the saved projects every time Home is opened.
  useEffect(() => {
    void refresh();
  }, [refresh]);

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
      <RenameDialog />
      <HomeDialogs />
    </div>
  );
}
