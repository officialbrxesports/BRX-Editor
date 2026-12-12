import { useEffect } from 'react';
import type { ReactNode } from 'react';
import './sheet.css';

interface BottomSheetProps {
  onClose: () => void;
  children: ReactNode;
}

export function BottomSheet({ onClose, children }: BottomSheetProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
}

interface SheetItemProps {
  icon: ReactNode;
  label: string;
  tone?: 'gray' | 'blue';
  onClick: () => void;
}

export function SheetItem({ icon, label, tone = 'gray', onClick }: SheetItemProps) {
  return (
    <button
      type="button"
      className={tone === 'blue' ? 'sheet__item sheet__item--blue' : 'sheet__item'}
      onClick={onClick}
    >
      <span className="sheet__icon">{icon}</span>
      <span>{label}</span>
    </button>
  );
}
