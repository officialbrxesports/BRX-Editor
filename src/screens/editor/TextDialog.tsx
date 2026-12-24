import '../settings/settings.css';
import { useState } from 'react';
import { t } from '../../i18n';
import { textOf } from '../../engine/textProps';
import { useBackHandler } from '../../platform/useBackHandler';
import { useEditorStore } from '../../store/editorStore';
import { useInspectorUi } from '../../store/inspectorUiStore';
import { setTextProps } from '../../store/textActions';

function Form({ id, initial }: { id: string; initial: string }) {
  const [text, setText] = useState(initial);
  const close = () => useInspectorUi.getState().setTextEdit(null);
  useBackHandler(() => {
    close();
    return true;
  });
  return (
    <div className="dialog-backdrop" onClick={close}>
      <div className="dialog" role="dialog" onClick={(e) => e.stopPropagation()}>
        <textarea
          className="edialog__input"
          rows={4}
          value={text}
          autoFocus
          onChange={(e) => setText(e.target.value)}
        />
        <div className="dialog__buttons">
          <button type="button" className="dialog__btn dialog__btn--cancel" onClick={close}>
            {t('cancel')}
          </button>
          <button
            type="button"
            className="dialog__btn dialog__btn--confirm"
            onClick={() => {
              if (text !== initial) setTextProps(id, { text });
              close();
            }}
          >
            OK
          </button>
        </div>
      </div>
    </div>
  );
}

export function TextDialog() {
  const id = useInspectorUi((s) => s.textEditId);
  const layer = useEditorStore((s) => s.project.layers.find((l) => l.id === id));
  return layer ? <Form key={layer.id} id={layer.id} initial={textOf(layer).text} /> : null;
}
