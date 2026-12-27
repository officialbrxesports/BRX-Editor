import { createLayer } from '../engine/layers';
import type { ShapeType } from '../engine/shapes';
import { t } from '../i18n';
import { useEditorStore } from './editorStore';
import { commitLayers } from './hierarchy';
import { useHierarchy } from './levelStore';
import { useTimeStore } from './timeStore';

export function addShapeLayer(type: ShapeType): void {
  const { project, selectLayer, newLayerBack } = useEditorStore.getState();
  const layer = createLayer({ kind: 'shape', name: t('menuShape'), fillId: null, media: null });
  layer.start = useTimeStore.getState().time;
  layer.parentId = useHierarchy.getState().level;
  layer.shapes = [{ type }];
  commitLayers('Add Layer', project.layers, [...project.layers, layer]);
  selectLayer(layer.id);
  // Close the sub-page and the menu.
  newLayerBack();
  newLayerBack();
}
