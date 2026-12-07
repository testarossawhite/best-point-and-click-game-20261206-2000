// The Last Light of Marrow Bay — the inventory strip: what Elara carries,
// which object is in her hand, and the little painted icons for each one.
// The strip is always visible along the bottom of the screen.

import { INVENTORY_SLOTS } from './config.js';

// Every item the game can ever hold, with its painted mark.
export const ITEM_DEFS = {
  oil: { name: 'Oil can', mark: 'oil' },
  flint: { name: 'Flint striker', mark: 'flint' },
  fish: { name: 'Silver fish', mark: 'fish' },
  key: { name: 'Brass key', mark: 'key' },
  cloth: { name: 'Lens cloth', mark: 'cloth' },
};

/** The strip's slot rectangles, left to right, for picking and drawing. */
export function slotRects(count) {
  const rects = [];
  // Centre the held items in the same span four slots would fill.
  const span = 4 * INVENTORY_SLOTS.size + 3 * INVENTORY_SLOTS.gap;
  const used = count * INVENTORY_SLOTS.size + Math.max(0, count - 1) * INVENTORY_SLOTS.gap;
  let x = INVENTORY_SLOTS.x0 + (span - used) / 2;
  for (let i = 0; i < count; i += 1) {
    rects.push({ x, y: INVENTORY_SLOTS.y, size: INVENTORY_SLOTS.size });
    x += INVENTORY_SLOTS.size + INVENTORY_SLOTS.gap;
  }
  return rects;
}

/** Which slot, if any, holds the point; null when the click misses the strip. */
export function slotAt(state, px, py) {
  const rects = slotRects(state.inventory.length);
  for (let i = 0; i < rects.length; i += 1) {
    const r = rects[i];
    if (px >= r.x && px <= r.x + r.size && py >= r.y && py <= r.y + r.size) return i;
  }
  return null;
}

/** Tap an item to take it in hand; tap it again to put it down. */
export function toggleSelect(state, itemId) {
  state.selectedItem = state.selectedItem === itemId ? null : itemId;
}
