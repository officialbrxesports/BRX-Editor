const base = {
  viewBox: '0 0 24 24',
  width: 20,
  height: 20,
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
};

export const ClockIcon = () => (
  <svg {...base}><circle cx="12" cy="12" r="8" /><path d="M12 7v5l3 2" /></svg>
);
export const ScissorsIcon = () => (
  <svg {...base}>
    <circle cx="6" cy="7" r="3" /><circle cx="6" cy="17" r="3" /><path d="M8.5 8.5L20 18M8.5 15.5L20 6" />
  </svg>
);
export const MoreIcon = () => (
  <svg {...base} strokeWidth={3} strokeLinecap="round"><path d="M6 12h.01M12 12h.01M18 12h.01" /></svg>
);
export const CopyIcon = () => (
  <svg {...base}><path d="M9 9h11v11H9zM5 15H4V4h11v1" /></svg>
);
export const TrashIcon = () => (
  <svg {...base}><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /></svg>
);
