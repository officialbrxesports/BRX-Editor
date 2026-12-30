import { useTimelineUi } from "../../store/timelineUiStore";
import { TimelineMenu } from "./TimelineMenus";
import { childrenOf } from "../../engine/tree";
import { useHierarchy } from "../../store/levelStore";
import type { Layer } from "../../engine/layers";
import { editLayer } from "../../store/layerEdit";
import { ValuePrompt } from "./ValuePrompt";
import { useState } from "react";
import "./timelineLanes.css";
import { t } from "../../i18n";
import { formatTimecode } from "../../engine/timecode";
import { useEditorStore } from "../../store/editorStore";
import { useTimeStore } from "../../store/timeStore";
import { ClipBar } from "./ClipBar";
import { ClipTimeDialog } from "./ClipTimeDialog";
import type { ClipTimeKey } from "./ClipTimeDialog";
import { ClockIcon, MoreIcon, ScissorsIcon } from "./timelineIcons";
import { timeToPercent } from "./timelineMap";

/** Changes speed: the clip keeps the same part of its source. */
function applyStretch(layer: Layer, percent: number): void {
  if (!Number.isFinite(percent)) return;
  const stretch = Math.min(1000, Math.max(10, percent)) / 100;
  if (stretch === layer.stretch) return;
  editLayer("Stretch", layer.id, {
    stretch,
    duration: (layer.duration / layer.stretch) * stretch,
  });
}

/** Cuts the tail off at the playhead. TODO(next recording): which side is trimmed. */
function trimToPlayhead(layer: Layer, fps: number): void {
  const duration =
    Math.round((useTimeStore.getState().time - layer.start) * fps) / fps;
  if (duration <= 0 || duration >= layer.duration) return;
  editLayer("Trim", layer.id, { duration });
}

export function TimelinePanel() {
  const { layers, duration, fps } = useEditorStore((s) => s.project);
  const selected = useEditorStore((s) =>
    s.project.layers.find((l) => l.id === s.selectedId),
  );
  const selectLayer = useEditorStore((s) => s.selectLayer);
  const split = useEditorStore((s) => s.splitSelected);
  const { time, zoom, viewStart, playing } = useTimeStore();
  const span = duration / zoom;
  const [menu, setMenu] = useState<"time" | "more" | null>(null);
  const collapsed = useTimelineUi((s) => s.collapsed);
  const level = useHierarchy((s) => s.level);
  const [stretching, setStretching] = useState(false);
  const [editing, setEditing] = useState<ClipTimeKey | null>(null);

  return (
    <div className={collapsed ? "tl tl--collapsed" : "tl"}>
      <div className="tl__bar">
        {selected ? (
          <span className="tl__info">
            {t("clipStart")}{" "}
            <button type="button" onClick={() => setEditing("start")}>
              {formatTimecode(selected.start, fps)}
            </button>{" "}
            {t("clipDuration")}{" "}
            <button type="button" onClick={() => setEditing("duration")}>
              {formatTimecode(selected.duration, fps)}
            </button>
            {selected.media?.duration ? (
              <>
                {" "}
                {t("clipStretch")}{" "}
                <button type="button" onClick={() => setStretching(true)}>
                  {Math.round(selected.stretch * 100)}%
                </button>
              </>
            ) : null}
          </span>
        ) : (
          <span className="tl__title">
            {level === null
              ? t("timelineRoot")
              : t("timelineRoot").replace(
                  /\(.*\)/,
                  `(${layers.find((l) => l.id === level)?.name})`,
                )}
          </span>
        )}
        {/* TODO(next recording): clock and "..." actions. */}
        <button
          type="button"
          className="tl__btn"
          aria-label="Time"
          onClick={() => setMenu("time")}
        >
          <ClockIcon />
        </button>
        {selected ? (
          <button type="button" className="tl__btn" onClick={split}>
            <ScissorsIcon />
          </button>
        ) : null}
        {selected && selected.kind !== "group" ? (
          <button
            type="button"
            className="tl__btn"
            title={t("trimHere")}
            aria-label={t("trimHere")}
            onClick={() => trimToPlayhead(selected, fps)}
          >
            ⊢⊣
          </button>
        ) : null}
        <button
          type="button"
          className="tl__btn"
          aria-label="More"
          onClick={() => setMenu("more")}
        >
          <MoreIcon />
        </button>
        {menu ? (
          <TimelineMenu kind={menu} onClose={() => setMenu(null)} />
        ) : null}
      </div>
      {selected && editing ? (
        <ClipTimeDialog
          layer={selected}
          field={editing}
          onClose={() => setEditing(null)}
        />
      ) : null}
      {selected && stretching ? (
        <ValuePrompt
          title={t("clipStretch")}
          initial={String(Math.round(selected.stretch * 100))}
          onOk={(value) =>
            applyStretch(selected, Number(value.replace("%", "")))
          }
          onClose={() => setStretching(false)}
        />
      ) : null}
      <div className="tl__body" onClick={() => selectLayer(null)}>
        <div className="tl__gutter" />
        <div className="tl__lanes">
          {childrenOf(layers, level)
            .reverse()
            .map((layer) => (
              <div className="tl__lane" key={layer.id}>
                <ClipBar layer={layer} span={span} />
              </div>
            ))}
          <span
            className={playing ? "tl__head is-playing" : "tl__head"}
            style={{ left: `${timeToPercent(time, viewStart, span)}%` }}
          />
        </div>
      </div>
    </div>
  );
}
