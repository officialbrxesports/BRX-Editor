import { useFold } from "../../store/inspectorUiStore";
import { useState } from "react";
import { t } from "../../i18n";
import type { Layer } from "../../engine/layers";
import { useEditorStore } from "../../store/editorStore";
import { moveSelectedLayer } from "../../store/layerActions";
import { resetText } from "../../store/textActions";
import {
  ChevronRightIcon,
  EyeIcon,
  EyeOffIcon,
  LayerTypeIcon,
  MenuLinesIcon,
  WarnIcon,
} from "./layerIcons";
import { TextInspector } from "./TextInspector";

export function TextSection({ layer }: { layer: Layer }) {
  const toggleVisible = useEditorStore((s) => s.toggleLayerVisible);
  const [open, toggle] = useFold("text");
  const [menu, setMenu] = useState(false);
  // TODO(next recording): Preset sub-menu; Copy has no effects to copy until T3c.
  const items: [string, (() => void) | null, boolean][] = [
    [t("menuReset"), () => resetText(layer.id), false],
    [t("delete"), null, true],
    [t("menuPreset"), null, false],
    [t("menuMoveUp"), () => moveSelectedLayer(1), false],
    [t("menuMoveDown"), () => moveSelectedLayer(-1), false],
    [t("menuCopy"), null, false],
    [t("menuCopyAll"), null, false],
    [t("menuPaste"), null, true],
  ];

  return (
    <section className="lsect">
      <div className="lsect__head" onClick={toggle}>
        <LayerTypeIcon kind={layer.kind} className="lsect__type" />
        <button
          type="button"
          className="lsect__btn lsect__eye"
          aria-label="Visibility"
          onClick={(e) => {
            e.stopPropagation();
            toggleVisible(layer.id);
          }}
        >
          {layer.visible ? <EyeIcon /> : <EyeOffIcon />}
        </button>
        <span className="lsect__title">{t("propText")}</span>
        <button
          type="button"
          className="lsect__btn lsect__menu"
          aria-label="Text menu"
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
          {items.map(([label, run, disabled]) => (
            <button
              key={label}
              type="button"
              className="tmenu__item"
              disabled={disabled}
              onClick={() => {
                run?.();
                setMenu(false);
              }}
            >
              <span>{label}</span>
              {label === t("menuPreset") ? (
                <ChevronRightIcon className="tmenu__chev" />
              ) : null}
            </button>
          ))}
        </div>
      ) : open ? (
        <>
          <div className="lwarn">
            <WarnIcon className="lwarn__icon" />
            <span>{t("textAnimationsNote")}</span>
          </div>
          <TextInspector layer={layer} />
        </>
      ) : null}
    </section>
  );
}
