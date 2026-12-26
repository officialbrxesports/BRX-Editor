import { useState } from 'react';
import { avOf } from '../../engine/avProps';
import { createId } from '../../engine/ids';
import { loadMediaFromBlob } from '../../engine/media';
import { pickFile } from '../../platform/filePicker';
import { useImport } from '../../store/importStore';
import { editLayer } from '../../store/layerEdit';
import { OpticalFlowDialog } from './OpticalFlowDialog';
import type { ReactNode } from 'react';
import { t } from '../../i18n';
import { DuplicateIcon, TrashIcon } from '../../components/icons';
import { ImageIcon } from '../../components/navIcons';
import { useEditorStore } from '../../store/editorStore';
import { showToast } from '../../store/toastStore';
import { ChevronRightIcon, PresetIcon, WandIcon } from './layerIcons';

async function replaceMedia(id: string): Promise<void> {
  const layer = useEditorStore.getState().project.layers.find((l) => l.id === id);
  if (!layer) return;
  const video = layer.kind === 'video';
  const file = await pickFile(video ? 'video/*' : '.mp3,.wav,.m4a,.aac,.ogg,.flac,audio/*');
  if (!file) return;
  try {
    const media = await loadMediaFromBlob(file, file.name, createId(), (percent) => useImport.setState({ percent }));
    if (media.kind !== layer.kind) throw new Error('Wrong kind of file');
    const length = media.duration ?? layer.duration;
    const trimIn = avOf(layer).trimIn < length ? avOf(layer).trimIn : 0;
    editLayer('Replace', id, {
      media,
      beats: undefined,
      av: { ...layer.av, trimIn },
      duration: Math.min(layer.duration, (length - trimIn) * layer.stretch),
    });
  } catch {
    showToast(t('importFailed'));
  } finally {
    useImport.setState({ percent: null });
  }
}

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

  const kind = useEditorStore((s) => s.project.layers.find((l) => l.id === s.selectedId)?.kind);
  const [sub, setSub] = useState(false);
  const [flow, setFlow] = useState(false);

  if (flow) return <OpticalFlowDialog onClose={() => setFlow(false)} />;
  if (anchor === null) return null;
  const isMedia = kind === 'video' || kind === 'audio';

  const onReplace = () => {
    const id = useEditorStore.getState().selectedId;
    closeLayerMenu();
    if (id) void replaceMedia(id);
  };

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
        {isMedia ? <MenuRow icon={<ImageIcon />} label={t('menuReplace')} onClick={onReplace} /> : null}
        {kind === 'video' ? (
          <MenuRow icon={<WandIcon />} label={t('timeInterp')} hasSub onClick={() => setSub(!sub)} />
        ) : null}
        {kind === 'video' && sub ? (
          <MenuRow
            icon={<WandIcon />}
            label="Optical Flow"
            onClick={() => {
              closeLayerMenu();
              setSub(false);
              setFlow(true);
            }}
          />
        ) : null}
        {isMedia ? null : <MenuRow
          icon={<WandIcon />}
          label={t('convertTo')}
          hasSub
          onClick={() => {
            // TODO(next recording): Convert To sub-menu.
          }}
        />}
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
