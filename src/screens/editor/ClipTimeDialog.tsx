import '../settings/settings.css';
import { useState } from 'react';
import { t } from '../../i18n';
import { formatTimecode } from '../../engine/timecode';
import type { Layer } from '../../engine/layers';
import { useBackHandler } from '../../platform/useBackHandler';
import { recordCommand, useEditorStore } from '../../store/editorStore';

export type ClipTimeKey = 'start' | 'duration';

interface Props {
  layer: Layer;
  field: ClipTimeKey;
  onClose: () => void;
}

export function ClipTimeDialog({ layer, field, onClose }: Props) {
  const fps = useEditorStore((s) => s.project.fps);
  const [text, setText] = useState(formatTimecode(layer[field], fps));
  useBackHandler(() => {
    onClose();
    return true;
  });

  const submit = () => {
    const full = /^(\d+):(\d+):(\d+):(\d+)$/.exec(text.trim());
    // A plain number is a frame count.
    const m = /^\d+$/.test(text.trim()) ? ['', '0', '0', '0', text.trim()] : full;
    if (m) {
      const seconds = Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) + Number(m[4]) / fps;
      const value = field === 'duration' ? Math.max(1 / fps, seconds) : seconds;
      const set = (v: number): void =>
        useEditorStore.setState((s) => ({
          project: {
            ...s.project,
            layers: s.project.layers.map((l) => (l.id === layer.id ? { ...l, [field]: v } : l)),
          },
        }));
      const before = layer[field];
      if (value !== before) recordCommand('Clip Timing', () => set(value), () => set(before));
    }
    onClose();
  };

  return (
    <div className="dialog-backdrop" onClick={onClose}>
      <div className="dialog" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <h2 className="dialog__title">{t(field === 'start' ? 'clipStart' : 'clipDuration')}</h2>
        <input
          className="edialog__input"
          value={text}
          autoFocus
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') submit();
          }}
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
