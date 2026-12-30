import { useFold } from "../../store/inspectorUiStore";
import { useState } from "react";
import { t } from "../../i18n";
import type { TKey } from "../../i18n";
import type { Layer } from "../../engine/layers";
import {
  MAX_SHAPES,
  SHAPE_TYPES,
  patchShape,
  reorderShapes,
  shapeCount,
  shapeOf,
} from "../../engine/shapes";
import type { Shape, ShapeNumber } from "../../engine/shapes";
import { useInspectorUi } from "../../store/inspectorUiStore";
import { editLayer } from "../../store/layerEdit";
import { DragValue } from "./DragValue";
import { EyeIcon, EyeOffIcon, MenuLinesIcon } from "./layerIcons";
import { PropRow } from "./PropRow";
import { SHAPE_LABELS } from "./shapeLabels";

let clipboard: Partial<Shape> | null = null;

function ShapeSection({ layer, index }: { layer: Layer; index: number }) {
  const [open, toggle] = useFold("shape");
  const [menu, setMenu] = useState(false);
  const shape = shapeOf(layer, index);
  const count = shapeCount(layer);
  const set = (patch: Partial<Shape>) =>
    editLayer("Shape", layer.id, patchShape(layer, index, patch));
  const open_ = (page: string) =>
    useInspectorUi.getState().setTextPage({ layerId: layer.id, page });
  const all = Array.from({ length: count }, (_, i) => i);
  const swap = (other: number) => {
    const order = [...all];
    [order[index], order[other]] = [order[other], order[index]];
    editLayer("Shape Order", layer.id, reorderShapes(layer, order));
  };

  const drag = (field: ShapeNumber, row: string) => (
    <DragValue
      layerId={layer.id}
      field={`s${index}_${field}` as `s0_cx`}
      rowKey={`s${index}_${row}`}
    />
  );
  const single = (field: ShapeNumber, label: TKey) => (
    <PropRow rowKey={`s${index}_${field}`} label={t(label)}>
      {drag(field, field)}
    </PropRow>
  );
  const pair = (
    row: string,
    a: ShapeNumber,
    b: ShapeNumber,
    label: TKey,
    link?: "linkSize" | "linkCut",
  ) => (
    <PropRow rowKey={`s${index}_${row}`} label={t(label)}>
      <span className="prow__cells">
        {drag(a, row)}
        {link ? (
          <button
            type="button"
            className={shape[link] ? "slink is-on" : "slink"}
            aria-label="Link"
            // Linking makes both values equal to the first one.
            onClick={() =>
              set({
                [link]: !shape[link],
                ...(shape[link] ? {} : { [b]: shape[a] }),
              })
            }
          >
            🔗
          </button>
        ) : (
          <span className="tcell tcell--mid">{row === "rot" ? "x" : ""}</span>
        )}
        {shape[link ?? "visible"] && link ? (
          <span className="tcell">{shape[a].toFixed(2)}</span>
        ) : (
          drag(b, row)
        )}
      </span>
    </PropRow>
  );
  const choice = (label: string, value: string, page: string) => (
    <PropRow rowKey="textStatic" label={label} onClick={() => open_(page)}>
      <span className="prow__value">{value}</span>
    </PropRow>
  );
  const color = (key: "fill" | "innerFill") => (
    <PropRow rowKey="textStatic" label={t("propFillColor")}>
      <button
        type="button"
        className="cbar"
        aria-label={t("propFillColor")}
        style={{ background: shape[key] }}
        onClick={() => open_(`shapecolor:${index}:${key}`)}
      />
    </PropRow>
  );
  const toggleRows = (on: boolean, key: "innerOn" | "distOn", label: TKey) => (
    <>
      <div className="mbhead">
        <button
          type="button"
          role="checkbox"
          aria-checked={on}
          className={on ? "mbhead__box mbhead__box--on" : "mbhead__box"}
          onClick={() => set({ [key]: !on })}
        >
          {on ? "✓" : ""}
        </button>
        <span className="mbhead__title">{`${t(label)} (${on ? t("on") : t("off")})`}</span>
      </div>
      {on ? (
        <PropRow
          rowKey="textStatic"
          label={t("mbEnable")}
          onClick={() => set({ [key]: false })}
        >
          <span className="prow__value">{t("on")}</span>
        </PropRow>
      ) : null}
    </>
  );

  const items: [string, (() => void) | null][] = [
    [
      t("menuReset"),
      () =>
        editLayer(
          "Reset Shape",
          layer.id,
          patchShape(layer, index, {
            ...shapeOf({ ...layer, shapes: [] }, 0),
            type: shape.type,
          }),
        ),
    ],
    [
      t("delete"),
      count > 1
        ? () =>
            editLayer(
              "Delete Shape",
              layer.id,
              reorderShapes(
                layer,
                all.filter((i) => i !== index),
              ),
            )
        : null,
    ],
    [t("menuPreset"), null],
    [t("menuMoveUp"), index > 0 ? () => swap(index - 1) : null],
    [t("menuMoveDown"), index < count - 1 ? () => swap(index + 1) : null],
    [t("menuCopy"), () => (clipboard = { ...shape })],
    [t("menuCopyAll"), null],
    [t("menuPaste"), clipboard ? () => set(clipboard ?? {}) : null],
  ];

  return (
    <section className="lsect">
      <div className="lsect__head" onClick={toggle}>
        <span>◯</span>
        <button
          type="button"
          className="lsect__btn lsect__eye"
          aria-label="Visibility"
          onClick={(e) => {
            e.stopPropagation();
            set({ visible: !shape.visible });
          }}
        >
          {shape.visible ? <EyeIcon /> : <EyeOffIcon />}
        </button>
        <span className="lsect__title">{`${t("menuShape")}(${t(SHAPE_LABELS[shape.type])})`}</span>
        <button
          type="button"
          className="lsect__btn lsect__menu"
          aria-label="Shape menu"
          onClick={(e) => {
            e.stopPropagation();
            setMenu(!menu);
          }}
        >
          <MenuLinesIcon />
        </button>
      </div>
      {menu ? (
        <div className="tmenu">
          {items.map(([label, run]) => (
            <button
              key={label}
              type="button"
              className="tmenu__item"
              disabled={run === null}
              onClick={() => {
                run?.();
                setMenu(false);
              }}
            >
              <span>{label}</span>
            </button>
          ))}
        </div>
      ) : open ? (
        <>
          {choice(
            t("shType"),
            t(SHAPE_LABELS[shape.type]),
            `shapetype:${index}`,
          )}
          {pair("center", "cx", "cy", "shCenter")}
          {pair("size", "w", "h", "shSize", "linkSize")}
          {pair("rot", "turns", "deg", "shRotation")}
          {pair("arc", "arcStart", "arcEnd", "shArc")}
          {pair("cut", "cutW", "cutH", "shCutout", "linkCut")}
          {shape.type === "round" ? single("corner", "shCorner") : null}
          {shape.type === "polygon" ? single("sides", "shSides") : null}
          {shape.type === "star" ? single("points", "shPoints") : null}
          {shape.type === "star" ? single("inner", "shInner") : null}
          {shape.type === "line" ? single("thick", "shThick") : null}
          {single("blur", "shBlur")}
          {choice(
            t("shInvert"),
            shape.invert ? t("on") : t("off"),
            `shapeinvert:${index}`,
          )}
          {color("fill")}
          {toggleRows(shape.innerOn, "innerOn", "shInnerFill")}
          {shape.innerOn ? color("innerFill") : null}
          {toggleRows(shape.distOn, "distOn", "shDistortion")}
          {shape.distOn ? (
            <>
              {single("amount", "mbAmount")}
              {single("freq", "shFreq")}
              {single("phase", "shPhase")}
            </>
          ) : null}
        </>
      ) : null}
    </section>
  );
}

export function ShapeInspector({ layer }: { layer: Layer }) {
  const count = shapeCount(layer);
  return (
    <>
      {Array.from({ length: count }, (_, index) => (
        <ShapeSection key={index} layer={layer} index={index} />
      ))}
      {count < MAX_SHAPES ? (
        <button
          type="button"
          className="snew"
          onClick={() =>
            editLayer("New Shape", layer.id, {
              shapes: [...(layer.shapes ?? []), { type: SHAPE_TYPES[0] }],
            })
          }
        >
          {t("shNew")}
        </button>
      ) : null}
    </>
  );
}
