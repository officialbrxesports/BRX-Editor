import '../settings/settings.css';
import { useState } from 'react';
import type { ChangeEvent, KeyboardEvent } from 'react';
import { t } from '../../i18n';
import { useEditorStore } from '../../store/editorStore';
import type { SizeField } from '../../store/editorStore';

interface SizeDialogProps {
  field: SizeField;
}

// TODO(next recording): placeholder numeric input dialog (the real one was not recorded).
export function SizeDialog({ field }: SizeDialogProps) {
  const current = useEditorStore((s) => (field === 'width' ? s.project.width : s.project.height));
  const setResolutionValue = useEditorStore((s) => s.setResolutionValue);
  const close = useEditorStore((s) => s.closeSizeDialog);
  const [text, setText] = useState(String(current));

  const submit = () => {
    const value = Number.parseInt(text, 10);
    if (Number.isFinite(value)) setResolutionValue(field, value);
    close();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') submit();
    if (e.key === 'Escape') close();
  };

  return (
    <div className="dialog-backdrop" onClick={close}>
      <div className="dialog" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <h2 className="dialog__title">{t(field)}</h2>
        <input
          className="edialog__input"
          type="number"
          inputMode="numeric"
          min={1}
          value={text}
          autoFocus
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e: ChangeEvent<HTMLInputElement>) => setText(e.target.value)}
          onKeyDown={onKeyDown}
        />
        <div className="dialog__buttons">
          <button type="button" className="dialog__btn dialog__btn--cancel" onClick={close}>
            {t('cancel')}
          </button>
          <button type="button" className="dialog__btn dialog__btn--confirm" onClick={submit}>
            {t('confirm')}
          </button>
        </div>
      </div>
    </div>
  );
}
