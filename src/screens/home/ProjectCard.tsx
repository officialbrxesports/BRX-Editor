import type { ProjectItem } from '../../store/projectsData';
import { useHomeStore } from '../../store/homeStore';
import { openProject } from '../../store/projectActions';
import { SelectMark } from './SelectMark';
import { useLongPress } from './useLongPress';

interface ProjectCardProps {
  item: ProjectItem;
}

export function ProjectCard({ item }: ProjectCardProps) {
  const tab = useHomeStore((s) => s.tab);
  const manage = useHomeStore((s) => s.manage);
  const isSelected = useHomeStore((s) => s.selected.includes(item.id));
  const toggleSelected = useHomeStore((s) => s.toggleSelected);
  const openSheet = useHomeStore((s) => s.openSheet);

  // Assumption: long-press (or right-click) on a project opens the "..." menu in grid view.
  const press = useLongPress(
    () => openSheet({ kind: 'more', id: item.id }),
    tab === 'projects' && !manage,
  );

  const onClick = () => {
    if (press.consumed()) return;
    if (manage) {
      toggleSelected(item.id);
      return;
    }
    // TODO(next recording): MINI Mode templates cannot be opened yet.
    if (tab === 'projects') void openProject(item.id);
  };

  return (
    <button type="button" className="card" onClick={onClick} {...press.handlers}>
      <div className="card__thumb" style={{ background: item.thumb }}>
        {manage ? <SelectMark on={isSelected} /> : null}
        {item.author ? <span className="pmark">Ⓒ</span> : null}
      </div>
      <div className="card__label">
        <span>{item.name}</span>
        {item.tag ? <span className="ptag">{item.tag}</span> : null}
      </div>
    </button>
  );
}
