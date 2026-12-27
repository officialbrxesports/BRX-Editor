import '../screens/editor/curve.css';
import { useState } from 'react';
import { useBackHandler } from '../platform/useBackHandler';

interface Props {
  initial: string;
  onOk: (text: string) => void;
  onClose: () => void;
}

/** A white bar at the top with a text field and OK. */
export function LineDialog({ initial, onOk, onClose }: Props) {
  const [text, setText] = useState(initial);
  useBackHandler(() => {
    onClose();
    return true;
  });
  const submit = () => onOk(text.trim());
  return (
    <div className="dialog-backdrop line-top" onClick={onClose}>
      <div className="expr__dialog" role="dialog" onClick={(e) => e.stopPropagation()}>
        <input
          value={text}
          autoFocus
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && submit()}
        />
        <button type="button" onClick={submit}>OK</button>
      </div>
    </div>
  );
}
