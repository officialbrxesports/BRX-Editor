import { t } from '../../i18n';
import { importAvFromPicker, importImageFromPicker } from './importImage';

export function MediaPage() {
  const items = [
    ['mediaVideo', () => importAvFromPicker('video')],
    ['mediaImage', () => importImageFromPicker()],
    ['mediaExtract', () => importAvFromPicker('extract')],
    ['mediaLoadFile', () => importAvFromPicker('audio')],
  ] as const;
  return (
    <>
      {items.map(([key, run]) => (
        <button type="button" key={key} className="nitem" onClick={() => void run()}>
          <span>{t(key)}</span>
        </button>
      ))}
    </>
  );
}
