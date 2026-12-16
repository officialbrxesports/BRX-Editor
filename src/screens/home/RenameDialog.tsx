import '../settings/settings.css';
import '../../components/export.css';
import { useState } from 'react';
import type { KeyboardEvent } from 'react';
import { t } from '../../i18n';
import { useBackHandler } from '../../platform/useBackHandler';
import { useLibraryStore } from '../../store/libraryStore';

interface RenameFormProps {
  initial: string;
}

// TODO(next recording): the real Rename dialog was not recorded; this is a simple stand-in.
function RenameForm({ initial }: RenameFormProps) {
  const cancel = useLibraryStore((s) => s.cancelRename);
  const confirm = useLibraryStore((s) => s.confirmRename);
  const [text, setText] = useState(initial);

  useBackHandler(() => {
    cancel();
    return true;
  });

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') confirm(text);
    if (e.key === 'Escape') cancel();
  };

  return (
    <div className="dialog-backdrop" onClick={cancel}>
      <div className="dialog" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <h2 className="dialog__title">{t('rename')}</h2>
        <input
          className="rdialog__input"
          type="text"
          value={text}
          autoFocus
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKeyDown}
        />
        <div className="dialog__buttons">
          <button type="button" className="dialog__btn dialog__btn--cancel" onClick={cancel}>
            {t('cancel')}
          </button>
          <button
            type="button"
            className="dialog__btn dialog__btn--confirm"
            onClick={() => confirm(text)}
          >
            {t('confirm')}
          </button>
        </div>
      </div>
    </div>
  );
}

export function RenameDialog() {
  const renaming = useLibraryStore((s) => s.renaming);
  if (renaming === null) return null;
  return <RenameForm key={renaming.id} initial={renaming.name} />;
}
