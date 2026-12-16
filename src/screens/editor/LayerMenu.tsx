import type { ReactNode } from 'react';
import { t } from '../../i18n';
import { DuplicateIcon, TrashIcon } from '../../components/icons';
import { ImageIcon } from '../../components/navIcons';
import { useEditorStore } from '../../store/editorStore';
import { showToast } from '../../store/toastStore';
import { ChevronRightIcon, PresetIcon, WandIcon } from './layerIcons';

interface MenuRowProps {
  icon: ReactNode;
  label: string;
  hasSub?: boolean;
  onClick: () => void;
}

function MenuRow({ icon, label, hasSub = false, onClick }: MenuRowProps) {
  return (
    <button type="button" className="lmenu__item" onClick={onClick}>
      <span className="lmenu__icon">{icon}</span>
      <span>{label}</span>
      {hasSub ? <ChevronRightIcon className="lmenu__chev" /> : null}
    </button>
  );
}

/** Popup of the layer "hamburger" button (screenshot 10), over a dimmed screen. */
export function LayerMenu() {
  const anchor = useEditorStore((s) => s.layerMenu);
  const closeLayerMenu = useEditorStore((s) => s.closeLayerMenu);

  if (anchor === null) return null;

  const onDelete = () => {
    const removed = useEditorStore.getState().deleteSelectedLayer();
    closeLayerMenu();
    if (removed) showToast(`${t('deletedNode')}${removed.name}`);
  };

  const onDuplicate = () => {
    useEditorStore.getState().duplicateSelectedLayer();
    closeLayerMenu();
  };

  return (
    <div className="lmenu__backdrop" onClick={closeLayerMenu}>
      <div
        className="lmenu"
        style={{
          left: `max(12.25em, ${anchor.centerX}px)`,
          top: `calc(${anchor.bottom}px + 1.18em)`,
          maxHeight: `calc(100vh - ${anchor.bottom}px - 1.68em)`,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <MenuRow icon={<TrashIcon />} label={t('delete')} onClick={onDelete} />
        <MenuRow icon={<DuplicateIcon />} label={t('duplicate')} onClick={onDuplicate} />
        <MenuRow
          icon={<PresetIcon />}
          label={t('presetManager')}
          onClick={() => {
            // TODO(next recording): Preset Manager.
          }}
        />
        <MenuRow
          icon={<WandIcon />}
          label={t('convertTo')}
          hasSub
          onClick={() => {
            // TODO(next recording): Convert To sub-menu.
          }}
        />
        <MenuRow
          icon={<ImageIcon />}
          label={t('other')}
          hasSub
          onClick={() => {
            // TODO(next recording): Other sub-menu.
          }}
        />
      </div>
    </div>
  );
}
