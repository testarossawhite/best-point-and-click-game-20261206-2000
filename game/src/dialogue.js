// The Last Light of Marrow Bay — dialogue lines and the keeper's logbook.
// The logbook remembers what Elara has done; the dialogue box says what
// she thinks about it right now.

import { DIALOGUE_SECONDS } from './config.js';

/** Put a line in the dialogue box. Sticky lines (staged screenshots) never fade. */
export function speak(state, speaker, text, sticky = false) {
  state.dialogue = { speaker, text, sticky, until: state.time + DIALOGUE_SECONDS };
}

/** A dialogue line is live while its time lasts, or forever when sticky. */
export function currentDialogue(state) {
  const d = state.dialogue;
  if (!d) return null;
  if (!d.sticky && state.time > d.until) return null;
  return d;
}

/** Append a line to the keeper's log; the logbook hotspot reads the last one. */
export function addLogEntry(state, text) {
  state.log.push(text);
}

/** The opening line of the night, spoken as the player arrives. */
export function openingLine(state) {
  speak(state, 'Elara', 'Storm coming in, lamp dry, and the supply ship due before midnight. Right then — light the lamp, or the rocks eat her.');
}
