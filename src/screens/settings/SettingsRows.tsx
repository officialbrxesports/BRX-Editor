import type { ReactNode } from 'react';

interface ValueRowProps {
  label: string;
  value: string;
  plain?: boolean;
  onClick?: () => void;
}

export function ValueRow({ label, value, plain = false, onClick }: ValueRowProps) {
  return (
    <button type="button" className="srow" onClick={onClick}>
      <span className="srow__label">{label}</span>
      <span className={plain ? 'srow__value srow__value--plain' : 'srow__value'}>{value}</span>
    </button>
  );
}

interface ToggleRowProps {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}

export function ToggleRow({ label, checked, onChange }: ToggleRowProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      className="srow"
      onClick={() => onChange(!checked)}
    >
      <span className="srow__label">{label}</span>
      <span className={checked ? 'toggle toggle--on' : 'toggle'}>
        <span className="toggle__knob" />
      </span>
    </button>
  );
}

interface ActionRowProps {
  icon: ReactNode;
  label: string;
  onClick: () => void;
}

export function ActionRow({ icon, label, onClick }: ActionRowProps) {
  return (
    <button type="button" className="srow srow--action" onClick={onClick}>
      <span className="srow__icon">{icon}</span>
      <span className="srow__label">{label}</span>
    </button>
  );
}
