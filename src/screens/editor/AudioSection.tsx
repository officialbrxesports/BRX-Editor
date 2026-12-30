import { useFold } from "../../store/inspectorUiStore";
import { useState } from "react";
import { t } from "../../i18n";
import { CheckIcon } from "../../components/icons";
import { avOf } from "../../engine/avProps";
import type { Layer } from "../../engine/layers";
import { editLayer } from "../../store/layerEdit";
import { moveSelectedLayer } from "../../store/layerActions";
import { BeatTool } from "./BeatTool";
import { DragValue } from "./DragValue";
import { ChevronDownIcon } from "./editorIcons";
import { ChevronRightIcon, MenuLinesIcon } from "./layerIcons";
import { PropRow } from "./PropRow";

const openChannels = new Set<string>();
const VOLUMES = ["volume", "leftVolume", "rightVolume"] as const;

function resetAudio(layer: Layer): void {
  const animation = { ...layer.animation };
  const expressions = { ...layer.expressions };
  for (const field of VOLUMES) {
    delete animation[field];
    delete expressions[field];
  }
  editLayer("Reset Audio", layer.id, {
    av: { trimIn: avOf(layer).trimIn },
    animation,
    expressions,
  });
}

export function AudioSection({ layer }: { layer: Layer }) {
  const [open, toggleOpen] = useFold("audio", false);
  const [menu, setMenu] = useState(false);
  const [, refresh] = useState(0);
  const av = avOf(layer);

  const flip = (name: string) => {
    if (openChannels.has(name)) openChannels.delete(name);
    else openChannels.add(name);
    refresh((n) => n + 1);
  };
  const volume = (field: (typeof VOLUMES)[number]) => (
    <PropRow rowKey={field} label={`${t("propVolume")} %`}>
      <DragValue layerId={layer.id} field={field} rowKey={field} />
    </PropRow>
  );
  const channel = (
    key: "leftEnabled" | "rightEnabled",
    field: "leftVolume" | "rightVolume",
    label: string,
  ) => {
    const on = av[key];
    const toggle = () =>
      editLayer("Channel", layer.id, { av: { ...layer.av, [key]: !on } });
    const title = `${label} (${on ? t("on") : t("off")})`;
    return (
      <>
        <div className="mbhead">
          <button
            type="button"
            className="mbhead__chev"
            aria-label={title}
            onClick={() => flip(key)}
          >
            {openChannels.has(key) ? <ChevronRightIcon /> : <ChevronDownIcon />}
          </button>
          <button
            type="button"
            role="checkbox"
            aria-checked={on}
            className={on ? "mbhead__box mbhead__box--on" : "mbhead__box"}
            onClick={toggle}
          >
            {on ? <CheckIcon /> : null}
          </button>
          <span className="mbhead__title">{title}</span>
        </div>
        {openChannels.has(key) ? (
          <>
            <PropRow rowKey="textStatic" label={t("mbEnable")} onClick={toggle}>
              <span className="prow__value">{on ? t("on") : t("off")}</span>
            </PropRow>
            {volume(field)}
          </>
        ) : null}
      </>
    );
  };

  // TODO(next recording): Preset sub-menu; Copy has nothing to copy yet.
  const items: [string, (() => void) | null, boolean][] = [
    [t("menuReset"), () => resetAudio(layer), false],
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
      <div className="lsect__head" onClick={toggleOpen}>
        <span>🔊</span>
        <span className="lsect__title">{t("secAudio")}</span>
        <button
          type="button"
          className="lsect__btn lsect__menu"
          aria-label="Audio menu"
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
            </button>
          ))}
        </div>
      ) : open ? (
        <>
          <BeatTool layer={layer} />
          {volume("volume")}
          {channel("leftEnabled", "leftVolume", t("propLeftChannel"))}
          {channel("rightEnabled", "rightVolume", t("propRightChannel"))}
        </>
      ) : null}
    </section>
  );
}
