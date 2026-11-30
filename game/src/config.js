// config.js — every tunable number for SANDSTONE DUEL lives here, in one place.
// The arena, the clock, the fighters and the feel numbers are all named constants
// so balancing a move never means hunting through the fight code.

export const VIEW_W = 1280;
export const VIEW_H = 800;
export const GROUND_Y = 648;
// Visual-only render scale (V2): fighters are DRAWN bigger so BRAM reads
// ~40% of frame height and KITE ~30%. This touches ONLY the canvas
// transform in render.js — FIGHTER_DEFS w/h, hurtboxes, hitboxes, ranges,
// speeds and every balance number stay exactly as in V1.
// Measured from pixels: the DRAWN figures span 262 local units (BRAM,
// hair-top to feet) and 210 (KITE, topknot to feet), so 1.20 gives
// BRAM 314px (39.3%) and KITE 252px (31.5%). 1.36 overshot (44.5%/36%).
export const RENDER_SCALE = 1.20;
export const GRAVITY = 0.55;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const MAX_HP = 100;
export const MAX_METER = 100;

// The stone courtyard: how far the fighters may stand, and how the hazard eats it.
export const ARENA = {
  left: 90,
  right: 1190,
  tileW: 64,
  tileH: 26,
  // One edge tile crumbles every HAZARD_EVERY_MS; the floor never shrinks past this.
  hazardEveryMs: 15000,
  minHalfWidth: 300,
};

// Feel numbers (criterion 3): hitstop freezes the fight, shake sells the heavy hits.
export const FEEL = {
  hitstopJabMs: 60,
  hitstopHeavyMs: 110,
  hitstopSpecialMs: 140,
  shakeJab: 3,
  shakeHeavy: 9,
  shakeKo: 16,
  inputBufferMs: 200,
  koSlowmoMs: 1100,
};

// Colours: a bright sandstone noon — deliberately the opposite of the field's
// dark ember arenas, so the cover stands out on a crowded feed.
export const PALETTE = {
  skyTop: '#F7EBCB',
  skyBottom: '#F2D9A4',
  sun: '#FFF3C4',
  sandDark: '#C89B62',
  sandMid: '#D9AE72',
  sandLight: '#E8C88F',
  terracotta: '#B4633A',
  terracottaDark: '#8F4A2C',
  pillar: '#EAD9B0',
  pillarShadow: '#C9AE7E',
  shadeCloth: '#7A4A2E',
  shadeClothAlt: '#A8442F',
  bramBody: '#1F5F5B',
  bramDark: '#134743',
  bramBelt: '#F2B705',
  bramSkin: '#C98A5A',
  kiteBody: '#B81F3A',
  kiteDark: '#7E1226',
  kiteWhite: '#FFF6E8',
  kiteRibbon: '#E85D75',
  hudGold: '#F2B705',
  koRed: '#C1272D',
};

export const FIGHTER_DEFS = {
  bram: {
    id: 'bram',
    name: 'BRAM',
    title: 'Stone Mason',
    w: 150,
    h: 235,
    walkSpeed: 2.6,
    jumpVel: -13.5,
    hp: MAX_HP,
    colour: PALETTE.bramBody,
    dark: PALETTE.bramDark,
    accent: PALETTE.bramBelt,
  },
  kite: {
    id: 'kite',
    name: 'KITE',
    title: 'Wind Dancer',
    w: 104,
    h: 178,
    walkSpeed: 3.6,
    jumpVel: -15.5,
    hp: MAX_HP,
    colour: PALETTE.kiteBody,
    dark: PALETTE.kiteDark,
    accent: PALETTE.kiteWhite,
  },
};
