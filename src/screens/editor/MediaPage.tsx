import { t } from '../../i18n';
import { importImageFromPicker } from './importImage';

function noop(): void {
  // TODO(next recording): Video and Audio import.
}

// TODO(next recording): the contents of New Layer > Media were not recorded. Assumed
// entries: Image (works), Video and Audio (placeholders).
export function MediaPage() {
  return (
    <>
      <button
        type="button"
        className="nitem"
        onClick={() => {
          void importImageFromPicker();
        }}
      >
        <span>{t('mediaImage')}</span>
      </button>
      <button type="button" className="nitem" onClick={noop}>
        <span>{t('mediaVideo')}</span>
      </button>
      <button type="button" className="nitem" onClick={noop}>
        <span>{t('mediaAudio')}</span>
      </button>
    </>
  );
}
