import { t } from '../../i18n';
import { SHAPE_TYPES, patchShape, shapeOf } from '../../engine/shapes';
import type { ShapeType } from '../../engine/shapes';
import { layerLabel } from '../../engine/textProps';
import { useBackHandler } from '../../platform/useBackHandler';
import { useEditorStore } from '../../store/editorStore';
import { useInspectorUi } from '../../store/inspectorUiStore';
import { editLayer } from '../../store/layerEdit';
import { PickerPage } from './PickerPage';
import { SHAPE_LABELS } from './shapeLabels';

export function adjustTargets(layerId: string): { id: string; label: string }[] {
  const { layers } = useEditorStore.getState().project;
  const self = layers.find((l) => l.id === layerId);
  const below = layers
    .slice(0, layers.findIndex((l) => l.id === layerId))
    .filter((l) => (l.parentId ?? null) === (self?.parentId ?? null) && l.kind !== 'audio' && l.kind !== 'adjustment')
    .reverse();
  return [
    { id: 'all', label: t('adjAll') },
    { id: 'below', label: t('adjBelow') },
    ...below.map((l) => ({ id: l.id, label: layerLabel(l) })),
  ];
}

/** Picker pages "shapetype:<i>", "shapeinvert:<i>" and "shapeapply:0". */
export function ShapePageHost({ layerId, page }: { layerId: string; page: string }) {
  const layer = useEditorStore((s) => s.project.layers.find((l) => l.id === layerId));
  const close = () => useInspectorUi.getState().setTextPage(null);
  useBackHandler(() => {
    close();
    return true;
  });
  if (!layer) return null;
  const [kind, at] = page.split(':');
  const index = Number(at);
  const options =
    kind === 'shapetype'
      ? SHAPE_TYPES.map((id) => ({ id, label: t(SHAPE_LABELS[id]) }))
      : kind === 'shapeinvert'
        ? [{ id: 'on', label: t('on') }, { id: 'off', label: t('off') }]
        : adjustTargets(layerId);
  const title =
    kind === 'shapetype' ? t('shType') : kind === 'shapeinvert' ? t('shInvert') : t('beatApply');

  return (
    <PickerPage
      title={title}
      options={options}
      onBack={close}
      onSelect={(id) => {
        if (kind === 'shapeapply') {
          editLayer('Apply To', layerId, { adjust: { ...layer.adjust, applyTo: id } });
        } else {
          const patch =
            kind === 'shapetype' ? { type: id as ShapeType } : { invert: id === 'on' };
          editLayer('Shape', layerId, patchShape(layer, index, { ...shapeOf(layer, index), ...patch }));
        }
        close();
      }}
    />
  );
}
