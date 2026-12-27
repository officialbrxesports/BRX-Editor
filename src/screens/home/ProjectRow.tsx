import type { KeyboardEvent } from 'react';
import type { ProjectItem } from '../../store/projectsData';
import { useHomeStore } from '../../store/homeStore';
import { openProject } from '../../store/projectActions';
import { ChickIcon, DotsIcon } from '../../components/icons';
import { formatDate, formatSize } from './itemUtils';
import { SelectMark } from './SelectMark';
import { useLongPress } from './useLongPress';

interface ProjectRowProps {
  item: ProjectItem;
}

export function ProjectRow({ item }: ProjectRowProps) {
  const tab = useHomeStore((s) => s.tab);
  const manage = useHomeStore((s) => s.manage);
  const isSelected = useHomeStore((s) => s.selected.includes(item.id));
  const toggleSelected = useHomeStore((s) => s.toggleSelected);
  const openSheet = useHomeStore((s) => s.openSheet);

  const isMini = tab === 'mini';
  const openMenu = () => openSheet({ kind: 'more', id: item.id });
  const press = useLongPress(openMenu, !isMini && !manage);

  const activate = () => {
    if (press.consumed()) return;
    if (manage) {
      toggleSelected(item.id);
      return;
    }
    // TODO(next recording): MINI Mode templates cannot be opened yet.
    if (!isMini) void openProject(item.id);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter') activate();
  };

  return (
    <div
      className="row"
      role="button"
      tabIndex={0}
      onClick={activate}
      onKeyDown={onKeyDown}
      {...press.handlers}
    >
      <div className="row__thumb" style={{ background: item.thumb }} />
      <div className="row__info">
        <div className="row__name">
          <span>{item.name}</span>
          {isMini ? <ChickIcon className="row__badge" /> : null}
        </div>
        <div className="row__meta">{formatDate(item.modified)}</div>
        <div className="row__meta">{formatSize(item.sizeMb)}</div>
        {item.tag ? <span className="ptag">{item.tag}</span> : null}
      </div>
      {item.author ? <span className="pauthor">Ⓒ {item.author}</span> : null}
      {manage ? (
        <SelectMark on={isSelected} inline />
      ) : isMini ? null : (
        <button
          type="button"
          className="row__more"
          aria-label="More"
          onClick={(e) => {
            e.stopPropagation();
            openMenu();
          }}
        >
          <DotsIcon className="row__dots" />
        </button>
      )}
    </div>
  );
}
