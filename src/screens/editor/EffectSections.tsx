import { useEffect, useRef, useState } from 'react';
import { t } from '../../i18n';
import { fxField, patchFx, valueOf } from '../../engine/fx';
import type { Effect } from '../../engine/fx';
import { defOf } from '../../engine/fxCatalog';
import type { Layer } from '../../engine/layers';
import { canPaste, copyEffects, pasteEffects, registerEffects, removeEffect, useNewProperty } from '../../store/fxStore';
import { useFold, useInspectorUi } from '../../store/inspectorUiStore';
import { editLayer } from '../../store/layerEdit';
import { DragValue } from './DragValue';
import { MenuLinesIcon } from './layerIcons';
import { PropRow } from './PropRow';

function EffectSection({ layer, effect, index }: { layer: Layer; effect: Effect; index: number }) {
  const def = defOf(effect.type);
  const [open, toggle] = useFold(`fx:${effect.id}`);
  const [menu, setMenu] = useState(false);
  const ref = useRef<HTMLElement>(null);
  const added = useNewProperty((s) => s.added);
  useEffect(() => {
    if (added !== effect.id) return;
    ref.current?.scrollIntoView({ block: 'start' });
    useNewProperty.setState({ added: null });
  }, [added, effect.id]);
  if (!def) return null;

  const list = layer.effects ?? [];
  const move = (to: number) => {
    const next = [...list];
    next.splice(to, 0, ...next.splice(index, 1));
    editLayer('Move Effect', layer.id, { effects: next });
  };
  const items: [string, (() => void) | null][] = [
    [t('menuReset'), () => editLayer('Reset Effect', layer.id, { effects: list.map((e) => (e.id === effect.id ? { ...e, values: {} } : e)) })],
    [t('delete'), () => removeEffect(layer, effect.id)],
    [t('menuPreset'), null],
    [t('menuMoveUp'), index > 0 ? () => move(index - 1) : null],
    [t('menuMoveDown'), index < list.length - 1 ? () => move(index + 1) : null],
    [t('menuCopy'), () => copyEffects(layer, effect.id)],
    [t('menuCopyAll'), () => copyEffects(layer)],
    [t('menuPaste'), canPaste() ? () => pasteEffects(layer) : null],
  ];
  const flip = () =>
    editLayer('Effect', layer.id, { effects: list.map((e) => (e.id === effect.id ? { ...e, enabled: !e.enabled } : e)) });

  return (
    <section className="lsect" ref={ref}>
      <div className="lsect__head" onClick={toggle}>
        <button
          type="button"
          role="checkbox"
          aria-checked={effect.enabled}
          className={effect.enabled ? 'mbhead__box mbhead__box--on' : 'mbhead__box'}
          onClick={(e) => {
            e.stopPropagation();
            flip();
          }}
        >
          {effect.enabled ? 'âœ“' : ''}
        </button>
        <span className="lsect__title">{`${def.name} (${effect.enabled ? t('on') : t('off')})`}</span>
        <button
          type="button"
          className="lsect__btn lsect__menu"
          aria-label={`${def.name} menu`}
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
          {def.numbers.map((p) => (
            <PropRow key={p.key} rowKey={fxField(effect.id, p.key)} label={p.label}>
              <DragValue layerId={layer.id} field={fxField(effect.id, p.key)} rowKey={fxField(effect.id, p.key)} />
            </PropRow>
          ))}
          {def.colors?.map(([key, label]) => (
            <PropRow key={key} rowKey="textStatic" label={label}>
              <button
                type="button"
                className="cbar"
                aria-label={label}
                style={{ background: String(valueOf(effect, key)) }}
                onClick={() => useInspectorUi.getState().setTextPage({ layerId: layer.id, page: `fxcolor.${effect.id}.${key}` })}
              />
            </PropRow>
          ))}
          {def.choices?.map(([key, label, options]) => {
            const value = String(valueOf(effect, key));
            // A tap steps to the next choice.
            const next = options[(options.indexOf(value) + 1) % options.length];
            return (
              <PropRow
                key={key}
                rowKey="textStatic"
                label={label}
                onClick={() => editLayer('Effect', layer.id, patchFx(layer, effect.id, { [key]: next }))}
              >
                <span className="prow__value">{value}</span>
              </PropRow>
            );
          })}
        </>
      ) : null}
    </section>
  );
}

/** The effects below the layer's own sections, then the "+" bar. */
export function EffectSections({ layer }: { layer: Layer }) {
  registerEffects(layer.effects ?? []);
  return (
    <>
      {(layer.effects ?? []).map((effect, index) => (
        <EffectSection key={effect.id} layer={layer} effect={effect} index={index} />
      ))}
      <button type="button" className="export" aria-label="New property" onClick={() => useNewProperty.setState({ page: 'root' })}>
        +
      </button>
    </>
  );
}