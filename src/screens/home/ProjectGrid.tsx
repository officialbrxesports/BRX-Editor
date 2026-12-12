import { useMemo } from 'react';
import { useHomeStore } from '../../store/homeStore';
import { useLibraryStore } from '../../store/libraryStore';
import { sortItems } from './itemUtils';
import { ProjectCard } from './ProjectCard';
import { ProjectRow } from './ProjectRow';

export function ProjectGrid() {
  const tab = useHomeStore((s) => s.tab);
  const view = useHomeStore((s) => s.view);
  const sortKey = useHomeStore((s) => s.sortKey);
  const items = useLibraryStore((s) => (tab === 'mini' ? s.templates : s.projects));

  const sorted = useMemo(() => sortItems(items, sortKey), [items, sortKey]);

  if (view === 'list') {
    return (
      <div className="list">
        {sorted.map((item) => (
          <ProjectRow key={item.id} item={item} />
        ))}
      </div>
    );
  }

  return (
    <div className="grid">
      {sorted.map((item) => (
        <ProjectCard key={item.id} item={item} />
      ))}
    </div>
  );
}
