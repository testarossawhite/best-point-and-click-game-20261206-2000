// The Last Light of Marrow Bay — constants, palette and tuning.
// One scene, one storm night: everything below is a number the painter
// (render.js) and the rules (world.js) agree on, so a hotspot's painted
// position and its clickable position can never drift apart.

export const VIEW = { width: 1280, height: 720 };

// The floor Elara walks on: the lighthouse gallery deck.
export const FLOOR_Y = 556;
export const WALK_SPEED = 250; // px per second
export const ELARA_START_X = 330;

// Where the canvas keeps its chrome: dialogue sits above the inventory.
export const DIALOGUE_BOX = { x: 190, y: 528, width: 900, height: 104 };
export const INVENTORY_BAR = { x: 0, y: 640, width: 1280, height: 80 };
export const INVENTORY_SLOTS = { x0: 470, y: 652, size: 56, gap: 12 };

// Dusk-storm palette. The lamp is the only warm thing in the scene,
// so the eye always knows where the story ends.
export const PALETTE = {
  skyTop: '#141c38',
  skyMid: '#453457',
  skyLow: '#8a4a3c',
  horizonGlow: '#e8a35c',
  seaDeep: '#16283e',
  seaMid: '#22405c',
  seaLight: '#7fb0c9',
  foam: '#cfe3ea',
  rock: '#1c222e',
  rockEdge: '#39445a',
  stone: '#5d5a52',
  stoneDark: '#3f3d38',
  stoneLight: '#8a857a',
  wood: '#6b4a2f',
  woodDark: '#4a3220',
  woodLight: '#8a6742',
  brass: '#c9a227',
  brassDark: '#8a6d1c',
  brassLight: '#f0d060',
  lampGlass: '#ffe9a8',
  coat: '#f2c230',
  coatDark: '#c89a1e',
  scarf: '#c22f2f',
  skin: '#e8b98d',
  hair: '#2e2118',
  ink: '#f4ead2',
  panel: 'rgba(12, 16, 30, 0.88)',
  panelEdge: '#c9a227',
};

// Hotspot anchor points, shared by world (clicking) and render (painting).
// x/y is the glow centre; walkX is where Elara stops to use it.
export const HOTSPOT_LAYOUT = {
  telescope: { x: 252, y: 398, r: 52, walkX: 300 },
  lamp: { x: 640, y: 372, r: 74, walkX: 640 },
  chest: { x: 1012, y: 448, r: 54, walkX: 950 },
  gull: { x: 884, y: 414, r: 40, walkX: 820 },
  chart: { x: 108, y: 238, r: 46, walkX: 190 },
  logbook: { x: 1168, y: 428, r: 46, walkX: 1100 },
  bucket: { x: 950, y: 470, r: 34, walkX: 900 },
};

// How long a spoken line stays on screen before the box rests.
export const DIALOGUE_SECONDS = 6;

// Rain: seeded, so a staged screenshot is the same frame every run.
export const RAIN_SEED = 20261207;
export const RAIN_DROPS = 130;
