import '../settings/settings.css';
import './support.css';
import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { t } from '../../i18n';
import { ImageIcon } from '../../components/navIcons';
import { openExternal } from '../../platform/external';
import { useNavStore } from '../../store/navStore';
import { SettingsHeader } from '../settings/SettingsHeader';

// TODO(next recording): the reference shows Node Video's own address; replace this
// placeholder with the real BRX support address.
const SUPPORT_EMAIL = 'support@example.com';

export function SupportScreen() {
  const pop = useNavStore((s) => s.pop);
  const [text, setText] = useState('');
  const [email, setEmail] = useState('');
  const [image, setImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (image === null) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(image);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);

  const onImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.currentTarget;
    const file = input.files?.[0] ?? null;
    input.value = '';
    if (file) setImage(file);
  };

  const sendMail = () => {
    const trimmed = email.trim();
    const body = trimmed ? `${text}\n\n${trimmed}` : text;
    openExternal(
      `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('BRX Editor feedback')}&body=${encodeURIComponent(body)}`,
    );
  };

  return (
    <div className="settings">
      <SettingsHeader title={t('supportTitle')} onBack={pop} />

      <div className="support__body">
        <div className="support__box">
          <textarea
            className="support__text"
            placeholder={t('supportHint')}
            value={text}
            onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setText(e.target.value)}
          />
          <button
            type="button"
            className="support__img"
            aria-label="Attach image"
            onClick={() => fileRef.current?.click()}
          >
            {previewUrl !== null ? <img src={previewUrl} alt="" /> : <ImageIcon />}
          </button>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={onImageChange} />
        </div>

        <input
          className="support__email"
          type="email"
          placeholder={t('supportEmail')}
          value={email}
          onChange={(e: ChangeEvent<HTMLInputElement>) => setEmail(e.target.value)}
        />

        <div className="support__buttons">
          <button
            type="button"
            className="support__btn support__btn--faq"
            onClick={() => {
              // TODO(next recording): FAQ page/link is not shown in the references.
            }}
          >
            {t('faq')}
          </button>
          <button
            type="button"
            className="support__btn support__btn--submit"
            onClick={() => {
              // TODO(next recording): there is no feedback server; "Submit" does nothing yet.
            }}
          >
            {t('submit')}
          </button>
          <button type="button" className="support__btn support__btn--mail" onClick={sendMail}>
            {t('sendMail')}
          </button>
        </div>

        <div className="support__contact">{SUPPORT_EMAIL}</div>
      </div>
    </div>
  );
}
