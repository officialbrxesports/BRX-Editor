const base = { viewBox: '0 0 24 24', width: 20, height: 20, fill: 'none', stroke: 'currentColor', strokeWidth: 2 };

export const PauseIcon = () => (
  <svg {...base}><path d="M8 5v14M16 5v14" strokeWidth="4" /></svg>
);
export const CopyIcon = () => (
  <svg {...base}><path d="M9 9h11v11H9zM5 15H4V4h11v1" /></svg>
);
export const TrashIcon = () => (
  <svg {...base}><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /></svg>
);
