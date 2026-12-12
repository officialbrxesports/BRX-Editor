interface IconProps {
  className?: string;
}

const common = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const;

const filled = {
  viewBox: '0 0 24 24',
  fill: 'currentColor',
  'aria-hidden': true,
} as const;

export function PlusIcon({ className }: IconProps) {
  return (
    <svg {...common} className={className}>
      <path d="M12 3v18M3 12h18" />
    </svg>
  );
}

export function ImportIcon({ className }: IconProps) {
  return (
    <svg {...common} className={className}>
      <path d="M12 3v12M7 10l5 5 5-5M4 20h16" />
    </svg>
  );
}

export function GridIcon({ className }: IconProps) {
  return (
    <svg {...filled} className={className}>
      <rect x="2" y="2" width="9" height="9" />
      <rect x="13" y="2" width="9" height="9" />
      <rect x="2" y="13" width="9" height="9" />
      <rect x="13" y="13" width="9" height="9" />
    </svg>
  );
}

export function ListIcon({ className }: IconProps) {
  return (
    <svg {...filled} className={className}>
      <rect x="2" y="3" width="4" height="4" />
      <rect x="2" y="10" width="4" height="4" />
      <rect x="2" y="17" width="4" height="4" />
      <rect x="9" y="4" width="13" height="2" />
      <rect x="9" y="11" width="13" height="2" />
      <rect x="9" y="18" width="13" height="2" />
    </svg>
  );
}

export function ArrowDownIcon({ className }: IconProps) {
  return (
    <svg {...common} className={className}>
      <path d="M12 3v17M5 13l7 7 7-7" />
    </svg>
  );
}

export function GearIcon({ className }: IconProps) {
  return (
    <svg {...filled} className={className}>
      <path d="M19.4 13a7.6 7.6 0 0 0 0-2l2.1-1.6a.5.5 0 0 0 .1-.6l-2-3.5a.5.5 0 0 0-.6-.2l-2.5 1a7.4 7.4 0 0 0-1.7-1l-.4-2.6a.5.5 0 0 0-.5-.4h-4a.5.5 0 0 0-.5.4l-.4 2.6a7.4 7.4 0 0 0-1.7 1l-2.5-1a.5.5 0 0 0-.6.2l-2 3.5a.5.5 0 0 0 .1.6L4.6 11a7.6 7.6 0 0 0 0 2l-2.1 1.6a.5.5 0 0 0-.1.6l2 3.5c.1.2.4.3.6.2l2.5-1c.5.4 1.1.7 1.7 1l.4 2.6c0 .2.3.4.5.4h4c.3 0 .5-.2.5-.4l.4-2.6c.6-.3 1.2-.6 1.7-1l2.5 1c.2.1.5 0 .6-.2l2-3.5a.5.5 0 0 0-.1-.6L19.4 13ZM12 15.5A3.5 3.5 0 1 1 12 8.5a3.5 3.5 0 0 1 0 7Z" />
    </svg>
  );
}

export function ClipboardIcon({ className }: IconProps) {
  return (
    <svg {...filled} className={className}>
      <path d="M9 2a1 1 0 0 0-1 1v1H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2V3a1 1 0 0 0-1-1H9Zm1 2h4v2h-4V4ZM8 11h8v2H8v-2Zm0 4h8v2H8v-2Z" />
    </svg>
  );
}

export function DiamondIcon({ className }: IconProps) {
  return (
    <svg {...filled} className={className}>
      <path d="M6 3h12l4 6-10 12L2 9l4-6Zm1.2 2L4.8 8.6h3.4L9.6 5H7.2Zm4.8 0-1.6 3.6h3.2L12 5Zm2.4 0 1.4 3.6h3.4L16.8 5h-2.4ZM5.2 10.6 12 18.7l-2-8.1H5.2Zm6.9 0 2 8.1 6.7-8.1h-8.7Z" />
    </svg>
  );
}

export function FolderIcon({ className }: IconProps) {
  return (
    <svg {...filled} className={className}>
      <path d="M2 5a1 1 0 0 1 1-1h6l2 2h10a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V5Z" />
    </svg>
  );
}

export function ClapperIcon({ className }: IconProps) {
  return (
    <svg {...common} className={className}>
      <path d="M3 9h18v11H3zM3 9l3-5h4L7 9M10 9l3-5h4l-3 5M17 9l3-5M10 13l5 3-5 3z" />
    </svg>
  );
}

export function CopyrightIcon({ className }: IconProps) {
  return (
    <svg {...common} className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="M15 9.5a3.5 3.5 0 1 0 0 5" />
    </svg>
  );
}

export function ExportIcon({ className }: IconProps) {
  return (
    <svg {...common} className={className}>
      <path d="M12 15V3M7 8l5-5 5 5M4 14v6h16v-6" />
    </svg>
  );
}

export function ZipIcon({ className }: IconProps) {
  return (
    <svg {...common} className={className}>
      <path d="M6 3h8l4 4v14H6zM14 3v4h4M10 12h4M10 15h4" />
    </svg>
  );
}

export function ReplaceIcon({ className }: IconProps) {
  return (
    <svg {...common} className={className}>
      <path d="M4 8h14l-4-4M20 16H6l4 4" />
    </svg>
  );
}

export function TrashIcon({ className }: IconProps) {
  return (
    <svg {...common} className={className}>
      <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" />
    </svg>
  );
}

export function DuplicateIcon({ className }: IconProps) {
  return (
    <svg {...common} className={className}>
      <path d="M8 8V3h10l3 3v11h-5M3 8h13v13H3z" />
    </svg>
  );
}

export function PencilIcon({ className }: IconProps) {
  return (
    <svg {...common} className={className}>
      <path d="M4 20l1-5L16 4l4 4L9 19l-5 1ZM14 6l4 4" />
    </svg>
  );
}

export function CheckIcon({ className }: IconProps) {
  return (
    <svg {...common} className={className}>
      <path d="M5 12l5 5 9-10" />
    </svg>
  );
}

export function DotsIcon({ className }: IconProps) {
  return (
    <svg {...filled} className={className}>
      <circle cx="4" cy="12" r="2" />
      <circle cx="12" cy="12" r="2" />
      <circle cx="20" cy="12" r="2" />
    </svg>
  );
}

export function ChickIcon({ className }: IconProps) {
  return (
    <svg {...filled} className={className}>
      <circle cx="12" cy="8" r="4" />
      <path d="M3 21c0-5 3-8 9-8s9 3 9 8z" />
    </svg>
  );
}
