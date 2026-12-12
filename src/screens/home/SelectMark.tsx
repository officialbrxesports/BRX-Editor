import { CheckIcon } from '../../components/icons';

interface SelectMarkProps {
  on: boolean;
  inline?: boolean;
}

export function SelectMark({ on, inline = false }: SelectMarkProps) {
  const base = inline ? 'mark mark--inline' : 'mark';
  return (
    <span className={on ? `${base} mark--on` : base}>
      {on ? <CheckIcon className="mark__check" /> : null}
    </span>
  );
}
