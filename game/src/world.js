// The Last Light of Marrow Bay — the world: state, hotspots, puzzle chain,
// and the gull's memory. No drawing here; render.js paints what this file
// decides, input.js asks it what a click means.

import { ELARA_START_X, FLOOR_Y, HOTSPOT_LAYOUT, WALK_SPEED } from './config.js';
import { addLogEntry, speak } from './dialogue.js';

// One hotspot: what it is called, what the cursor promises, where it
// lives, and what happens when Elara reaches it (or uses an item on it).
export const HOTSPOTS = [
  { id: 'telescope', label: 'Brass telescope', verb: 'Look', ...HOTSPOT_LAYOUT.telescope },
  { id: 'lamp', label: 'The great lamp', verb: 'Use', ...HOTSPOT_LAYOUT.lamp },
  { id: 'chest', label: 'Locked sea-chest', verb: 'Open', ...HOTSPOT_LAYOUT.chest },
  { id: 'gull', label: 'Gull on the rail', verb: 'Talk', ...HOTSPOT_LAYOUT.gull },
  { id: 'chart', label: 'Tide chart', verb: 'Read', ...HOTSPOT_LAYOUT.chart },
  { id: 'logbook', label: "Keeper's logbook", verb: 'Read', ...HOTSPOT_LAYOUT.logbook },
  { id: 'bucket', label: 'Bucket of fish', verb: 'Take', ...HOTSPOT_LAYOUT.bucket },
];

export function hotspotById(id) {
  return HOTSPOTS.find((h) => h.id === id) ?? null;
}

/** A fresh night: lamp dry, key stolen, ship on its way to the rocks. */
export function createWorld() {
  return {
    time: 0,
    frozen: false, // staged screenshots freeze the rain and the waves
    elara: { x: ELARA_START_X, y: FLOOR_Y, targetX: ELARA_START_X, facing: 1, walking: false, step: 0 },
    flags: {
      lampOiled: false,
      gullFed: false,
      keyGot: false,
      chestOpen: false,
      clothGot: false,
      lensPolished: false,
      lampLit: false,
      fishTaken: false,
      ended: false,
    },
    // The gull: where it is, and what it remembers about Elara.
    gull: { x: HOTSPOT_LAYOUT.gull.x, y: HOTSPOT_LAYOUT.gull.y, onRail: true, fed: false, follows: false },
    inventory: [
      { id: 'oil', name: 'Oil can' },
      { id: 'flint', name: 'Flint striker' },
    ],
    selectedItem: null,
    hoverHotspot: null,
    focusIndex: -1,
    pendingAction: null, // { kind: 'interact'|'use', hotspotId, itemId }
    dialogue: null, // { speaker, text, sticky }
    log: [],
  };
}

export function hasItem(state, id) {
  return state.inventory.some((item) => item.id === id);
}

export function giveItem(state, item) {
  if (!hasItem(state, item.id)) state.inventory.push(item);
}

export function takeItem(state, id) {
  state.inventory = state.inventory.filter((item) => item.id !== id);
  if (state.selectedItem === id) state.selectedItem = null;
}

/** Point Elara at a floor position; she walks there, then does the pending action. */
export function walkTo(state, x, pendingAction = null) {
  state.elara.targetX = Math.max(60, Math.min(1220, x));
  state.pendingAction = pendingAction;
}

/** Elara's step, the gull's memory, and the storm's clock. */
export function update(state, dt) {
  if (!state.frozen) state.time += dt;
  const e = state.elara;
  const dx = e.targetX - e.x;
  if (Math.abs(dx) > 4) {
    const step = Math.sign(dx) * WALK_SPEED * dt;
    e.x += Math.abs(step) > Math.abs(dx) ? dx : step;
    e.facing = Math.sign(dx);
    e.walking = true;
    e.step += dt * 9;
  } else {
    e.x = e.targetX;
    e.walking = false;
    if (state.pendingAction) {
      const action = state.pendingAction;
      state.pendingAction = null;
      if (action.kind === 'use') useItemOn(state, action.itemId, action.hotspotId);
      else interact(state, action.hotspotId);
    }
  }
  // A fed gull remembers the hand that fed it: it leaves the rail and
  // hops along the deck a little behind Elara, watching her work.
  if (state.gull.follows) {
    const gx = e.x - 64 * e.facing;
    state.gull.x += (gx - state.gull.x) * Math.min(1, dt * 2.2);
    state.gull.y = FLOOR_Y - 14;
    state.gull.onRail = false;
  }
}

/**
 * What a click on a hotspot does when Elara gets there. Every line is
 * written for the state the player is actually in, so the keeper's
 * voice changes as the night changes.
 */
export function interact(state, hotspotId) {
  const f = state.flags;
  switch (hotspotId) {
    case 'telescope': {
      if (f.lampLit) speak(state, 'Elara', 'There — the ship is turning away from the rocks. She saw the beam. She is safe.');
      else speak(state, 'Elara', 'The supply ship, out past the breakers. If she comes in blind tonight, the rocks will have her.');
      break;
    }
    case 'lamp': {
      if (f.lampLit) {
        speak(state, 'Elara', 'The beam is out. Marrow Bay keeps its light tonight.');
      } else if (!f.lampOiled) {
        speak(state, 'Elara', 'The great lamp is dry as bone. The oil can should fill her — if I can reach the reservoir.');
      } else if (!f.lensPolished) {
        speak(state, 'Elara', 'Oil in, but the lens is filmed with salt. A spark now would only smoulder. It needs a proper polish first.');
      } else {
        speak(state, 'Elara', 'Oiled and polished. Now — one good spark from the flint, and she burns.');
      }
      break;
    }
    case 'chest': {
      if (f.chestOpen) {
        speak(state, 'Elara', 'The sea-chest stands open. Everything of use is already in my hands.');
      } else if (!f.keyGot) {
        speak(state, 'Elara', 'Locked tight. And the brass key? That thieving gull snatched it this morning. I saw the glint go.');
      } else {
        f.chestOpen = true;
        giveItem(state, { id: 'cloth', name: 'Lens cloth' });
        f.clothGot = true;
        addLogEntry(state, 'The chest gave up its lens cloth. The old keeper kept it wrapped in oilskin.');
        speak(state, 'Elara', 'Open! The lens cloth — soft as a sigh, and it still smells of the old keeper’s oilskin.');
      }
      break;
    }
    case 'gull': {
      if (!f.gullFed) {
        speak(state, 'Gull', 'SKRAAAK! (Translation: the key is mine now, keeper. It shines. I keep shiny things.)');
      } else {
        speak(state, 'Gull', 'Kree! Kree! (Translation: you fed me, so I follow you now. That is the whole law of gulls.)');
      }
      break;
    }
    case 'chart': {
      if (f.lampLit) speak(state, 'Elara', 'High tide at midnight — the ship rides the flood straight past the rocks now. The chart can rest.');
      else speak(state, 'Elara', 'Tide chart: high water at midnight, and the flood runs the ship straight onto the rocks. No time to waste.');
      break;
    }
    case 'logbook': {
      const entries = state.log.length;
      if (entries === 0) speak(state, 'Elara', 'Day 412. Storm coming in. Lamp dry, key stolen, ship due tonight. The log does not lie: tonight I earn my keep.');
      else speak(state, 'Logbook', state.log[state.log.length - 1]);
      break;
    }
    case 'bucket': {
      if (!f.fishTaken) {
        f.fishTaken = true;
        giveItem(state, { id: 'fish', name: 'Silver fish' });
        speak(state, 'Elara', 'A silver fish, still cold from the bucket. The gull has been eyeing it all evening. Hmm.');
      } else {
        speak(state, 'Elara', 'Empty bucket, and the deck smells of the sea. Nothing left to offer.');
      }
      break;
    }
    default:
      break;
  }
}

/**
 * Using an inventory object on a hotspot. The chain is the story, in
 * order: oil, then the gull's trade, then the chest, then polish, then fire.
 */
export function useItemOn(state, itemId, hotspotId) {
  const f = state.flags;
  if (itemId === 'oil' && hotspotId === 'lamp') {
    if (f.lampOiled) {
      speak(state, 'Elara', 'She is already full. No sense drowning her.');
    } else {
      f.lampOiled = true;
      addLogEntry(state, 'Oil in the reservoir. The lamp is ready to drink fire — once her lens is clean.');
      speak(state, 'Elara', 'Oil glugs into the reservoir, dark and slow. She is ready to drink fire.');
    }
    return;
  }
  if (itemId === 'fish' && hotspotId === 'gull') {
    if (f.gullFed) {
      speak(state, 'Elara', 'He is fed and following me like a small grey shadow. No more fish needed.');
    } else {
      f.gullFed = true;
      f.keyGot = true;
      takeItem(state, 'fish');
      giveItem(state, { id: 'key', name: 'Brass key' });
      state.gull.fed = true;
      state.gull.follows = true;
      addLogEntry(state, 'Traded a fish for the brass key. The gull took the fish and now follows me everywhere.');
      speak(state, 'Gull', 'Kree! (Translation: a fair trade! The key is yours. I shall follow you now. This is the law.)');
    }
    return;
  }
  if (itemId === 'key' && hotspotId === 'chest') {
    if (f.chestOpen) speak(state, 'Elara', 'Already open — the key has done its work.');
    else interact(state, 'chest');
    return;
  }
  if (itemId === 'cloth' && hotspotId === 'lamp') {
    if (f.lampLit) {
      speak(state, 'Elara', 'She is burning bright. No cloth needed now.');
    } else if (f.lensPolished) {
      speak(state, 'Elara', 'The lens already shines like a second moon. One more rub would be showing off.');
    } else {
      f.lensPolished = true;
      addLogEntry(state, 'Lens polished until it caught the dusk and threw it back. She is ready for the spark.');
      speak(state, 'Elara', 'Round and round, until the lens catches the dusk and throws it back at me. She shines like a second moon.');
    }
    return;
  }
  if (itemId === 'flint' && hotspotId === 'lamp') {
    if (f.lampLit) {
      speak(state, 'Elara', 'She is already burning. The night is lit.');
    } else if (!f.lampOiled) {
      speak(state, 'Elara', 'A spark in a dry lamp is just a spark. She needs oil first.');
    } else if (!f.lensPolished) {
      speak(state, 'Elara', 'A spark — but the salt-filmed lens swallows it. Polish her first, then fire.');
    } else {
      f.lampLit = true;
      f.ended = true;
      addLogEntry(state, 'The lamp is lit. The beam is out, and the ship is turning. Marrow Bay keeps its light.');
      speak(state, 'Elara', 'SPARK — and the great lamp wakes! The beam sweeps out over the black water. The ship turns. She is safe!');
    }
    return;
  }
  // Anything else: the world answers with a shrug, in character.
  const item = state.inventory.find((i) => i.id === itemId);
  const spot = hotspotById(hotspotId);
  speak(state, 'Elara', `The ${item ? item.name.toLowerCase() : 'thing'} does nothing useful with the ${spot ? spot.label.toLowerCase() : 'that'}. Wrong tool for the job.`);
}
