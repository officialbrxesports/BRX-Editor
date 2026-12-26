import { HierarchyMenu } from './HierarchyMenu';
import { useRef, useState } from 'react';
import { t } from '../../i18n';
import { editLayer } from '../../store/layerEdit';
import { ValuePrompt } from './ValuePrompt';
import { APP_VERSION_NUMBER } from '../../app/version';
import { PencilIcon } from '../../components/icons';
import { useEditorStore } from '../../store/editorStore';
import { anchorFromElement } from './anchor';
import { HierarchyIcon } from './editorIcons';
import { CircleIcon, EyeIcon, EyeOffIcon, MenuLinesIcon } from './layerIcons';
import { useDragHandlers } from './ResizeHandle';
import { UndoRedo } from './UndoRedo';

function noop(): void {
  // TODO(next recording): hierarchy, the circle button and rename are not shown in the
  // recording beyond their icons.
}

/** Blue bar. Drag it up/down to resize the preview against the layer strip. */
export function LayerBar() {
  const layer = useEditorStore((s) => s.project.layers.find((l) => l.id === s.selectedId) ?? null);
  const projectName = useEditorStore((s) => s.project.name);
  const setBarFrac = useEditorStore((s) => s.setBarFrac);
  const toggleLayerVisible = useEditorStore((s) => s.toggleLayerVisible);
  const openLayerMenu = useEditorStore((s) => s.openLayerMenu);
  const [renaming, setRenaming] = useState(false);
  const [hierarchy, setHierarchy] = useState(false);
  const grabOffset = useRef(0);

  const drag = useDragHandlers(
    (e) => {
      grabOffset.current = e.clientY - e.currentTarget.getBoundingClientRect().top;
    },
    (e) => {
      const parent = e.currentTarget.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      if (rect.height <= 0) return;
      setBarFrac((e.clientY - grabOffset.current - rect.top) / rect.height);
    },
  );

  return (
    <div className="layerbar" {...drag}>
      {layer === null ? (
        <>
          <button type="button" className="lbtn" aria-label="Hierarchy" onClick={() => setHierarchy(true)}>
            <HierarchyIcon />
          </button>
          <span className="layerbar__title">
            {APP_VERSION_NUMBER} - {projectName}
          </span>
        </>
      ) : (
        <div className="layerbar__tools">
          <button type="button" className="lbtn" aria-label="Hierarchy" onClick={() => setHierarchy(true)}>
            <HierarchyIcon />
          </button>
          <button
            type="button"
            className="lbtn"
            aria-label="Visibility"
            onClick={() => toggleLayerVisible(layer.id)}
          >
            {layer.visible ? <EyeIcon /> : <EyeOffIcon />}
          </button>
          <button type="button" className="lbtn" aria-label="Layer options" onClick={noop}>
            <CircleIcon />
          </button>
          <button
            type="button"
            className="lbtn"
            aria-label="Layer menu"
            onClick={(e) => openLayerMenu(anchorFromElement(e.currentTarget))}
          >
            <MenuLinesIcon />
          </button>
          <button type="button" className="lbtn lbtn--name" onClick={() => setRenaming(true)}>
            <PencilIcon />
            <span className="lbtn__name">{layer.name}</span>
          </button>
        </div>
      )}
      {renaming && layer ? (
        <ValuePrompt
          title={t('menuRename')}
          initial={layer.name}
          onOk={(name) => name && editLayer('Rename', layer.id, { name, renamed: true })}
          onClose={() => setRenaming(false)}
        />
      ) : null}
      {hierarchy ? <HierarchyMenu onClose={() => setHierarchy(false)} /> : null}
      <UndoRedo className="layerbar__ur" />
    </div>
  );
}
