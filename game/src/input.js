// The Last Light of Marrow Bay — mouse and keyboard. Click the deck to
// walk; click a glowing thing to use it; click an object in the pack, then
// a hotspot, to use the object there. Tab cycles hotspots, Esc closes a
// line, I cycles the pack.

import { HOTSPOTS, hotspotById, interact, useItemOn, walkTo } from './world.js';
import { slotAt, toggleSelect } from './inventory.js';
import { playSfx, startAmbient } from './audio.js';
import { INVENTORY_BAR } from './config.js';

/** Which hotspot, if any, the point is on — the glow's ring is the target. */
export function hotspotAt(px, py) {
  for (const h of HOTSPOTS) {
    const dx = px - h.x;
    const dy = py - h.y;
    if (dx * dx + dy * dy <= h.r * h.r) return h;
  }
  return null;
}

function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  return { x: (event.clientX - rect.left) * scaleX, y: (event.clientY - rect.top) * scaleY };
}

export function attachInput(canvas, state) {
  state.mouse = { x: 0, y: 0, inside: false };

  canvas.addEventListener('mousemove', (event) => {
    const p = canvasPoint(canvas, event);
    state.mouse.x = p.x;
    state.mouse.y = p.y;
    state.mouse.inside = true;
    const h = hotspotAt(p.x, p.y);
    state.hoverHotspot = h ? h.id : null;
    canvas.style.cursor = h ? 'pointer' : state.selectedItem ? 'crosshair' : 'default';
  });
  canvas.addEventListener('mouseleave', () => {
    state.mouse.inside = false;
    state.hoverHotspot = null;
  });
  canvas.addEventListener('click', (event) => {
    startAmbient();
    const p = canvasPoint(canvas, event);
    // The pack first: tapping an object takes it in hand.
    if (p.y >= INVENTORY_BAR.y) {
      const slot = slotAt(state, p.x, p.y);
      if (slot !== null) {
        const item = state.inventory[slot];
        toggleSelect(state, item.id);
        playSfx('click');
      }
      return;
    }
    const h = hotspotAt(p.x, p.y);
    if (h) {
      if (state.selectedItem) {
        const itemId = state.selectedItem;
        state.selectedItem = null;
        walkTo(state, h.walkX, { kind: 'use', hotspotId: h.id, itemId });
        if (itemId === 'flint') playSfx('flint');
        else if (h.id === 'gull') playSfx('gull');
        else playSfx('click');
      } else {
        walkTo(state, h.walkX, { kind: 'interact', hotspotId: h.id });
        if (h.id === 'gull') playSfx('gull');
        else if (h.id === 'chest' && state.flags.keyGot) playSfx('unlock');
        else playSfx('click');
      }
      return;
    }
    // Bare deck: just walk there. The keeper goes where she is pointed.
    if (p.y > 470 && p.y < 640) {
      walkTo(state, p.x);
      playSfx('step');
    }
  });

  window.addEventListener('keydown', (event) => {
    if (event.key === 'Tab') {
      event.preventDefault();
      state.focusIndex = (state.focusIndex + 1) % HOTSPOTS.length;
      state.hoverHotspot = HOTSPOTS[state.focusIndex].id;
    } else if (event.key === 'Enter' && state.focusIndex >= 0) {
      const h = HOTSPOTS[state.focusIndex];
      if (state.selectedItem) {
        const itemId = state.selectedItem;
        state.selectedItem = null;
        walkTo(state, h.walkX, { kind: 'use', hotspotId: h.id, itemId });
      } else {
        walkTo(state, h.walkX, { kind: 'interact', hotspotId: h.id });
      }
    } else if (event.key === 'Escape') {
      state.dialogue = null;
      state.selectedItem = null;
      state.focusIndex = -1;
      state.hoverHotspot = null;
    } else if (event.key === 'i' || event.key === 'I') {
      if (state.inventory.length > 0) {
        const current = state.inventory.findIndex((i) => i.id === state.selectedItem);
        const next = state.inventory[(current + 1) % state.inventory.length];
        state.selectedItem = next.id;
        playSfx('click');
      }
    }
  });
}

/** For the play-test: drive the whole puzzle chain without a mouse. */
export function autoPlay(state, log) {
  const steps = [
    ['use', 'oil', 'lamp'],
    ['interact', null, 'bucket'],
    ['use', 'fish', 'gull'],
    ['use', 'key', 'chest'],
    ['use', 'cloth', 'lamp'],
    ['use', 'flint', 'lamp'],
  ];
  for (const [kind, itemId, hotspotId] of steps) {
    const h = hotspotById(hotspotId);
    state.elara.x = h.walkX;
    state.elara.targetX = h.walkX;
    if (kind === 'use') useItemOn(state, itemId, hotspotId);
    else interact(state, hotspotId);
    log.push(`${kind} ${itemId ?? ''} -> ${hotspotId}`);
  }
  return state.flags.lampLit && state.flags.ended;
}
