import { t } from '../../i18n';
import { useEditorStore } from '../../store/editorStore';
import { FILL_TABS, PATTERN_FILLS } from './fillCatalog';

export function FillPage() {
  const fillTab = useEditorStore((s) => s.fillTab);
  const setFillTab = useEditorStore((s) => s.setFillTab);
  const addLayer = useEditorStore((s) => s.addLayer);

  return (
    <>
      <div className="ftabs">
        {FILL_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={tab.id === fillTab ? 'ftab ftab--on' : 'ftab'}
            onClick={() => setFillTab(tab.id)}
          >
            {t(tab.labelKey)}
          </button>
        ))}
      </div>

      {/* TODO(next recording): contents of Procedural, Audio Visualization and Lens Flare. */}
      <div className="fgrid">
        {fillTab === 'pattern'
          ? PATTERN_FILLS.map((entry) => (
              <button
                key={entry.id}
                type="button"
                className="fcard"
                onClick={() =>
                  addLayer({ kind: 'fill', name: t(entry.labelKey), fillId: entry.id })
                }
              >
                <div className={`fthumb fthumb--${entry.id}`} />
                <div className="fcard__label">
                  <span>{t(entry.labelKey)}</span>
                </div>
              </button>
            ))
          : null}
      </div>
    </>
  );
}
