import { EditorPropRow } from './EditorPropRow';
import './curve.css';
import './keyframes.css';
import '../settings/settings.css';
import { useState } from 'react';
import { t } from '../../i18n';
import { evaluateLayer } from '../../engine/animation';
import { runExpression } from '../../engine/expression';
import { readField } from '../../engine/layerFields';
import { ROW_DEFS } from '../../engine/propertyRows';
import { useBackHandler } from '../../platform/useBackHandler';
import { recordCommand, useEditorStore } from '../../store/editorStore';
import { useInspectorUi } from '../../store/inspectorUiStore';
import { useTimeStore } from '../../store/timeStore';
import { KeyframeLane } from './KeyframeLane';
import { UndoRedo } from './UndoRedo';

const EXAMPLES = [
  'value * (1 + 0.1 * sin(time * 6))',
  'value + 20 * sin(time * 4)',
  'lerp(0, value, clamp(time - start, 0, 1))',
  'time < start + 1 ? 0 : value',
];

function save(layerId: string, rowKey: string, lines: string[]): void {
  const layer = useEditorStore.getState().project.layers.find((l) => l.id === layerId);
  if (!layer) return;
  const before = layer.expressions;
  const after = { ...before };
  for (const field of ROW_DEFS[rowKey].fields) {
    if (lines.length > 0) after[field] = lines;
    else delete after[field];
  }
  const set = (expressions: typeof before): void =>
    useEditorStore.setState((s) => ({
      project: {
        ...s.project,
        layers: s.project.layers.map((l) => (l.id === layerId ? { ...l, expressions } : l)),
      },
    }));
  recordCommand('Expression', () => set(after), () => set(before));
}

export function ExpressionPanel({ layerId, rowKey }: { layerId: string; rowKey: string }) {
  const frac = useEditorStore((s) => s.inspectorFrac);
  const layer = useEditorStore((s) => s.project.layers.find((l) => l.id === layerId));
  const time = useTimeStore((s) => s.time);
  const [edit, setEdit] = useState<{ index: number; text: string } | null>(null);
  const [doc, setDoc] = useState(false);
  const close = () => useInspectorUi.getState().setCurveRow(null);
  useBackHandler(() => {
    if (edit) setEdit(null);
    else close();
    return true;
  });
  if (!layer) return null;

  const fields = ROW_DEFS[rowKey].fields;
  const lines = layer.expressions?.[fields[0]] ?? [];
  const shown = evaluateLayer(layer, time);
  const value = readField(shown, fields[0]);
  const { start, duration } = layer;
  const { errorLine } = runExpression(lines, { time, value, start, duration });

  const submit = () => {
    if (!edit) return;
    const next = [...lines];
    if (edit.text.trim() === '') next.splice(edit.index, 1);
    else next[edit.index] = edit.text;
    save(layerId, rowKey, next);
    setEdit(null);
  };

  return (
    <aside className="inspector" style={{ width: `${frac * 100}%` }}>
      <header className="curve__header">
        <button type="button" className="curve__back" onClick={close}>←</button>
        <h2 className="curve__title">{t('expressionEditor')}</h2>
        <UndoRedo className="inspector__ur" />
      </header>
      <div className="expr">
        <EditorPropRow layer={layer} fields={fields} rowKey={rowKey} expr />
        <KeyframeLane layer={layer} fields={fields} rowKey={rowKey} />
        {[...lines, ''].map((line, index) => (
          <div key={index}>
            <button type="button" className="expr__line" onClick={() => setEdit({ index, text: line })}>
              <b>{index + 1}</b>
              <span>{line || (lines.length === 0 ? t('exprEmpty') : '')}</span>
            </button>
            {index === errorLine ? <p className="expr__error">{t('exprError')}</p> : null}
          </div>
        ))}
        <button type="button" className="expr__link" onClick={() => setDoc(!doc)}>{t('exprDoc')}</button>
        {doc ? (
          <pre className="expr__doc">{'time value start duration\nsin cos tan abs min max sqrt pow\nfloor ceil round clamp(x,a,b) lerp(a,b,t)\n+ - * / % ^ ( ) == != < > <= >= a?b:c\nname = expression'}</pre>
        ) : null}
        <h3 className="expr__examples">{t('exprExamples')}</h3>
        {EXAMPLES.map((example) => (
          <button
            type="button"
            key={example}
            className="expr__link"
            onClick={() => save(layerId, rowKey, [example])}
          >
            {example}
          </button>
        ))}
      </div>
      {edit ? (
        <div className="dialog-backdrop" onClick={() => setEdit(null)}>
          <div className="expr__dialog" onClick={(e) => e.stopPropagation()}>
            <input
              value={edit.text}
              autoFocus
              autoCapitalize="off"
              spellCheck={false}
              onChange={(e) => setEdit({ index: edit.index, text: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === 'Enter') submit();
              }}
            />
            <button type="button" onClick={submit}>OK</button>
          </div>
        </div>
      ) : null}
    </aside>
  );
}
