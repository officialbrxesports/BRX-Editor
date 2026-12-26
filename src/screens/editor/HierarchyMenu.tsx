import { t } from '../../i18n';
import { loadImageMedia } from '../../engine/media';
import { renderProject } from '../../engine/render';
import { downloadBlob } from '../../platform/download';
import { useEditorStore } from '../../store/editorStore';
import { useHierarchy } from '../../store/levelStore';
import { useTimeStore } from '../../store/timeStore';

/** The full composite at the playhead as a PNG. */
async function capture(): Promise<Blob | null> {
  const { project } = useEditorStore.getState();
  const canvas = document.createElement('canvas');
  canvas.width = project.width;
  canvas.height = project.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  renderProject(ctx, project.layers, {
    width: project.width,
    height: project.height,
    scale: 1,
    selectedId: null,
    mode: 'full',
    time: useTimeStore.getState().time,
    fps: project.fps,
  });
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}

async function addCapture(): Promise<void> {
  const blob = await capture();
  if (!blob) return;
  const media = await loadImageMedia(new File([blob], 'capture.png', { type: 'image/png' }));
  useEditorStore.getState().importImageLayer(media, 'Capture');
}

async function saveCapture(): Promise<void> {
  const blob = await capture();
  // TODO(next recording): Android needs a share plugin.
  if (blob) downloadBlob(blob, 'capture.png');
}

export function HierarchyMenu({ onClose }: { onClose: () => void }) {
  const items = [
    [t('openManager'), () => useHierarchy.setState({ manager: true })],
    [t('captureAdd'), () => void addCapture()],
    [t('captureSave'), () => void saveCapture()],
  ] as const;
  return (
    <div className="hmenu__back" onClick={onClose} onPointerDown={(e) => e.stopPropagation()}>
      <div className="hmenu">
        {items.map(([label, run]) => (
          <button
            type="button"
            key={label}
            onClick={() => {
              run();
              onClose();
            }}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
