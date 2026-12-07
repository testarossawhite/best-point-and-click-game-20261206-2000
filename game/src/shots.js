// The Last Light of Marrow Bay — staged screenshot scenes behind ?shot=1..4.
// Each one sets the world directly to a real moment of the story (the
// same states a player reaches by playing), freezes the storm's clock so
// the frame is identical on every run, and leaves a sticky dialogue line
// on screen. Shot 1 is the cover.

import { speak } from './dialogue.js';

function base(state, time) {
  state.frozen = true;
  state.time = time;
  state.elara.walking = false;
  state.elara.step = 0.6;
  state.selectedItem = null;
  state.hoverHotspot = null;
  state.focusIndex = -1;
  state.pendingAction = null;
}

/** Stage shot `name` ("1".."4") on a fresh world; anything else is shot 1. */
export function stageShot(name, state) {
  if (name === '2') {
    // Mid-puzzle: the gull is fed and following, the key is won, the
    // chest stands open, the cloth is in the pack.
    state.flags.gullFed = true;
    state.flags.keyGot = true;
    state.flags.fishTaken = true;
    state.flags.chestOpen = true;
    state.flags.clothGot = true;
    state.gull.fed = true;
    // Staged on the rail beside Elara, not on the deck: the deck spot
    // the following gull walks to sits behind the dialogue box, so in
    // the frame the fed gull would be invisible. Perched on the rail
    // it is in the shot, and the line still says it follows her.
    state.gull.follows = false;
    state.gull.onRail = true;
    state.gull.x = 884;
    state.gull.y = 414;
    state.inventory = [
      { id: 'oil', name: 'Oil can' },
      { id: 'flint', name: 'Flint striker' },
      { id: 'key', name: 'Brass key' },
      { id: 'cloth', name: 'Lens cloth' },
    ];
    state.elara.x = 620;
    state.elara.targetX = 620;
    state.elara.facing = 1;
    state.log.push('Traded a fish for the brass key. The gull took the fish and now follows me everywhere.');
    state.log.push('The chest gave up its lens cloth. The old keeper kept it wrapped in oilskin.');
    base(state, 42);
    speak(state, 'Gull', 'Kree! Kree! (Translation: you fed me, so I follow you now. That is the whole law of gulls.)', true);
    return;
  }
  if (name === '3') {
    // Inventory in use: the lamp is oiled, the lens polished, the flint
    // in hand and the lamp waiting for its spark.
    state.flags.gullFed = true;
    state.flags.keyGot = true;
    state.flags.fishTaken = true;
    state.flags.chestOpen = true;
    state.flags.clothGot = true;
    state.flags.lampOiled = true;
    state.flags.lensPolished = true;
    state.gull.fed = true;
    // Staged on the rail beside Elara (see shot 2): the deck spot the
    // following gull walks to sits behind the dialogue box.
    state.gull.follows = false;
    state.gull.onRail = true;
    state.gull.x = 884;
    state.gull.y = 414;
    state.inventory = [
      { id: 'oil', name: 'Oil can' },
      { id: 'flint', name: 'Flint striker' },
      { id: 'key', name: 'Brass key' },
      { id: 'cloth', name: 'Lens cloth' },
    ];
    state.selectedItem = 'flint';
    state.elara.x = 600;
    state.elara.targetX = 600;
    state.elara.facing = 1;
    state.hoverHotspot = 'lamp';
    state.log.push('Oil in the reservoir. The lamp is ready to drink fire — once her lens is clean.');
    state.log.push('Lens polished until it caught the dusk and threw it back. She is ready for the spark.');
    base(state, 87);
    // base() clears the hand and the hover; this shot is the flint in
    // hand over the lamp, so put both back after staging.
    state.selectedItem = 'flint';
    state.hoverHotspot = 'lamp';
    speak(state, 'Elara', 'Oiled and polished. Now — one good spark from the flint, and she burns.', true);
    return;
  }
  if (name === '4') {
    // The ending: the lamp is lit, the beam sweeps the sea, the ship turns.
    state.flags.gullFed = true;
    state.flags.keyGot = true;
    state.flags.fishTaken = true;
    state.flags.chestOpen = true;
    state.flags.clothGot = true;
    state.flags.lampOiled = true;
    state.flags.lensPolished = true;
    state.flags.lampLit = true;
    state.flags.ended = true;
    state.gull.fed = true;
    // Staged on the rail beside Elara (see shot 2): the deck spot the
    // following gull walks to sits behind the dialogue box.
    state.gull.follows = false;
    state.gull.onRail = true;
    state.gull.x = 884;
    state.gull.y = 414;
    state.inventory = [
      { id: 'oil', name: 'Oil can' },
      { id: 'flint', name: 'Flint striker' },
      { id: 'key', name: 'Brass key' },
      { id: 'cloth', name: 'Lens cloth' },
    ];
    state.elara.x = 560;
    state.elara.targetX = 560;
    state.elara.facing = 1;
    state.log.push('The lamp is lit. The beam is out, and the ship is turning. Marrow Bay keeps its light.');
    base(state, 131);
    speak(state, 'Elara', 'SPARK — and the great lamp wakes! The beam sweeps out over the black water. The ship turns. She is safe!', true);
    return;
  }
  // Shot 1, arrival: Elara steps onto the deck, lamp dry, gull on the rail.
  state.elara.x = 330;
  state.elara.targetX = 330;
  state.elara.facing = 1;
  base(state, 6);
  speak(state, 'Elara', 'Storm coming in, lamp dry, and the supply ship due before midnight. Right then — light the lamp, or the rocks eat her.', true);
}
