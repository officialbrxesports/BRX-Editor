import '../settings/settings.css';
import { useState } from 'react';
import { t } from '../../i18n';
import { useBackHandler } from '../../platform/useBackHandler';

interface Props {
  title: string;
  initial: string;
  onOk: (value: string) => void;
  onClose: () => void;
}

/** A single-line dialog (rename, stretch). */
export function ValuePrompt({ title, initial, onOk, onClose }: Props) {
  const [text, setText] = useState(initial);
  useBackHandler(() => {
    onClose();
    return true;
  });
  const submit = () => {
    onOk(text.trim());
    onClose();
  };
  return (
    <div className="dialog-backdrop" onClick={onClose} onPointerDown={(e) => e.stopPropagation()}>
      <div className="dialog" role="dialog" onClick={(e) => e.stopPropagation()}>
        <h2 className="dialog__title">{title}</h2>
        <input
          className="edialog__input"
          value={text}
          autoFocus
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && submit()}
        />
        <div className="dialog__buttons">
          <button type="button" className="dialog__btn dialog__btn--cancel" onClick={onClose}>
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
