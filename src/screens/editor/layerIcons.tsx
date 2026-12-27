import { FolderIcon } from '../../components/icons';
import { ImageIcon } from '../../components/navIcons';
import type { LayerKind } from '../../engine/layers';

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

export function ChevronRightIcon({ className }: IconProps) {
  return (
    <svg {...stroke} className={className}>
      <path d="M9 4l8 8-8 8" />
    </svg>
  );
}

export function EyeIcon({ className }: IconProps) {
  return (
    <svg {...stroke} className={className}>
      <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

export function EyeOffIcon({ className }: IconProps) {
  return (
    <svg {...stroke} className={className}>
      <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
      <path d="M3 3l18 18" />
    </svg>
  );
}

export function CircleIcon({ className }: IconProps) {
  return (
    <svg {...stroke} className={className}>
      <circle cx="12" cy="12" r="8" />
    </svg>
  );
}

export function MenuLinesIcon({ className }: IconProps) {
  return (
    <svg {...stroke} strokeWidth={2.5} className={className}>
      <path d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  );
}

export function TextIcon({ className }: IconProps) {
  return (
    <svg {...stroke} className={className}>
      <path d="M5 5h14M12 5v14M9 19h6" />
    </svg>
  );
}

export function AdjustIcon({ className }: IconProps) {
  return (
    <svg {...stroke} className={className}>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" />
    </svg>
  );
}

export function StopwatchIcon({ className }: IconProps) {
  return (
    <svg {...stroke} className={className}>
      <circle cx="12" cy="14" r="7" />
      <path d="M12 14v-4M10 3h4M12 3v4" />
    </svg>
  );
}

export function LinkIcon({ className }: IconProps) {
  return (
    <svg {...stroke} className={className}>
      <path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1" />
    </svg>
  );
}

export function WarnIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path d="M12 2 1 21h22z" fill="#2fe02f" />
      <rect x="11" y="9" width="2" height="6" fill="#111" />
      <rect x="11" y="16.5" width="2" height="2" fill="#111" />
    </svg>
  );
}

export function YellowWarnIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path d="M12 2 1 21h22z" fill="#ffee00" />
      <rect x="11" y="9" width="2" height="6" fill="#111" />
      <rect x="11" y="16.5" width="2" height="2" fill="#111" />
    </svg>
  );
}

export function MoveIcon({ className }: IconProps) {
  return (
    <svg {...stroke} className={className}>
      <path d="M12 2v20M2 12h20M12 2l-3 3M12 2l3 3M12 22l-3-3M12 22l3-3M2 12l3-3M2 12l3 3M22 12l-3-3M22 12l-3 3" />
    </svg>
  );
}

export function CubeIcon({ className }: IconProps) {
  return (
    <svg {...stroke} className={className}>
      <path d="M12 2l9 5v10l-9 5-9-5V7zM12 12l9-5M12 12v10M12 12L3 7" />
    </svg>
  );
}

export function ZoomPlusIcon({ className }: IconProps) {
  return (
    <svg {...stroke} className={className}>
      <circle cx="11" cy="11" r="7" />
      <path d="M16 16l5 5M11 8v6M8 11h6" />
    </svg>
  );
}

export function PresetIcon({ className }: IconProps) {
  return (
    <svg {...stroke} className={className}>
      <path d="M6 3h8l4 4v14H6z" />
      <path d="M14 3v4h4M12 11v6M9 14h6" />
    </svg>
  );
}

export function WandIcon({ className }: IconProps) {
  return (
    <svg {...stroke} className={className}>
      <path d="M4 20L16 8M14 4l1 2 2 1-2 1-1 2-1-2-2-1 2-1zM19 12l.7 1.3L21 14l-1.3.7L19 16l-.7-1.3L17 14l1.3-.7z" />
    </svg>
  );
}

interface LayerTypeIconProps {
  kind: LayerKind;
  className?: string;
}

// TODO(next recording): only the "T" (text) and image icons were seen; the others are approximations.
export function LayerTypeIcon({ kind, className }: LayerTypeIconProps) {
  switch (kind) {
    case 'text':
    case 'text3d':
      return <TextIcon className={className} />;
    case 'group':
      return <FolderIcon className={className} />;
    case 'shape':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="9" cy="9" r="6" />
          <path d="M11 11h10v10H11z" />
        </svg>
      );
    case 'adjustment':
      return <AdjustIcon className={className} />;
    case 'image':
      return <ImageIcon className={className} />;
    case 'fill':
      return <svg {...fill} className={className} />;
  }
}
