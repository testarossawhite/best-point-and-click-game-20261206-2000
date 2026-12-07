// The Last Light of Marrow Bay — sound, all synthesised in WebAudio.
// No audio files, no network: waves, gull cries, the lamp's hum and the
// flint's strike are all oscillators and filtered noise, built on the fly.
// Everything is guarded: a headless screenshot run has no speakers and
// must never throw.

let ctx = null;
let ambient = null;

function audioContext() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext ?? window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch {
    return null;
  }
  return ctx;
}

/** Start the storm's bed — low waves and wind — after the first gesture. */
export function startAmbient() {
  const ac = audioContext();
  if (!ac || ambient) return;
  try {
    const length = ac.sampleRate * 2;
    const buffer = ac.createBuffer(1, length, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    const noise = ac.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    const gain = ac.createGain();
    gain.gain.value = 0.05;
    // The waves breathe: a slow swell on the gain, one swell per ~7 s.
    const lfo = ac.createOscillator();
    lfo.frequency.value = 0.14;
    const lfoGain = ac.createGain();
    lfoGain.gain.value = 0.025;
    lfo.connect(lfoGain);
    lfoGain.connect(gain.gain);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    noise.start();
    lfo.start();
    ambient = { noise, lfo };
  } catch {
    ambient = null;
  }
}

/** One short sound by name. Unknown names are silent, never an error. */
export function playSfx(name) {
  const ac = audioContext();
  if (!ac) return;
  try {
    if (ac.state === 'suspended') void ac.resume();
    const now = ac.currentTime;
    if (name === 'click') {
      blip(ac, now, 660, 0.05, 0.06);
    } else if (name === 'step') {
      blip(ac, now, 180, 0.04, 0.04);
    } else if (name === 'gull') {
      // A gull cry: two falling sawtooth squawks.
      for (let i = 0; i < 2; i += 1) {
        const osc = ac.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(1150, now + i * 0.16);
        osc.frequency.exponentialRampToValueAtTime(620, now + i * 0.16 + 0.13);
        const g = ac.createGain();
        g.gain.setValueAtTime(0.0001, now + i * 0.16);
        g.gain.exponentialRampToValueAtTime(0.12, now + i * 0.16 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.16 + 0.14);
        osc.connect(g);
        g.connect(ac.destination);
        osc.start(now + i * 0.16);
        osc.stop(now + i * 0.16 + 0.15);
      }
    } else if (name === 'flint') {
      // A strike: a burst of bright noise, then a soft low thump.
      const length = Math.floor(ac.sampleRate * 0.08);
      const buffer = ac.createBuffer(1, length, ac.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      const src = ac.createBufferSource();
      src.buffer = buffer;
      const filter = ac.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = 2500;
      const g = ac.createGain();
      g.gain.value = 0.25;
      src.connect(filter);
      filter.connect(g);
      g.connect(ac.destination);
      src.start(now);
    } else if (name === 'lamp') {
      // The lamp waking: a low hum that swells, with a bright shimmer on top.
      const osc = ac.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(110, now);
      osc.frequency.linearRampToValueAtTime(220, now + 1.2);
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.09, now + 0.9);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
      osc.connect(g);
      g.connect(ac.destination);
      osc.start(now);
      osc.stop(now + 2.5);
    } else if (name === 'unlock') {
      blip(ac, now, 520, 0.07, 0.08);
      blip(ac, now + 0.09, 780, 0.09, 0.08);
    }
  } catch {
    // Sound is garnish; a failure here must never stop the game.
  }
}

function blip(ac, when, freq, seconds, volume) {
  const osc = ac.createOscillator();
  osc.type = 'triangle';
  osc.frequency.value = freq;
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, when);
  g.gain.exponentialRampToValueAtTime(volume, when + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, when + seconds);
  osc.connect(g);
  g.connect(ac.destination);
  osc.start(when);
  osc.stop(when + seconds + 0.02);
}
