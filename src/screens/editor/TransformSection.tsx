import { useFold } from "../../store/inspectorUiStore";
import { t } from "../../i18n";
import type { Layer } from "../../engine/layers";
import { useInspectorUi } from "../../store/inspectorUiStore";
import { toggleScaleLinked } from "../../store/layerActions";
import { DragValue } from "./DragValue";
import { ChevronDownIcon } from "./editorIcons";
import {
  CubeIcon,
  LinkIcon,
  MenuLinesIcon,
  MoveIcon,
  ChevronRightIcon,
} from "./layerIcons";
import { MoreSection } from "./MoreSection";
import { PropRow } from "./PropRow";
import { TransformMenu } from "./TransformMenu";

interface TransformSectionProps {
  layer: Layer;
}

/** Transform section of an Image layer (screenshots 13 to 19). */
export function TransformSection({ layer }: TransformSectionProps) {
  const menuOpen = useInspectorUi((s) => s.transformMenuOpen);
  const toggleMenu = useInspectorUi((s) => s.toggleTransformMenu);
  const moreExpanded = useInspectorUi((s) => s.moreExpanded);
  const toggleMore = useInspectorUi((s) => s.toggleMore);
  const id = layer.id;
  // A text layer starts with Transform folded.
  const [open, toggle] = useFold(
    `transform:${layer.kind === "text" ? "text" : "layer"}`,
    layer.kind !== "text",
  );

  return (
    <section className={open ? "lsect" : "lsect lsect--closed"}>
      <div
        className="lsect__head"
        onClick={(e) => !(e.target as Element).closest("button") && toggle()}
      >
        <MoveIcon className="lsect__type" />
        {/* TODO(next recording): the cube (2D/3D switch) is only decoration for now. */}
        <span className="lsect__cube">
          <CubeIcon />
        </span>
        <span className="lsect__title">{t("transform")}</span>
        <button
          type="button"
          className="lsect__btn lsect__menu"
          aria-label="Transform menu"
          aria-expanded={menuOpen}
          onClick={toggleMenu}
        >
          <span className={menuOpen ? "hbox hbox--on" : "hbox"}>
            <MenuLinesIcon />
          </span>
        </button>
      </div>

      {menuOpen ? (
        <TransformMenu />
      ) : (
        <>
          <PropRow rowKey="position" label={t("propPosition")}>
            <span className="prow__cells">
              <DragValue layerId={id} field="posX" rowKey="position" />
              <DragValue layerId={id} field="posY" rowKey="position" />
            </span>
          </PropRow>

          <PropRow rowKey="scale" label={t("propScale")}>
            <span className="prow__cells">
              <DragValue layerId={id} field="scaleX" rowKey="scale" />
              <button
                type="button"
                className={
                  layer.transform.scaleLinked
                    ? "tcell tcell--mid tcell--link"
                    : "tcell tcell--mid tcell--link tcell--off"
                }
                aria-label="Link scale"
                aria-pressed={layer.transform.scaleLinked}
                onClick={toggleScaleLinked}
              >
                <LinkIcon />
              </button>
              <DragValue layerId={id} field="scaleY" rowKey="scale" />
            </span>
          </PropRow>

          <PropRow rowKey="pivot" label={t("propPivot")}>
            <span className="prow__cells">
              <DragValue layerId={id} field="pivX" rowKey="pivot" />
              <DragValue layerId={id} field="pivY" rowKey="pivot" />
            </span>
          </PropRow>

          <PropRow rowKey="rotation" label={t("propRotation")}>
            <span className="prow__cells">
              <DragValue layerId={id} field="turns" rowKey="rotation" />
              <span className="tcell tcell--mid">x</span>
              <DragValue layerId={id} field="degrees" rowKey="rotation" />
            </span>
          </PropRow>

          <PropRow rowKey="opacity" label={t("propOpacity")}>
            <span className="prow__cells">
              <DragValue layerId={id} field="opacity" rowKey="opacity" />
            </span>
          </PropRow>

          <button
            type="button"
            className="lmore"
            aria-expanded={moreExpanded}
            onClick={toggleMore}
          >
            {moreExpanded ? (
              <ChevronRightIcon className="lmore__icon" />
            ) : (
              <ChevronDownIcon className="lmore__icon" />
            )}
            <span>{t("moreEllipsis")}</span>
          </button>

          {moreExpanded ? <MoreSection layer={layer} /> : null}
        </>
      )}
    </section>
  );
}
