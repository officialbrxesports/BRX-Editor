import { useBackHandler } from "../../platform/useBackHandler";
import { usePreviewZoom } from "./usePreviewZoom";
import { useFrames } from "../../engine/videoFrames";
import "./preview.css";
import { useEffect, useRef, useState } from "react";
import { t } from "../../i18n";
import { BoltIcon } from "../../components/navIcons";
import { evaluateLayer } from "../../engine/animation";
import { createPreviewRenderer } from "../../engine/previewRender";
import { useElementSize } from "../../platform/useElementSize";
import { useEditorStore } from "../../store/editorStore";
import { useTimeStore } from "../../store/timeStore";
import { TriangleRightIcon } from "./editorIcons";
import { ZoomPlusIcon } from "./layerIcons";
import { SelectionOverlay } from "./SelectionOverlay";
import type { ViewRect } from "./SelectionOverlay";

/** Largest preview canvas side in pixels (keeps memory sane for very large projects). */
const MAX_CANVAS_SIDE = 4096;

function fitView(
  containerW: number,
  containerH: number,
  aspect: number,
): ViewRect {
  if (containerW <= 0 || containerH <= 0)
    return { left: 0, top: 0, width: 0, height: 0 };
  let width = containerW;
  let height = width / aspect;
  if (height > containerH) {
    height = containerH;
    width = height * aspect;
  }
  return {
    left: (containerW - width) / 2,
    top: (containerH - height) / 2,
    width,
    height,
  };
}

/** Esc and Android Back leave the zoom mode. */
function BackCloses({ onClose }: { onClose: () => void }) {
  useBackHandler(() => {
    onClose();
    return true;
  });
  return null;
}

export function PreviewPane() {
  const barFrac = useEditorStore((s) => s.barFrac);
  const width = useEditorStore((s) => s.project.width);
  const height = useEditorStore((s) => s.project.height);
  const layers = useEditorStore((s) => s.project.layers);
  const previewResolution = useEditorStore((s) => s.project.previewResolution);
  const previewRenderMode = useEditorStore((s) => s.project.previewRenderMode);
  const selectedId = useEditorStore((s) => s.selectedId);
  const time = useTimeStore((s) => s.time);
  const playing = useTimeStore((s) => s.playing);
  const fps = useEditorStore((s) => s.project.fps);
  const [render] = useState(createPreviewRenderer);
  const frame = useFrames((s) => s.version);

  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const size = useElementSize(containerRef);

  const zoom = usePreviewZoom(containerRef);
  const view = zoom.apply(fitView(size.width, size.height, width / height));
  const quality = Math.min(
    previewResolution / 100,
    MAX_CANVAS_SIDE / Math.max(width, height),
  );
  const canvasW = Math.max(1, Math.round(width * quality));
  const canvasH = Math.max(1, Math.round(height * quality));
  const selected = layers.find((l) => l.id === selectedId) ?? null;

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const options = {
      width,
      height,
      scale: canvasW / width,
      selectedId,
      mode: previewRenderMode,
      time,
      fps,
    };
    render(ctx, layers, options, playing);
  }, [
    render,
    layers,
    width,
    height,
    canvasW,
    canvasH,
    selectedId,
    previewRenderMode,
    time,
    playing,
    frame,
    fps,
  ]);

  return (
    <div
      ref={containerRef}
      className={zoom.active ? "preview preview--zoom" : "preview"}
      {...zoom.handlers}
      style={{ flexBasis: `min(${barFrac * 100}%, calc(100% - 1.57em))` }}
    >
      {layers.length > 0 ? (
        <>
          <canvas
            ref={canvasRef}
            className="pcanvas"
            width={canvasW}
            height={canvasH}
            style={{
              left: view.left,
              top: view.top,
              width: view.width,
              height: view.height,
            }}
          />
          {selected !== null && selected.visible ? (
            <SelectionOverlay
              layer={evaluateLayer(selected, time)}
              width={width}
              height={height}
              view={view}
            />
          ) : null}
          {/* TODO(next recording): the zoom tool is our own judgement. */}
          <button
            type="button"
            className={zoom.active ? "pzoom is-on" : "pzoom"}
            aria-label="Zoom"
            onClick={zoom.toggle}
          >
            {zoom.active ? "⨯" : <ZoomPlusIcon />}
          </button>
          {zoom.active ? <BackCloses onClose={zoom.toggle} /> : null}
          {zoom.gesture ? (
            <div
              className="pzoom__hint"
              style={{ left: zoom.gesture.x, top: zoom.gesture.y }}
            >
              {t("zooming")}
              <button
                type="button"
                aria-label={t("menuReset")}
                onClick={zoom.reset}
              >
                ⟳
              </button>
            </div>
          ) : null}
          <span className="pzoom__label">{zoom.label}</span>
        </>
      ) : (
        <div className="preview__empty">
          <BoltIcon className="preview__logo" />
          <button
            type="button"
            className="preview__start"
            onClick={() => {
              // TODO(next recording): "Get Started" action is not shown in the recordings.
            }}
          >
            <span>{t("getStarted")}</span>
            <TriangleRightIcon className="preview__arrow" />
          </button>
        </div>
      )}
    </div>
  );
}
