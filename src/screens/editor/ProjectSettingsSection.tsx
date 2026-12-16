import { t } from '../../i18n';
import { GearIcon } from '../../components/icons';
import { useEditorStore } from '../../store/editorStore';
import { SwapIcon } from './editorIcons';

interface InspectorRowProps {
  label: string;
  value: string;
  onClick: () => void;
}

function InspectorRow({ label, value, onClick }: InspectorRowProps) {
  return (
    <button type="button" className="irow" onClick={onClick}>
      <span className="irow__label">{label}</span>
      <span className="irow__value">{value}</span>
    </button>
  );
}

export function ProjectSettingsSection() {
  const project = useEditorStore((s) => s.project);
  const expanded = useEditorStore((s) => s.settingsExpanded);
  const toggleSettings = useEditorStore((s) => s.toggleSettings);
  const openPicker = useEditorStore((s) => s.openPicker);
  const openSizeDialog = useEditorStore((s) => s.openSizeDialog);
  const swapResolution = useEditorStore((s) => s.swapResolution);

  const ratioLabel = project.ratio === 'custom' ? t('ratioCustom') : project.ratio;
  const modeLabel =
    project.previewRenderMode === 'full' ? t('renderFull') : t('renderCurrentLayer');

  return (
    <section className="sect">
      <button type="button" className="sect__head" aria-expanded={expanded} onClick={toggleSettings}>
        <GearIcon className="sect__icon" />
        <span className="sect__title">{t('projectSettings')}</span>
      </button>

      {expanded ? (
        <>
          <InspectorRow label={t('ratio')} value={ratioLabel} onClick={() => openPicker('ratio')} />

          {project.ratio === 'custom' ? (
            <div className="irow irow--static">
              <span className="irow__label">{t('resolution')}</span>
              <span className="irow__res">
                <button type="button" className="irow__num" onClick={() => openSizeDialog('width')}>
                  {project.width}
                </button>
                <button
                  type="button"
                  className="irow__swap"
                  aria-label="Swap"
                  onClick={swapResolution}
                >
                  <SwapIcon />
                </button>
                <button type="button" className="irow__num" onClick={() => openSizeDialog('height')}>
                  {project.height}
                </button>
              </span>
            </div>
          ) : null}

          <InspectorRow
            label={t('fps')}
            value={project.fps.toFixed(1)}
            onClick={() => openPicker('fps')}
          />
          <InspectorRow
            label={t('previewResolution')}
            value={`${project.previewResolution}%`}
            onClick={() => openPicker('previewResolution')}
          />
          <InspectorRow
            label={t('previewRenderMode')}
            value={modeLabel}
            onClick={() => openPicker('previewRenderMode')}
          />
        </>
      ) : null}
    </section>
  );
}
