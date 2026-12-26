interface Props {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  text?: string;
  onChange: (value: number) => void;
  onCommit?: () => void;
}

export function Slider({ label, value, min, max, step, text, onChange, onCommit }: Props) {
  return (
    <label className="bslider">
      <span>{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        onPointerUp={onCommit}
        onKeyUp={onCommit}
      />
      {text === undefined ? null : <b>{text}</b>}
    </label>
  );
}
