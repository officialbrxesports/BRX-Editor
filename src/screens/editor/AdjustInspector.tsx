import { t } from "../../i18n";
import type { Layer } from "../../engine/layers";
import { ADJUST_FIELDS, ADJUST_NUMBERS, adjustOf } from "../../engine/shapes";
import { useFold, useInspectorUi } from "../../store/inspectorUiStore";
import { editLayer } from "../../store/layerEdit";
import { DragValue } from "./DragValue";
import { PropRow } from "./PropRow";
import { adjustTargets } from "./shapePages";

export function AdjustInspector({ layer }: { layer: Layer }) {
  const { applyTo } = adjustOf(layer);
  const [open, toggle] = useFold("adjustment");
  return (
    <section className={open ? "lsect" : "lsect lsect--closed"}>
      <div
        className="lsect__head"
        onClick={(e) => !(e.target as Element).closest("button") && toggle()}
      >
        <span>◐</span>
        <span className="lsect__title">{t("menuAdjustment")}</span>
        <button
          type="button"
          className="lsect__btn lsect__menu"
          aria-label={t("menuReset")}
          onClick={() =>
            editLayer("Reset", layer.id, {
              adjust: {},
              animation: {},
              expressions: {},
            })
          }
        >
          ↺
        </button>
      </div>
      <PropRow
        rowKey="textStatic"
        label={t("beatApply")}
        onClick={() =>
          useInspectorUi
            .getState()
            .setTextPage({ layerId: layer.id, page: "shapeapply:0" })
        }
      >
        <span className="prow__value">
          {adjustTargets(layer.id).find((o) => o.id === applyTo)?.label}
        </span>
      </PropRow>
      <div className="mbhead">
        <span className="mbhead__title">{t("adjAdjust")}</span>
      </div>
      {ADJUST_FIELDS.map((field) => (
        <PropRow key={field} rowKey={field} label={t(ADJUST_NUMBERS[field][5])}>
          <DragValue layerId={layer.id} field={field} rowKey={field} />
        </PropRow>
      ))}
    </section>
  );
}
