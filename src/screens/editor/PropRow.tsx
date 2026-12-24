import './keyframes.css';
import type { ReactNode } from 'react';
import { GearIcon } from '../../components/icons';
import { isAnimated } from '../../engine/animation';
import { ROW_DEFS } from '../../engine/propertyRows';
import type { RowDef } from '../../engine/propertyRows';
import { useEditorStore } from '../../store/editorStore';
import { useInspectorUi } from '../../store/inspectorUiStore';
import { toggleRowAnimation } from '../../store/layerActions';
import { KeyframeLane } from './KeyframeLane';
import { KeyframeToolbar } from './KeyframeToolbar';
import { StopwatchIcon } from './layerIcons';
import { PropertyMenu } from './PropertyMenu';

interface PropRowProps {
  rowKey: string;
  label: string;
  /** Rows inside "More..." use the lighter background. */
  more?: boolean;
  onClick?: () => void;
  children: ReactNode;
}

/**
 * One Inspector property row: stopwatch (keyframes on/off), gear (property menu), label and
 * the value area. An animated row is highlighted and gets a KeyFrames lane below it.
 */
export function PropRow({ rowKey, label, more = false, onClick, children }: PropRowProps) {
  const keySel = useInspectorUi((s) => s.keySel);
  const active = useInspectorUi((s) => s.dragRow === rowKey);
  const menuOpen = useInspectorUi((s) => s.propertyMenu !== null && s.propertyMenu.rowKey === rowKey);
  const openPropertyMenu = useInspectorUi((s) => s.openPropertyMenu);
  const layer = useEditorStore((s) => s.project.layers.find((l) => l.id === s.selectedId) ?? null);

  const def: RowDef | undefined = ROW_DEFS[rowKey];
  const fields = def?.fields ?? [];
  const animated = layer !== null && isAnimated(layer, fields);

  let className = 'prow';
  if (more) className += ' prow--more';
  if (animated) className += ' prow--anim';
  if (active) className += ' prow--active';
  if (onClick) className += ' prow--tap';

  return (
    <>
      <div className={className} onClick={onClick} role={onClick ? 'button' : undefined}>
        <button
          type="button"
          className="prow__kf"
          aria-label="Keyframes"
          aria-pressed={animated}
          onClick={(e) => {
            e.stopPropagation();
            if (layer !== null) toggleRowAnimation(layer.id, rowKey);
          }}
        >
          <StopwatchIcon />
        </button>
        <button
          type="button"
          className="prow__gear"
          aria-label="Property menu"
          onClick={(e) => {
            e.stopPropagation();
            const rect = e.currentTarget.getBoundingClientRect();
            openPropertyMenu({
              rowKey,
              centerX: rect.left + rect.width / 2,
              top: rect.top,
              bottom: rect.bottom,
            });
          }}
        >
          <GearIcon />
        </button>
        {layer !== null && animated && keySel?.rowKey === rowKey && keySel.layerId === layer.id &&
        fields.some((f) => layer.animation[f]?.some((k) => Math.abs(k.time - keySel.time) < 1e-4)) ? (
          <KeyframeToolbar layer={layer} fields={fields} rowKey={rowKey} time={keySel.time} />
        ) : (
          <span className="prow__label">
            {label}
            {layer !== null && fields.some((f) => layer.expressions?.[f]) ? ' ƒ' : ''}
          </span>
        )}
        {children}
      </div>
      {animated && layer !== null ? <KeyframeLane layer={layer} fields={fields} rowKey={rowKey} /> : null}
      {menuOpen && layer !== null ? <PropertyMenu layerId={layer.id} rowKey={rowKey} /> : null}
    </>
  );
}
