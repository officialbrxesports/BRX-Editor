export interface ProjectItem {
  id: string;
  name: string;
  /** CSS background used as a placeholder thumbnail. */
  thumb: string;
  /** Last modified time (ms since epoch). */
  modified: number;
  /** Size in megabytes. */
  sizeMb: number;
}

// TODO(next recording): placeholder data. Names, and dates/sizes of BRX and the
// two dated "Untitled" items, come from the reference screenshots; every other
// date/size is an assumption. Real storage and thumbnails come later.
export const INITIAL_PROJECTS: readonly ProjectItem[] = [
  {
    id: 'p1',
    name: 'Untitled',
    thumb: 'linear-gradient(160deg,#cfd6dd,#3b4552 55%,#0d1117)',
    modified: new Date(2026, 10, 20, 14, 5).getTime(),
    sizeMb: 95.2,
  },
  {
    id: 'p2',
    name: 'Untitled',
    thumb: 'linear-gradient(160deg,#e8923a,#6a7fa8 50%,#222a3a)',
    modified: new Date(2026, 9, 19, 9, 23).getTime(),
    sizeMb: 130.9,
  },
  {
    id: 'p3',
    name: 'Untitled',
    thumb: 'linear-gradient(160deg,#c2418c,#2a5d9a 55%,#101820)',
    modified: new Date(2026, 9, 18, 9, 48).getTime(),
    sizeMb: 130.4,
  },
  {
    id: 'p4',
    name: 'text',
    thumb: 'linear-gradient(160deg,#000,#2a0505)',
    modified: new Date(2026, 9, 2, 18, 30).getTime(),
    sizeMb: 2.3,
  },
  {
    id: 'p5',
    name: 'ShareMali - TEXT Mega Pack',
    thumb: 'linear-gradient(160deg,#000,#4a0000)',
    modified: new Date(2026, 8, 20, 20, 15).getTime(),
    sizeMb: 48.7,
  },
  {
    id: 'p6',
    name: 'BRX',
    thumb: 'linear-gradient(160deg,#6c8fb8,#1f3c63 60%,#0e1a2c)',
    modified: new Date(2026, 8, 12, 11, 52).getTime(),
    sizeMb: 183.4,
  },
];

const TEMPLATE_TIME = new Date(2026, 7, 11, 5, 47).getTime();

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
