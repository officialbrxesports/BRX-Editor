export interface ProjectItem {
  id: string;
  name: string;
  author?: string;
  tag?: string;
  /** CSS `background` value for the thumbnail (a gradient or a picture). */
  thumb: string;
  /** Last modified time (ms since epoch). */
  modified: number;
  /** Size in megabytes. */
  sizeMb: number;
}

const TEMPLATE_TIME = new Date(2026, 7, 11, 5, 47).getTime();

// TODO(next recording): MINI Mode templates are still fixed placeholder data (names from the
// screenshots); real template storage and "Load Template Code" are not recorded yet.
export const INITIAL_TEMPLATES: readonly ProjectItem[] = [
  {
    id: 't1',
    name: 'Filter',
    thumb: 'linear-gradient(180deg,#1b3b4a,#0b2230 60%,#06121c)',
    modified: TEMPLATE_TIME,
    sizeMb: 1.0,
  },
  {
    id: 't2',
    name: 'Motion Blur',
    thumb: 'linear-gradient(160deg,#c9d0d8,#8a96a6 60%,#e5d27a)',
    modified: TEMPLATE_TIME,
    sizeMb: 0.4,
  },
  {
    id: 't3',
    name: 'Smooth SlowMo',
    thumb: 'linear-gradient(160deg,#dfe5e5,#9fb0b0 55%,#8b1d2a)',
    modified: TEMPLATE_TIME,
    sizeMb: 0.4,
  },
  {
    id: 't4',
    name: 'Color Grading',
    thumb:
      'radial-gradient(circle at 50% 50%,#2a2a2a 0 45%,transparent 46%),conic-gradient(#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)',
    modified: TEMPLATE_TIME,
    sizeMb: 0.5,
  },
  {
    id: 't5',
    name: 'Leg Stretch',
    thumb: 'linear-gradient(160deg,#fafafa,#e2cfc6 60%,#a86a4a)',
    modified: TEMPLATE_TIME,
    sizeMb: 0.5,
  },
  {
    id: 't6',
    name: 'Glow',
    thumb: 'linear-gradient(180deg,#2b2f55,#c0402a 70%,#f2c14e)',
    modified: TEMPLATE_TIME,
    sizeMb: 0.5,
  },
  {
    id: 't7',
    name: 'Rainy',
    thumb: 'linear-gradient(160deg,#1f4a46,#0f2a2c 60%,#7a1f1f)',
    modified: TEMPLATE_TIME,
    sizeMb: 0.5,
  },
  {
    id: 't8',
    name: 'Particulate',
    thumb: 'linear-gradient(160deg,#6a7aa0,#3a2a40 55%,#b0202a)',
    modified: TEMPLATE_TIME,
    sizeMb: 0.5,
  },
];
