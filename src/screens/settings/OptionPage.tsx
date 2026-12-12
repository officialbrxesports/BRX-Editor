import { SettingsHeader } from './SettingsHeader';
import type { Option } from './options';

interface OptionPageProps<T extends string> {
  title: string;
  options: Option<T>[];
  onSelect: (id: T) => void;
  onBack: () => void;
}

export function OptionPage<T extends string>({
  title,
  options,
  onSelect,
  onBack,
}: OptionPageProps<T>) {
  return (
    <div className="settings">
      <SettingsHeader compact title={title} onBack={onBack} />
      <div className="slist">
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            className="slist__item"
            onClick={() => onSelect(option.id)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}
