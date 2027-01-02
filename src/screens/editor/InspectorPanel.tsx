import { EffectSections } from "./EffectSections";
import { BeatEffectsSection } from "./BeatEffectsSection";
import { t } from "../../i18n";
import { ExportIcon } from "../../components/icons";
import { useEditorStore } from "../../store/editorStore";
import { runVideoExport } from "../../store/exportActions";
import { CameraBoxIcon } from "./editorIcons";
import { LayerInspector } from "./LayerInspector";
import { ProjectSettingsSection } from "./ProjectSettingsSection";
import { UndoRedo } from "./UndoRedo";

export function InspectorPanel() {
  const frac = useEditorStore((s) => s.inspectorFrac);
  const layer = useEditorStore(
    (s) => s.project.layers.find((l) => l.id === s.selectedId) ?? null,
  );

  const title =
    layer === null ? t("inspectorRoot") : `${t("inspector")}(${layer.name})`;

  return (
    <aside
      // Tapping the title of a sub-section does what its chevron does.
      onClick={(e) => {
        const title = e.target as Element;
        if (!title.classList.contains("mbhead__title")) return;
        title.parentElement
          ?.querySelector<HTMLButtonElement>("button.mbhead__chev")
          ?.click();
      }}
      className="inspector"
      style={{ width: `${frac * 100}%` }}
    >
      <header className="inspector__header">
        <h2 className="inspector__title">{title}</h2>
        <UndoRedo className="inspector__ur" />
      </header>

      <div className="inspector__body">
        {layer !== null ? (
          <>
            <LayerInspector layer={layer} />
            {layer.kind !== "audio" ? (
              <BeatEffectsSection layer={layer} />
            ) : null}
            <EffectSections key={layer.id} layer={layer} />
          </>
        ) : (
          <>
            <ProjectSettingsSection />

            <button
              type="button"
              className="bar3d"
              onClick={() => {
                // TODO(next recording): 3D Settings (not shown in the E1/E2 recordings).
              }}
            >
              <CameraBoxIcon className="bar3d__icon" />
              <span className="bar3d__title">{t("threeDSettings")}</span>
            </button>

            <button
              type="button"
              className="export"
              onClick={() => {
                void runVideoExport(useEditorStore.getState().project);
              }}
            >
              <ExportIcon className="export__icon" />
              <span>{t("export")}</span>
            </button>
          </>
        )}
      </div>
    </aside>
  );
}