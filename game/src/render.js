// The Last Light of Marrow Bay — the painter. Every pixel is drawn here
// in canvas code: layered dusk gradients, brush-stroke texture, the sea,
// the rain, the lamp, Elara in her yellow oilskin, and the beam when the
// night is won. No external images, ever.

import { DIALOGUE_BOX, FLOOR_Y, INVENTORY_BAR, INVENTORY_SLOTS, PALETTE, RAIN_DROPS, RAIN_SEED, VIEW } from './config.js';
import { HOTSPOTS } from './world.js';
import { currentDialogue } from './dialogue.js';
import { ITEM_DEFS, slotRects } from './inventory.js';

// --- a small seeded random, so the brush strokes and the rain are the
// same on every load: a staged screenshot is the same frame every run. ---
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rng = mulberry32(RAIN_SEED);
const SKY_STROKES = [];
for (let i = 0; i < 90; i += 1) {
  SKY_STROKES.push({ x: rng() * VIEW.width, y: rng() * 300, len: 30 + rng() * 90, a: 0.03 + rng() * 0.05, hue: rng() });
}
const SEA_STROKES = [];
for (let i = 0; i < 70; i += 1) {
  SEA_STROKES.push({ x: rng() * VIEW.width, y: 320 + rng() * 130, len: 40 + rng() * 120, a: 0.05 + rng() * 0.08 });
}
const RAIN = [];
for (let i = 0; i < RAIN_DROPS; i += 1) {
  RAIN.push({ x: rng() * VIEW.width, y: rng() * VIEW.height, len: 10 + rng() * 16, speed: 420 + rng() * 260 });
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** The whole frame, in painting order: far sky first, chrome last. */
export function render(ctx, state) {
  drawSky(ctx, state);
  drawSea(ctx, state);
  drawTower(ctx);
  drawDeck(ctx, state);
  drawLampHousing(ctx, state);
  drawTelescope(ctx, state);
  drawChest(ctx, state);
  drawDesk(ctx, state);
  drawBucket(ctx, state);
  drawGull(ctx, state);
  drawElara(ctx, state);
  if (state.flags.lampLit) drawBeam(ctx, state);
  drawRain(ctx, state);
  drawHotspotGlows(ctx, state);
  drawTitle(ctx, state);
  drawDialogueBox(ctx, state);
  drawInventoryBar(ctx, state);
  drawCursorLabel(ctx, state);
  if (state.flags.ended) drawEndingBanner(ctx);
}

function drawSky(ctx, state) {
  const g = ctx.createLinearGradient(0, 0, 0, 360);
  g.addColorStop(0, PALETTE.skyTop);
  g.addColorStop(0.55, PALETTE.skyMid);
  g.addColorStop(0.85, PALETTE.skyLow);
  g.addColorStop(1, PALETTE.horizonGlow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, 360);
  // A low drowned sun, the last light before the storm eats it.
  const sun = ctx.createRadialGradient(1020, 300, 4, 1020, 300, 150);
  sun.addColorStop(0, 'rgba(255, 214, 130, 0.9)');
  sun.addColorStop(0.4, 'rgba(232, 163, 92, 0.45)');
  sun.addColorStop(1, 'rgba(232, 163, 92, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(860, 140, 320, 320);
  ctx.fillStyle = '#ffd682';
  ctx.beginPath();
  ctx.arc(1020, 300, 26, 0, Math.PI * 2);
  ctx.fill();
  // Clouds: soft dark bellies over the glow.
  for (let i = 0; i < 7; i += 1) {
    const cx = 120 + i * 175 + Math.sin(state.time * 0.05 + i) * 8;
    const cy = 60 + (i % 3) * 42;
    ctx.fillStyle = i % 2 ? 'rgba(28, 32, 58, 0.55)' : 'rgba(64, 48, 78, 0.5)';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 150, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx + 60, cy + 12, 110, 20, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Brush strokes across the dusk, the painter's hand showing.
  for (const s of SKY_STROKES) {
    ctx.strokeStyle = s.hue > 0.5 ? `rgba(232, 163, 92, ${s.a})` : `rgba(120, 130, 180, ${s.a})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(s.x + s.len, s.y + 4);
    ctx.stroke();
  }
}

function drawSea(ctx, state) {
  const g = ctx.createLinearGradient(0, 300, 0, 480);
  g.addColorStop(0, PALETTE.seaMid);
  g.addColorStop(1, PALETTE.seaDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, 300, VIEW.width, 180);
  // Wave strokes, breathing with the clock.
  for (const s of SEA_STROKES) {
    const wobble = Math.sin(state.time * 0.9 + s.x * 0.02) * 3;
    ctx.strokeStyle = `rgba(127, 176, 201, ${s.a})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(s.x, s.y + wobble);
    ctx.lineTo(s.x + s.len, s.y + wobble + 2);
    ctx.stroke();
  }
  // The supply ship, small and far, riding toward the rocks.
  const shipX = 1000;
  const shipY = 318 + Math.sin(state.time * 0.8) * 2;
  ctx.fillStyle = '#0e1626';
  ctx.beginPath();
  ctx.moveTo(shipX - 34, shipY);
  ctx.lineTo(shipX + 34, shipY);
  ctx.lineTo(shipX + 24, shipY + 12);
  ctx.lineTo(shipX - 24, shipY + 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(shipX - 2, shipY - 26, 4, 26);
  ctx.fillStyle = state.flags.lampLit ? '#ffe9a8' : '#3a4a66';
  ctx.fillRect(shipX - 8, shipY - 22, 16, 10);
  // Foam at the rocks.
  ctx.strokeStyle = 'rgba(207, 227, 234, 0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i += 1) {
    const fx = 60 + i * 40 + Math.sin(state.time * 1.4 + i * 2) * 6;
    ctx.beginPath();
    ctx.arc(fx, 462, 12 + (i % 3) * 4, Math.PI, 0);
    ctx.stroke();
  }
  // Rocks at the water's edge, left and right.
  ctx.fillStyle = PALETTE.rock;
  ctx.beginPath();
  ctx.moveTo(0, 480);
  ctx.lineTo(0, 380);
  ctx.lineTo(60, 350);
  ctx.lineTo(130, 400);
  ctx.lineTo(180, 480);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(1280, 480);
  ctx.lineTo(1280, 390);
  ctx.lineTo(1220, 360);
  ctx.lineTo(1150, 420);
  ctx.lineTo(1120, 480);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.rockEdge;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(60, 350);
  ctx.lineTo(130, 400);
  ctx.stroke();
}

function drawTower(ctx) {
  // The lighthouse tower's stone flank, left of the deck.
  const g = ctx.createLinearGradient(0, 0, 180, 0);
  g.addColorStop(0, PALETTE.stoneDark);
  g.addColorStop(1, PALETTE.stone);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 180, 470);
  ctx.strokeStyle = 'rgba(20, 20, 26, 0.35)';
  ctx.lineWidth = 2;
  for (let y = 40; y < 470; y += 46) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(180, y);
    ctx.stroke();
    for (let x = (y / 46 % 2 ? 45 : 0); x < 180; x += 90) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 46);
      ctx.stroke();
    }
  }
  // The tide chart, pinned to the stone.
  ctx.save();
  ctx.translate(108, 238);
  ctx.rotate(-0.04);
  ctx.fillStyle = '#e8dcc0';
  ctx.fillRect(-52, -62, 104, 124);
  ctx.strokeStyle = '#7a6a4a';
  ctx.lineWidth = 2;
  ctx.strokeRect(-52, -62, 104, 124);
  ctx.fillStyle = '#3a3a2e';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('TIDE CHART', 0, -40);
  ctx.strokeStyle = '#4a6a8a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = -44; x <= 44; x += 4) {
    const y = -18 + Math.sin(x * 0.09) * 14;
    if (x === -44) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.fillStyle = '#8a2f2f';
  ctx.font = '11px Georgia, serif';
  ctx.fillText('HIGH WATER', 0, 22);
  ctx.fillText('MIDNIGHT', 0, 38);
  ctx.fillStyle = '#3a3a2e';
  ctx.font = '10px Georgia, serif';
  ctx.fillText('flood runs to the rocks', 0, 54);
  ctx.restore();
}

function drawDeck(ctx, state) {
  void state;
  // Wooden gallery deck.
  const g = ctx.createLinearGradient(0, 470, 0, 640);
  g.addColorStop(0, PALETTE.woodLight);
  g.addColorStop(0.25, PALETTE.wood);
  g.addColorStop(1, PALETTE.woodDark);
  ctx.fillStyle = g;
  ctx.fillRect(0, 470, VIEW.width, 170);
  ctx.strokeStyle = 'rgba(30, 18, 8, 0.5)';
  ctx.lineWidth = 2;
  for (let y = 492; y < 640; y += 26) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(VIEW.width, y);
    ctx.stroke();
  }
  for (let x = 90; x < VIEW.width; x += 170) {
    ctx.beginPath();
    ctx.moveTo(x, 470);
    ctx.lineTo(x - 24, 640);
    ctx.stroke();
  }
  // The railing between the deck and the sea.
  ctx.fillStyle = PALETTE.woodDark;
  for (let x = 200; x < VIEW.width; x += 86) {
    ctx.fillRect(x, 428, 8, 44);
  }
  ctx.fillStyle = PALETTE.brassDark;
  ctx.fillRect(180, 424, VIEW.width - 180, 7);
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(180, 452, VIEW.width - 180, 5);
}

function drawLampHousing(ctx, state) {
  const f = state.flags;
  const cx = 640;
  // Pedestal.
  ctx.fillStyle = PALETTE.stoneDark;
  ctx.fillRect(cx - 62, 440, 124, 34);
  ctx.fillStyle = PALETTE.stone;
  ctx.fillRect(cx - 52, 424, 104, 18);
  // Brass housing and glass.
  ctx.fillStyle = PALETTE.brassDark;
  ctx.fillRect(cx - 46, 300, 92, 128);
  ctx.fillStyle = PALETTE.brass;
  ctx.fillRect(cx - 52, 292, 104, 12);
  ctx.fillRect(cx - 52, 424, 104, 10);
  const glass = ctx.createLinearGradient(cx - 38, 0, cx + 38, 0);
  if (f.lampLit) {
    glass.addColorStop(0, '#fff3c0');
    glass.addColorStop(0.5, '#ffe9a8');
    glass.addColorStop(1, '#fff3c0');
  } else if (f.lensPolished) {
    glass.addColorStop(0, '#b8c4c9');
    glass.addColorStop(0.5, '#dfe9ec');
    glass.addColorStop(1, '#b8c4c9');
  } else {
    glass.addColorStop(0, '#5a6a6e');
    glass.addColorStop(0.5, '#7d8b82');
    glass.addColorStop(1, '#5a6a6e');
  }
  ctx.fillStyle = glass;
  ctx.fillRect(cx - 38, 306, 76, 112);
  // Lens ribs.
  ctx.strokeStyle = PALETTE.brassDark;
  ctx.lineWidth = 3;
  for (let i = 1; i < 4; i += 1) {
    ctx.beginPath();
    ctx.moveTo(cx - 38 + i * 19, 306);
    ctx.lineTo(cx - 38 + i * 19, 418);
    ctx.stroke();
  }
  // The flame, when lit — and its glow spilling over the deck.
  if (f.lampLit) {
    const glow = ctx.createRadialGradient(cx, 360, 8, cx, 360, 190);
    glow.addColorStop(0, 'rgba(255, 233, 168, 0.55)');
    glow.addColorStop(1, 'rgba(255, 233, 168, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(cx - 200, 160, 400, 400);
    ctx.fillStyle = '#fff6d8';
    ctx.beginPath();
    ctx.ellipse(cx, 362, 12, 26 + Math.sin(state.time * 6) * 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f0b429';
    ctx.beginPath();
    ctx.ellipse(cx, 368, 6, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // A small oil stain when the lamp is oiled but unlit — the story's progress, visible.
  if (f.lampOiled && !f.lampLit) {
    ctx.fillStyle = 'rgba(20, 16, 8, 0.5)';
    ctx.beginPath();
    ctx.ellipse(cx + 30, 470, 26, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawTelescope(ctx, state) {
  void state;
  const x = 252;
  ctx.strokeStyle = '#3a2c1c';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x, 400);
  ctx.lineTo(x - 26, 472);
  ctx.moveTo(x, 400);
  ctx.lineTo(x + 26, 472);
  ctx.moveTo(x, 400);
  ctx.lineTo(x, 472);
  ctx.stroke();
  // Brass tube, tilted at the sea.
  ctx.save();
  ctx.translate(x, 392);
  ctx.rotate(-0.32);
  ctx.fillStyle = PALETTE.brass;
  roundRect(ctx, -58, -13, 116, 26, 12);
  ctx.fill();
  ctx.fillStyle = PALETTE.brassDark;
  ctx.fillRect(-62, -13, 14, 26);
  ctx.fillStyle = '#cfe3ea';
  ctx.beginPath();
  ctx.arc(60, 0, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawChest(ctx, state) {
  const x = 1012;
  const y = 430;
  const open = state.flags.chestOpen;
  ctx.fillStyle = '#4a2e1a';
  roundRect(ctx, x - 52, y, 104, 52, 8);
  ctx.fill();
  ctx.fillStyle = '#5d3a22';
  roundRect(ctx, x - 52, y, 104, 20, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brassDark;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x - 52, y + 20);
  ctx.lineTo(x + 52, y + 20);
  ctx.stroke();
  ctx.fillStyle = PALETTE.brass;
  ctx.fillRect(x - 8, y + 16, 16, 16);
  if (open) {
    ctx.fillStyle = '#2e1c10';
    ctx.fillRect(x - 46, y + 6, 92, 12);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.9);
    ctx.fillStyle = '#5d3a22';
    roundRect(ctx, -52, -26, 104, 24, 8);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = 'rgba(255, 233, 168, 0.25)';
    ctx.fillRect(x - 46, y + 6, 92, 12);
  } else {
    ctx.fillStyle = PALETTE.brassDark;
    ctx.beginPath();
    ctx.arc(x, y + 24, 6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawDesk(ctx, state) {
  void state;
  const x = 1168;
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(x - 56, 452, 112, 10);
  ctx.fillRect(x - 50, 462, 8, 14);
  ctx.fillRect(x + 42, 462, 8, 14);
  // The logbook, open, its pages catching the dusk.
  ctx.fillStyle = '#e8dcc0';
  ctx.fillRect(x - 34, 428, 68, 26);
  ctx.strokeStyle = '#7a6a4a';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x - 34, 428, 68, 26);
  ctx.beginPath();
  ctx.moveTo(x, 428);
  ctx.lineTo(x, 454);
  ctx.stroke();
  ctx.strokeStyle = '#5a4a3a';
  ctx.lineWidth = 1;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x - 30, 436 + i * 6);
    ctx.lineTo(x - 6, 436 + i * 6);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 6, 436 + i * 6);
    ctx.lineTo(x + 30, 436 + i * 6);
    ctx.stroke();
  }
  // Inkwell and quill.
  ctx.fillStyle = '#1c222e';
  ctx.beginPath();
  ctx.arc(x + 48, 446, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f4ead2';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 40, 440);
  ctx.quadraticCurveTo(x + 56, 424, x + 62, 410);
  ctx.stroke();
}

function drawBucket(ctx, state) {
  const x = 950;
  const y = 452;
  ctx.fillStyle = '#5a5e66';
  ctx.beginPath();
  ctx.moveTo(x - 22, y);
  ctx.lineTo(x + 22, y);
  ctx.lineTo(x + 16, y + 26);
  ctx.lineTo(x - 16, y + 26);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#3a3e44';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, 22, Math.PI, 0);
  ctx.stroke();
  if (!state.flags.fishTaken) {
    // A silver fish tail, sticking out of the bucket.
    ctx.fillStyle = '#cfe3ea';
    ctx.beginPath();
    ctx.moveTo(x - 4, y - 2);
    ctx.lineTo(x + 12, y - 16);
    ctx.lineTo(x + 16, y - 2);
    ctx.closePath();
    ctx.fill();
  }
}

function drawGull(ctx, state) {
  const g = state.gull;
  const bob = Math.sin(state.time * 2.4) * 2;
  ctx.save();
  ctx.translate(g.x, g.y + bob);
  ctx.fillStyle = '#e8e8e2';
  // Body, head, beak, tail.
  ctx.beginPath();
  ctx.ellipse(0, 0, 20, 11, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(16, -12, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8a13c';
  ctx.beginPath();
  ctx.moveTo(23, -13);
  ctx.lineTo(33, -10);
  ctx.lineTo(23, -8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c9c9c2';
  ctx.beginPath();
  ctx.moveTo(-18, -2);
  ctx.lineTo(-30, -10);
  ctx.lineTo(-28, 2);
  ctx.closePath();
  ctx.fill();
  // Eye — it watches Elara. It always watches Elara.
  ctx.fillStyle = '#14141c';
  ctx.beginPath();
  ctx.arc(18, -13, 2, 0, Math.PI * 2);
  ctx.fill();
  if (g.fed) {
    // A fed gull is a smug gull: a little contented wing-fluff.
    ctx.strokeStyle = '#b8b8ae';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -2, 12, 0.3, Math.PI - 0.3);
    ctx.stroke();
  }
  ctx.restore();
}

function drawElara(ctx, state) {
  const e = state.elara;
  const bob = e.walking ? Math.abs(Math.sin(e.step)) * 3 : Math.sin(state.time * 1.2) * 1;
  const x = e.x;
  const feetY = e.y;
  const hipY = feetY - 62 - bob;
  // Shadow.
  ctx.fillStyle = 'rgba(10, 10, 16, 0.35)';
  ctx.beginPath();
  ctx.ellipse(x, feetY + 4, 26, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs and boots, mid-stride when she walks.
  const swing = e.walking ? Math.sin(e.step) * 12 : 0;
  ctx.strokeStyle = '#2e2118';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 4, hipY + 8);
  ctx.lineTo(x - 8 + swing, feetY - 2);
  ctx.moveTo(x + 6, hipY + 8);
  ctx.lineTo(x + 10 - swing, feetY - 2);
  ctx.stroke();
  // The yellow oilskin coat — her silhouette, readable at a glance.
  ctx.fillStyle = PALETTE.coat;
  ctx.beginPath();
  ctx.moveTo(x - 16, hipY - 52);
  ctx.quadraticCurveTo(x, hipY - 62, x + 16, hipY - 52);
  ctx.lineTo(x + 24, hipY + 14);
  ctx.quadraticCurveTo(x, hipY + 20, x - 24, hipY + 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.coatDark;
  ctx.fillRect(x - 24, hipY + 8, 48, 4);
  // Buttons down the coat.
  ctx.fillStyle = '#7a5a10';
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.arc(x, hipY - 38 + i * 16, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Arms, swinging with the walk.
  ctx.strokeStyle = PALETTE.coat;
  ctx.lineWidth = 8;
  const armSwing = e.walking ? Math.sin(e.step) * 7 : 0;
  ctx.beginPath();
  ctx.moveTo(x - 14, hipY - 44);
  ctx.lineTo(x - 20 - armSwing, hipY - 8);
  ctx.moveTo(x + 14, hipY - 44);
  ctx.lineTo(x + 20 + armSwing, hipY - 8);
  ctx.stroke();
  // Head, dark hair, and the red scarf — the second thing you see.
  const headY = hipY - 66;
  ctx.fillStyle = PALETTE.skin;
  ctx.beginPath();
  ctx.arc(x, headY, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.hair;
  ctx.beginPath();
  ctx.arc(x, headY - 3, 13, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(x - 13, headY - 6, 6, 16);
  // Scarf: a band at the neck, its end fluttering behind her.
  ctx.fillStyle = PALETTE.scarf;
  ctx.fillRect(x - 13, headY + 8, 26, 8);
  const flutter = Math.sin(state.time * 5 + e.step) * 4;
  ctx.beginPath();
  ctx.moveTo(x - 10 * e.facing, headY + 12);
  ctx.quadraticCurveTo(x - 30 * e.facing, headY + 14 + flutter, x - 38 * e.facing, headY + 8 + flutter);
  ctx.lineTo(x - 36 * e.facing, headY + 18 + flutter);
  ctx.quadraticCurveTo(x - 22 * e.facing, headY + 20, x - 8 * e.facing, headY + 16);
  ctx.closePath();
  ctx.fill();
  // A small lantern in her hand, unlit — she carries the dark with her.
  ctx.fillStyle = PALETTE.brassDark;
  ctx.fillRect(x + 16 * e.facing - 4, hipY - 6, 9, 12);
  ctx.fillStyle = state.flags.lampLit ? PALETTE.lampGlass : '#3a3a34';
  ctx.fillRect(x + 16 * e.facing - 2, hipY - 4, 5, 8);
}

function drawBeam(ctx, state) {
  const cx = 640;
  const cy = 330;
  // The beam sweeps slowly across the night sky.
  const sweep = Math.sin(state.time * 0.35) * 0.85;
  const angle = -Math.PI / 2 + sweep;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  const beam = ctx.createLinearGradient(0, 0, 1050, 0);
  beam.addColorStop(0, 'rgba(255, 240, 190, 0.5)');
  beam.addColorStop(0.6, 'rgba(255, 233, 168, 0.18)');
  beam.addColorStop(1, 'rgba(255, 233, 168, 0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.lineTo(1050, -95);
  ctx.lineTo(1050, 95);
  ctx.lineTo(0, 14);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawRain(ctx, state) {
  ctx.strokeStyle = 'rgba(200, 215, 235, 0.28)';
  ctx.lineWidth = 1.5;
  for (const d of RAIN) {
    const y = ((d.y + state.time * d.speed) % 720 + 720) % 720;
    const x = d.x + (y * 0.12) % 40;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 4, y + d.len);
    ctx.stroke();
  }
}

function drawHotspotGlows(ctx, state) {
  HOTSPOTS.forEach((h, i) => {
    const pulse = 0.5 + 0.5 * Math.sin(state.time * 2.6 + i * 1.3);
    const hovered = state.hoverHotspot === h.id || state.focusIndex === i;
    const alpha = hovered ? 0.95 : 0.3 + pulse * 0.25;
    ctx.strokeStyle = `rgba(240, 208, 96, ${alpha})`;
    ctx.lineWidth = hovered ? 3.5 : 2;
    ctx.beginPath();
    ctx.arc(h.x, h.y, h.r * (0.55 + pulse * 0.06), 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = `rgba(240, 208, 96, ${alpha * 0.9})`;
    ctx.beginPath();
    ctx.arc(h.x, h.y, 3.5, 0, Math.PI * 2);
    ctx.fill();
    if (hovered) {
      ctx.font = 'bold 15px Georgia, serif';
      ctx.textAlign = 'center';
      const label = h.label;
      const w = ctx.measureText(label).width + 22;
      const lx = Math.max(w / 2 + 6, Math.min(VIEW.width - w / 2 - 6, h.x));
      const ly = Math.max(28, h.y - h.r - 34);
      ctx.fillStyle = 'rgba(12, 16, 30, 0.9)';
      roundRect(ctx, lx - w / 2, ly - 14, w, 26, 8);
      ctx.fill();
      ctx.strokeStyle = PALETTE.brass;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#f4ead2';
      ctx.fillText(label, lx, ly + 4);
    }
  });
}

function drawTitle(ctx, state) {
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(244, 234, 210, 0.92)';
  ctx.font = 'bold 21px Georgia, serif';
  ctx.fillText('THE LAST LIGHT OF MARROW BAY', 22, 34);
  ctx.fillStyle = 'rgba(240, 208, 96, 0.9)';
  ctx.font = 'italic 14px Georgia, serif';
  const done = ['lampOiled', 'gullFed', 'chestOpen', 'lensPolished', 'lampLit'].filter((k) => state.flags[k]).length;
  const objective = state.flags.lampLit
    ? 'The beam is out — the ship is safe.'
    : `Relight the great lamp before the ship hits the rocks  ·  ${done} of 5 done`;
  ctx.fillText(objective, 22, 56);
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(244, 234, 210, 0.6)';
  ctx.font = '13px Georgia, serif';
  ctx.fillText('Storm night · Marrow Bay', VIEW.width - 22, 34);
  ctx.textAlign = 'left';
}

function drawDialogueBox(ctx, state) {
  const d = currentDialogue(state);
  const box = DIALOGUE_BOX;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, box.x, box.y, box.width, box.height, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  if (!d) {
    ctx.fillStyle = 'rgba(244, 234, 210, 0.75)';
    ctx.font = 'italic 16px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Click a glowing thing to look, talk, or use it. Click the deck to walk.', box.x + box.width / 2, box.y + 58);
    ctx.textAlign = 'left';
    return;
  }
  ctx.fillStyle = '#f0d060';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(d.speaker.toUpperCase(), box.x + 22, box.y + 28);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '17px Georgia, serif';
  const lines = wrapText(ctx, d.text, box.width - 44);
  lines.slice(0, 3).forEach((line, i) => {
    ctx.fillText(line, box.x + 22, box.y + 54 + i * 22);
  });
}

function drawInventoryBar(ctx, state) {
  const bar = INVENTORY_BAR;
  ctx.fillStyle = '#10141f';
  ctx.fillRect(bar.x, bar.y, bar.width, bar.height);
  ctx.fillStyle = PALETTE.brassDark;
  ctx.fillRect(bar.x, bar.y, bar.width, 3);
  ctx.fillStyle = 'rgba(244, 234, 210, 0.85)';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText("ELARA'S PACK", 22, bar.y + 34);
  ctx.fillStyle = 'rgba(244, 234, 210, 0.5)';
  ctx.font = '12px Georgia, serif';
  ctx.fillText('click an object, then click where to use it', 22, bar.y + 54);
  ctx.textAlign = 'right';
  ctx.fillText('Tab: next hotspot · I: next object · Esc: close', VIEW.width - 22, bar.y + 34);
  ctx.textAlign = 'left';
  const rects = slotRects(state.inventory.length);
  state.inventory.forEach((item, i) => {
    const r = rects[i];
    const selected = state.selectedItem === item.id;
    ctx.fillStyle = selected ? 'rgba(240, 208, 96, 0.25)' : 'rgba(255, 255, 255, 0.06)';
    roundRect(ctx, r.x, r.y, r.size, r.size, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? '#f0d060' : 'rgba(244, 234, 210, 0.35)';
    ctx.lineWidth = selected ? 2.5 : 1.5;
    ctx.stroke();
    drawItemIcon(ctx, ITEM_DEFS[item.id]?.mark ?? 'oil', r.x + r.size / 2, r.y + r.size / 2 - 6, selected);
    ctx.fillStyle = selected ? '#f0d060' : 'rgba(244, 234, 210, 0.85)';
    ctx.font = '11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(item.name, r.x + r.size / 2, r.y + r.size - 6);
    ctx.textAlign = 'left';
  });
}

export function drawItemIcon(ctx, mark, cx, cy, selected) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.lineWidth = 2;
  if (mark === 'oil') {
    ctx.fillStyle = '#8a6d1c';
    roundRect(ctx, -11, -6, 20, 18, 4);
    ctx.fill();
    ctx.strokeStyle = '#c9a227';
    ctx.beginPath();
    ctx.moveTo(9, -2);
    ctx.lineTo(17, -10);
    ctx.stroke();
    ctx.fillStyle = '#c9a227';
    ctx.beginPath();
    ctx.arc(-6, -10, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (mark === 'flint') {
    ctx.fillStyle = '#6a6a72';
    ctx.beginPath();
    ctx.ellipse(-5, 2, 9, 7, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a8a92';
    ctx.beginPath();
    ctx.ellipse(7, -3, 8, 6, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = selected ? '#ffe9a8' : '#f0d060';
    ctx.beginPath();
    ctx.moveTo(2, -14);
    ctx.lineTo(4, -8);
    ctx.lineTo(9, -9);
    ctx.lineTo(5, -5);
    ctx.lineTo(7, 0);
    ctx.lineTo(1, -4);
    ctx.lineTo(-3, -3);
    ctx.lineTo(0, -8);
    ctx.closePath();
    ctx.fill();
  } else if (mark === 'fish') {
    ctx.fillStyle = '#cfe3ea';
    ctx.beginPath();
    ctx.ellipse(0, 0, 13, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-12, 0);
    ctx.lineTo(-20, -6);
    ctx.lineTo(-20, 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#14141c';
    ctx.beginPath();
    ctx.arc(8, -1, 1.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (mark === 'key') {
    ctx.strokeStyle = '#c9a227';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(-8, 0, 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-2, 0);
    ctx.lineTo(14, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(10, 6);
    ctx.moveTo(14, 0);
    ctx.lineTo(14, 6);
    ctx.stroke();
  } else if (mark === 'cloth') {
    ctx.fillStyle = '#e8eef2';
    roundRect(ctx, -12, -10, 24, 20, 3);
    ctx.fill();
    ctx.strokeStyle = '#7d9ab0';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-12, -2);
    ctx.lineTo(12, -2);
    ctx.moveTo(-12, 5);
    ctx.lineTo(12, 5);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCursorLabel(ctx, state) {
  const m = state.mouse;
  if (!m || !m.inside) return;
  const h = state.hoverHotspot ? HOTSPOTS.find((x) => x.id === state.hoverHotspot) : null;
  let label = null;
  if (h) {
    const item = state.selectedItem ? state.inventory.find((i) => i.id === state.selectedItem) : null;
    label = item ? `Use ${item.name} on ${h.label}` : `${h.verb} — ${h.label}`;
  } else if (state.selectedItem) {
    const item = state.inventory.find((i) => i.id === state.selectedItem);
    label = item ? `${item.name} in hand — click a hotspot` : null;
  }
  if (!label) return;
  ctx.font = 'bold 13px Georgia, serif';
  const w = ctx.measureText(label).width + 18;
  const x = Math.max(8, Math.min(VIEW.width - w - 8, m.x + 16));
  const y = Math.max(24, m.y - 30);
  ctx.fillStyle = 'rgba(12, 16, 30, 0.92)';
  roundRect(ctx, x, y - 13, w, 24, 7);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#f4ead2';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 9, y + 4);
}

function drawEndingBanner(ctx) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(12, 16, 30, 0.72)';
  ctx.fillRect(340, 108, 600, 44);
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(340, 108, 600, 44);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('— THE SHIP IS SAFE —', 640, 137);
  ctx.restore();
}
