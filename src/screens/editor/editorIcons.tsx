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

const fill = {
  viewBox: '0 0 24 24',
  fill: 'currentColor',
  'aria-hidden': true,
} as const;

export function HomeIcon({ className }: IconProps) {
  return (
    <svg {...stroke} className={className}>
      <path d="M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10" />
    </svg>
  );
}

export function UndoIcon({ className }: IconProps) {
  return (
    <svg {...stroke} className={className}>
      <path d="M9 14L4 9l5-5" />
      <path d="M4 9h10a6 6 0 0 1 0 12h-4" />
    </svg>
  );
}

export function RedoIcon({ className }: IconProps) {
  return (
    <svg {...stroke} className={className}>
      <path d="M15 14l5-5-5-5" />
      <path d="M20 9H10a6 6 0 0 0 0 12h4" />
    </svg>
  );
}

export function HierarchyIcon({ className }: IconProps) {
  return (
    <svg {...fill} className={className}>
      <rect x="9" y="2" width="6" height="5" />
      <rect x="1" y="16" width="6" height="5" />
      <rect x="9" y="16" width="6" height="5" />
      <rect x="17" y="16" width="6" height="5" />
      <path d="M12 7v5M4 12h16M4 12v4M12 12v4M20 12v4" stroke="currentColor" strokeWidth="2" fill="none" />
    </svg>
  );
}

export function ListSquareIcon({ className }: IconProps) {
  return (
    <svg {...stroke} className={className}>
      <rect x="4" y="3" width="16" height="18" rx="2" />
      <path d="M8 8h8M8 12h8M8 16h5" />
    </svg>
  );
}

export function ChevronDownIcon({ className }: IconProps) {
  return (
    <svg {...stroke} className={className}>
      <path d="M5 9l7 7 7-7" />
    </svg>
  );
}

export function PrevKeyIcon({ className }: IconProps) {
  return (
    <svg {...fill} className={className}>
      <path d="M15 4v16L4 12z" />
      <rect x="17" y="4" width="3" height="16" />
    </svg>
  );
}

export function PrevFrameIcon({ className }: IconProps) {
  return (
    <svg {...fill} className={className}>
      <rect x="4" y="4" width="3" height="16" />
      <path d="M20 4v16L9 12z" />
    </svg>
  );
}

export function PlayIcon({ className }: IconProps) {
  return (
    <svg {...fill} className={className}>
      <path d="M6 3l15 9-15 9z" />
    </svg>
  );
}

export function NextFrameIcon({ className }: IconProps) {
  return (
    <svg {...fill} className={className}>
      <path d="M4 4l11 8-11 8z" />
      <rect x="17" y="4" width="3" height="16" />
    </svg>
  );
}

export function NextKeyIcon({ className }: IconProps) {
  return (
    <svg {...fill} className={className}>
      <rect x="4" y="4" width="3" height="16" />
      <path d="M9 4l11 8-11 8z" />
    </svg>
  );
}

export function BookmarkIcon({ className }: IconProps) {
  return (
    <svg {...stroke} className={className}>
      <path d="M6 3h12v18l-6-5-6 5z" />
      <path d="M10 7l2 2 2-2" />
    </svg>
  );
}

export function HelpIcon({ className }: IconProps) {
  return (
    <svg {...stroke} className={className}>
      <circle cx="12" cy="12" r="10" />
      <path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 1-1 1.7" />
      <circle cx="12" cy="17" r="0.6" fill="currentColor" />
    </svg>
  );
}

export function SwapIcon({ className }: IconProps) {
  return (
    <svg {...stroke} className={className}>
      <path d="M4 8h16M16 4l4 4-4 4M20 16H4M8 12l-4 4 4 4" />
    </svg>
  );
}

export function CameraBoxIcon({ className }: IconProps) {
  return (
    <svg {...stroke} className={className}>
      <rect x="2" y="8" width="13" height="11" rx="1" />
      <path d="M15 12l6-3v9l-6-3" />
      <circle cx="6" cy="5" r="2" />
      <circle cx="11" cy="5" r="2" />
    </svg>
  );
}

export function TriangleRightIcon({ className }: IconProps) {
  return (
    <svg {...fill} className={className}>
      <path d="M7 4l13 8-13 8z" />
    </svg>
  );
}
