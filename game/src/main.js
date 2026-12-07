// The Last Light of Marrow Bay — boot and game loop. A fixed 1280x720
// canvas, a fresh world, and three ways in: play it (?shot= absent),
// stage a screenshot (?shot=1..4), or prove the whole puzzle chain
// (?autoplay=1) and say so in the page title for the headless check.

import { VIEW } from './config.js';
import { createWorld, update } from './world.js';
import { render } from './render.js';
import { attachInput, autoPlay } from './input.js';
import { openingLine } from './dialogue.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const state = createWorld();
attachInput(canvas, state);

let last = performance.now();
let frames = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(state, dt);
  render(ctx, state);
  frames += 1;
  if (frames === 5 && params.get('autoplay') !== '1') document.title = 'The Last Light of Marrow Bay — playing';
  requestAnimationFrame(frame);
}

try {
  if (params.get('autoplay') === '1') {
    // The play-test: drive the chain, then report in the title.
    const log = [];
    const won = autoPlay(state, log);
    state.frozen = true;
    state.time = 131;
    state.elara.x = 560;
    state.elara.targetX = 560;
    document.title = won
      ? `PLAYTEST OK: ending reached — lamp lit, beam on, ship safe (${log.length} steps)`
      : 'PLAYTEST FAIL: ending not reached';
    console.log('playtest steps:', log.join(' | '));
    console.log('playtest flags:', JSON.stringify(state.flags));
  } else if (params.get('shot')) {
    stageShot(params.get('shot'), state);
    document.title = `The Last Light of Marrow Bay — shot ${params.get('shot')}`;
  } else {
    openingLine(state);
  }
} catch (err) {
  document.title = `ERROR: ${err.message}`;
  console.error(err);
}

requestAnimationFrame(frame);
