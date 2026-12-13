// audio.js — every sound is synthesized with WebAudio; no audio files ship.
// A soft plucked-string loop under the water, plus one-shots for the action.

let ctx = null;
let master = null;
let muted = false;
let musicTimer = null;
let chordStep = 0;

const CHORDS = [
  [196.0, 246.9, 293.7, 392.0],   // G
  [174.6, 220.0, 261.6, 349.2],   // F
  [164.8, 196.0, 246.9, 329.6],   // Em
  [146.8, 220.0, 293.7, 440.0],   // D
];

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.55;
  master.connect(ctx.destination);
  startMusic();
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.55;
}
export function isMuted() { return muted; }

function tone(freq, dur, type, gain, slideTo) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noiseBurst(dur, gain, lowpass) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(master);
  src.start(t);
}

function pluck(freq, gain) {
  tone(freq, 1.6, 'triangle', gain);
  tone(freq * 2, 0.7, 'sine', gain * 0.35);
}

function startMusic() {
  if (musicTimer) return;
  const tick = () => {
    if (!ctx) return;
    const chord = CHORDS[chordStep % CHORDS.length];
    pluck(chord[0] / 2, 0.10);
    chord.forEach((f, i) => setTimeout(() => pluck(f, 0.055), 240 * i + Math.random() * 60));
    if (chordStep % 2 === 0) noiseBurst(1.8, 0.016, 500); // lapping water
    chordStep++;
    musicTimer = setTimeout(tick, 3400);
  };
  tick();
}

export const sfx = {
  cast()    { noiseBurst(0.35, 0.10, 2400); tone(660, 0.25, 'sine', 0.03, 1180); },
  splash()  { noiseBurst(0.4, 0.16, 900); },
  nibble()  { tone(880, 0.09, 'sine', 0.05); },
  bite()    { tone(1245, 0.14, 'square', 0.045); setTimeout(() => tone(1568, 0.18, 'square', 0.045), 110); },
  hook()    { noiseBurst(0.25, 0.14, 1600); tone(392, 0.2, 'triangle', 0.08, 587); },
  reelTick(){ tone(1500 + Math.random() * 500, 0.04, 'square', 0.018); },
  strain()  { tone(98, 0.3, 'sawtooth', 0.05, 82); },
  snap()    { noiseBurst(0.18, 0.2, 3200); tone(880, 0.35, 'sine', 0.06, 220); },
  escape()  { noiseBurst(0.5, 0.12, 700); tone(523, 0.4, 'sine', 0.05, 330); },
  catchFish(rarity) {
    const base = [523, 659, 784, 1047];
    base.forEach((f, i) => setTimeout(() => pluck(f, 0.09), i * 110));
    if (rarity >= 3) setTimeout(() => pluck(1568, 0.1), 470);
    noiseBurst(0.45, 0.10, 1100);
  },
  coin()    { tone(1319, 0.12, 'square', 0.035); setTimeout(() => tone(1760, 0.22, 'square', 0.035), 80); },
  quest()   { [784, 988, 1175].forEach((f, i) => setTimeout(() => pluck(f, 0.08), i * 120)); },
  click()   { tone(740, 0.06, 'sine', 0.04); },
  deny()    { tone(196, 0.22, 'triangle', 0.07, 164); },
};
