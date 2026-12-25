import { t } from '../../i18n';
import { ChevronLeftIcon } from '../../components/navIcons';
import { useEditorStore } from '../../store/editorStore';
import type { PickerId } from '../../store/editorStore';
import { getPickerConfig } from './pickers';
import type { PickerOption } from './pickers';

interface PickerPageProps {
  title: string;
  options: PickerOption[];
  onSelect: (optionId: string) => void;
  onBack: () => void;
  /** Warning shown above the list. */
  note?: string;
}

/** Full-height page over the left column (Inspector, ruler and transport), like the reference. */
export function PickerPage({ title, options, onSelect, onBack, note }: PickerPageProps) {
  const frac = useEditorStore((s) => s.inspectorFrac);

  return (
    <div className="picker" style={{ width: `${frac * 100}%` }}>
      <header className="picker__header">
        <button type="button" className="picker__back" aria-label={t('back')} onClick={onBack}>
          <ChevronLeftIcon />
        </button>
        <h2 className="picker__title">{title}</h2>
      </header>
      <div className="picker__list">
        {note ? <p className="picker__note">⚠ {note}</p> : null}
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            className="picker__item"
            onClick={() => onSelect(option.id)}
          >
            {option.thumb ? (
              <span className="picker__thumb">
                {option.thumb.url !== null ? (
                  <img src={option.thumb.url} alt="" />
                ) : option.thumb.fillId !== null ? (
                  <span className={`fthumb fthumb--${option.thumb.fillId}`} />
                ) : null}
              </span>
            ) : null}
            <span>{option.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

interface ActivePickerProps {
  id: PickerId;
}

export function ActivePicker({ id }: ActivePickerProps) {
  const closePicker = useEditorStore((s) => s.closePicker);
  const config = getPickerConfig(id);

  return (
    <PickerPage
      title={t(config.titleKey)}
      options={config.options}
      onBack={closePicker}
      onSelect={(optionId) => {
        config.apply(optionId);
        closePicker();
      }}
    />
  );
}
