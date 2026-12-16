import { t } from '../../i18n';
import { useInspectorUi } from '../../store/inspectorUiStore';
import {
  copyTransform,
  moveSelectedLayer,
  pasteTransform,
  resetTransform,
} from '../../store/layerActions';
import { ChevronRightIcon } from './layerIcons';

interface MenuItem {
  key: string;
  label: string;
  disabled?: boolean;
  sub?: boolean;
  action?: () => void;
}

/** The list that replaces the Transform rows when the Transform "hamburger" is pressed. */
export function TransformMenu() {
  const clipboard = useInspectorUi((s) => s.clipboard);
  const close = useInspectorUi((s) => s.closeTransformMenu);

  const items: MenuItem[] = [
    { key: 'reset', label: t('menuReset'), action: resetTransform },
    { key: 'delete', label: t('delete'), disabled: true },
    // TODO(next recording): Preset sub-menu.
    { key: 'preset', label: t('menuPreset'), sub: true },
    { key: 'up', label: t('menuMoveUp'), action: () => moveSelectedLayer(1) },
    { key: 'down', label: t('menuMoveDown'), action: () => moveSelectedLayer(-1) },
    { key: 'copy', label: t('menuCopy'), action: copyTransform },
    // TODO(next recording): "Copy All Effects" has nothing to copy until effects exist.
    { key: 'copyAll', label: t('menuCopyAll') },
    { key: 'paste', label: t('menuPaste'), disabled: clipboard === null, action: pasteTransform },
  ];

  return (
    <div className="tmenu">
      {items.map((item) => (
        <button
          key={item.key}
          type="button"
          className="tmenu__item"
          disabled={item.disabled}
          onClick={() => {
            if (item.sub) return;
            item.action?.();
            close();
          }}
        >
          <span>{item.label}</span>
          {item.sub ? <ChevronRightIcon className="tmenu__chev" /> : null}
        </button>
      ))}
    </div>
  );
}
