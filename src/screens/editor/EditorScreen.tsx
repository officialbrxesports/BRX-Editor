import { ParentBar } from "./ParentBar";
import { useSettingsStore } from "../../store/settingsStore";
import "../../store/hierarchy";
import { useHierarchy } from "../../store/levelStore";
import { LayerManager } from "./LayerManager";
import "./editor.css";
import "./layers.css";
import "./media.css";
import "./inspector.css";
import "./timeline.css";
import { useEffect, useRef } from "react";
import { useBackHandler } from "../../platform/useBackHandler";
import { useEditorStore } from "../../store/editorStore";
import { useInspectorUi } from "../../store/inspectorUiStore";
import { useTimeStore } from "../../store/timeStore";
import { ExpressionPanel } from "./ExpressionPanel";
import { CurvePanel } from "./CurvePanel";
import { InspectorPanel } from "./InspectorPanel";
import { LayerBar } from "./LayerBar";
import { LayerMenu } from "./LayerMenu";
import { LayerStrip } from "./LayerStrip";
import { NewLayerPanel } from "./NewLayerPanel";
import { ActivePicker } from "./PickerPage";
import { PreviewPane } from "./PreviewPane";
import { ResizeHandle } from "./ResizeHandle";
import { SizeDialog } from "./SizeDialog";
import { TimelinePanel } from "./TimelinePanel";
import "./timelineLanes.css";
import { TimeRuler } from "./TimeRuler";
import { Toast } from "./Toast";
import { TransportBar } from "./TransportBar";
import { usePlayback } from "./usePlayback";
import { ColorPanel, isColorKey } from "./ColorPanel";
import type { ColorKey } from "./ColorPanel";
import { TextPageHost } from "./TextPageHost";
import type { PageKey } from "./textPages";
import { usePlaybackSound } from "./usePlaybackSound";
import { TextDialog } from "./TextDialog";
import { ValueDialog } from "./ValueDialog";
import { WarningDialog } from "./WarningDialog";

export function EditorScreen() {
  const inspectorFrac = useEditorStore((s) => s.inspectorFrac);
  const picker = useEditorStore((s) => s.picker);
  const sizeField = useEditorStore((s) => s.sizeField);
  const newLayerPage = useEditorStore((s) => s.newLayerPage);
  const setInspectorFrac = useEditorStore((s) => s.setInspectorFrac);
  const resetTime = useTimeStore((s) => s.reset);
  const pausePlayback = useTimeStore((s) => s.pause);
  const timelineOpen = useEditorStore((s) => s.timelineOpen);
  const curveRow = useInspectorUi((s) => s.curveRow);
  const textPage = useInspectorUi((s) => s.textPage);
  usePlaybackSound();
  const manager = useHierarchy((s) => s.manager);
  const left = useSettingsStore((s) => s.landscapeLayout === "left");
  // Time displays re-render when the Timecode setting changes.
  useSettingsStore((s) => s.timecode);
  const topRef = useRef<HTMLDivElement>(null);

  usePlayback();

  // A project always opens at 0:00:00:00; playback stops when the editor is left.
  useEffect(() => {
    resetTime();
    return () => pausePlayback();
  }, [resetTime, pausePlayback]);

  // Back / Esc closes the top-most thing first: 4K warning, numeric dialogs, picker, layer
  // menu, New Layer page, Transform menu (one step at a time); otherwise back to Home.
  useBackHandler(() => {
    const state = useEditorStore.getState();
    const ui = useInspectorUi.getState();
    if (state.warning !== null) {
      state.closeWarning();
      return true;
    }
    if (state.sizeField !== null) {
      state.closeSizeDialog();
      return true;
    }
    if (ui.valueDialog !== null) {
      ui.closeValueDialog();
      return true;
    }
    if (state.picker !== null) {
      state.closePicker();
      return true;
    }
    if (state.layerMenu !== null) {
      state.closeLayerMenu();
      return true;
    }
    if (state.newLayerPage !== null) {
      state.newLayerBack();
      return true;
    }
    if (ui.transformMenuOpen) {
      ui.closeTransformMenu();
      return true;
    }
    return false;
  });

  return (
    <div className={left ? "editor editor--left" : "editor"}>
      <div className="editor__top" ref={topRef}>
        {textPage && isColorKey(textPage.page) ? (
          <ColorPanel
            key={textPage.page}
            layerId={textPage.layerId}
            colorKey={textPage.page as ColorKey}
          />
        ) : curveRow === null ? (
          <InspectorPanel />
        ) : curveRow.expr ? (
          <ExpressionPanel {...curveRow} />
        ) : (
          <CurvePanel {...curveRow} />
        )}

        <div className="editor__right">
          <PreviewPane />
          <LayerBar />
          <LayerStrip />
          <div className="editor__lanes">
            {timelineOpen ? <TimelinePanel /> : null}
          </div>
        </div>

        <ResizeHandle
          left={`${(left ? 1 - inspectorFrac : inspectorFrac) * 100}%`}
          onStart={() => undefined}
          onMove={(e) => {
            const rect = topRef.current?.getBoundingClientRect();
            if (!rect || rect.width <= 0) return;
            const x = left ? rect.right - e.clientX : e.clientX - rect.left;
            setInspectorFrac(x / rect.width);
          }}
        />
      </div>

      <TimeRuler />
      <TransportBar />

      {newLayerPage !== null ? <NewLayerPanel page={newLayerPage} /> : null}
      {picker !== null ? <ActivePicker id={picker} /> : null}
      {sizeField !== null ? <SizeDialog field={sizeField} /> : null}
      <ValueDialog />
      <TextDialog />
      <ParentBar />
      {manager ? <LayerManager /> : null}
      {textPage && !isColorKey(textPage.page) ? (
        <TextPageHost
          layerId={textPage.layerId}
          page={textPage.page as PageKey | "fontCustom"}
        />
      ) : null}
      <LayerMenu />
      <Toast />
      <WarningDialog />
    </div>
  );
}
