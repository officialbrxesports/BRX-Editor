import type { ReactNode } from 'react';
import { t } from '../../i18n';
import type { TKey } from '../../i18n';
import type { LayerKind } from '../../engine/layers';
import { ChevronLeftIcon } from '../../components/navIcons';
import { useEditorStore } from '../../store/editorStore';
import type { NewLayerPage } from '../../store/editorStore';
import { FillPage } from './FillPage';
import { ChevronRightIcon } from './layerIcons';
import { ShapePage } from './ShapePage';
import { MediaPage } from './MediaPage';

interface MenuEntry {
  labelKey: TKey;
  /** Opens a sub-page. */
  sub?: Exclude<NewLayerPage, 'root'>;
  /** Creates a layer of this kind straight away. */
  create?: LayerKind;
}

const ENTRIES: readonly MenuEntry[] = [
  { labelKey: 'menuMedia', sub: 'media' },
  { labelKey: 'menuGroup', create: 'group' },
  { labelKey: 'menuText', create: 'text' },
  { labelKey: 'menuText3d', create: 'text3d' },
  { labelKey: 'menuShape', sub: 'shape' },
  { labelKey: 'menuAdjustment', create: 'adjustment' },
  { labelKey: 'menuFill', sub: 'fill' },
  { labelKey: 'menu3d', sub: 'threeD' },
  { labelKey: 'menuImport', sub: 'import' },
];

const SUB_TITLE_KEYS: Record<Exclude<NewLayerPage, 'root'>, TKey> = {
  media: 'menuMedia',
  shape: 'menuShape',
  fill: 'menuFill',
  threeD: 'menu3d',
  import: 'menuImport',
};

interface NewLayerPanelProps {
  page: NewLayerPage;
}

/** Right-hand page over preview, layer bar, ruler and transport (screenshots 07, 08). */
export function NewLayerPanel({ page }: NewLayerPanelProps) {
  const inspectorFrac = useEditorStore((s) => s.inspectorFrac);
  const newLayerBack = useEditorStore((s) => s.newLayerBack);
  const openNewLayerPage = useEditorStore((s) => s.openNewLayerPage);
  const addLayer = useEditorStore((s) => s.addLayer);

  const title =
    page === 'root' ? t('newLayer') : `${t('newLayer')} > ${t(SUB_TITLE_KEYS[page])}`;

  const onEntry = (entry: MenuEntry) => {
    if (entry.sub !== undefined) {
      openNewLayerPage(entry.sub);
    } else if (entry.create !== undefined) {
      addLayer({ kind: entry.create, name: t(entry.labelKey), fillId: null });
    }
  };

  let body: ReactNode;
  if (page === 'root') {
    body = ENTRIES.map((entry) => (
      <button key={entry.labelKey} type="button" className="nitem" onClick={() => onEntry(entry)}>
        <span>{t(entry.labelKey)}</span>
        {entry.sub !== undefined ? <ChevronRightIcon className="nitem__chev" /> : null}
      </button>
    ));
  } else if (page === 'media') {
    body = <MediaPage />;
  } else if (page === 'fill') {
    body = <FillPage />;
  } else if (page === 'shape') {
    body = <ShapePage />;
  } else {
    // TODO(next recording): 3D and Import sub-menus were not recorded.
    body = <div className="newlayer__empty" />;
  }

  return (
    <div className="newlayer" style={{ left: `${inspectorFrac * 100}%` }}>
      <header className="newlayer__header">
        <button type="button" className="newlayer__back" aria-label={t('back')} onClick={newLayerBack}>
          <ChevronLeftIcon />
        </button>
        <h2 className="newlayer__title">{title}</h2>
      </header>
      <div className="newlayer__body">{body}</div>
    </div>
  );
}
