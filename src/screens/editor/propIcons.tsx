interface IconProps {
  className?: string;
}

const stroke = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const;

export function ResetIcon({ className }: IconProps) {
  return (
    <svg {...stroke} className={className}>
      <path d="M4 12a8 8 0 0 1 13.5-5.8L20 8.5M20 4v4.5h-4.5M20 12a8 8 0 0 1-13.5 5.8L4 15.5M4 20v-4.5h4.5" />
    </svg>
  );
}

export function MusicIcon({ className }: IconProps) {
  return (
    <svg {...stroke} className={className}>
      <path d="M9 18V5l11-2v13" />
      <circle cx="6" cy="18" r="3" />
      <circle cx="17" cy="16" r="3" />
    </svg>
  );
}

export function WiggleIcon({ className }: IconProps) {
  return (
    <svg {...stroke} className={className}>
      <path d="M3 6l4 6-4 6M9 6l4 6-4 6M15 6l4 6-4 6" />
    </svg>
  );
}

export function CurveIcon({ className }: IconProps) {
  return (
    <svg {...stroke} className={className}>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M6 15c3 0 3-6 6-6s3 6 6 6" />
    </svg>
  );
}

export function CodeFileIcon({ className }: IconProps) {
  return (
    <svg {...stroke} className={className}>
      <path d="M6 3h8l4 4v14H6z" />
      <path d="M14 3v4h4M10 12l-2 2 2 2M14 12l2 2-2 2" />
    </svg>
  );
}

export function PlusCircleIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <circle cx="12" cy="12" r="11" fill="currentColor" />
      <path d="M12 6v12M6 12h12" stroke="#111" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function MinusCircleIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <circle cx="12" cy="12" r="11" fill="currentColor" />
      <path d="M6 12h12" stroke="#111" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
