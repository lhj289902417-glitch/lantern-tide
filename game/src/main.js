// main.js — Lantern Tide game logic: cast, wait, strike, reel, sell, upgrade.
// The day runs dawn to dusk; every catch is counted in the log and the purse.

import { SPECIES, BAITS, UPGRADES, QUESTS, rollSpecies, rollWeight, fishValue, speciesById } from './species.js';
import { drawScene, tabButtons, shopButtons, W, H, SCENE_W, WATER_Y, ROD_TIP } from './render.js';
import { initAudio, setMuted, isMuted, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

// Small seeded RNG so staged screenshot scenes are identical every load.
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rng = Math.random;
const DAY_SECONDS = 430; // one dawn-to-dusk day of active fishing

const state = {
  phase: 'title',
  phaseAge: 0,
  paused: false,
  day: 1,
  dayProgress: 0.04,
  coins: 40,
  caught: 0,
  totalKg: 0,
  earnedToday: 0,
  log: [],
  quests: [],
  tab: 'log',
  baitIndex: 0,
  ownedBaits: ['worm'],
  levels: { rod: 0, line: 0, boat: 0 },
  power: 0,
  powerDir: 1,
  holding: false,
  bobber: { x: ROD_TIP.x, y: ROD_TIP.y + 44 },
  castFrom: null,
  castTo: null,
  biteIn: 0,
  nibbleIn: 0,
  biteWindow: 0,
  hooked: null,
  tension: 0,
  safeZone: [0.32, 0.72],
  snapTimer: 0,
  slackTimer: 0,
  lastCatch: null,
  bestToday: null,
  bestKg: 0,
  totalCaughtAll: 0,
  toast: '',
  toastAge: 99,
  prompt: '',
  hover: null,
  ambient: [],
  ripples: [],
  particles: [],
  titleFish: [speciesById('perch'), speciesById('koi'), speciesById('moonfish')],
};

function freshQuests() {
  return QUESTS.map((q) => ({ ...q, progress: 0, done: false }));
}
state.quests = freshQuests();

function save() {
  try {
    localStorage.setItem('lantern-tide', JSON.stringify({
      coins: state.coins, day: state.day, levels: state.levels,
      ownedBaits: state.ownedBaits, baitIndex: state.baitIndex,
      bestKg: state.bestKg, totalCaughtAll: state.totalCaughtAll,
    }));
  } catch (e) { /* private mode: play on without saving */ }
}
function load() {
  try {
    const raw = localStorage.getItem('lantern-tide');
    if (!raw) return;
    const d = JSON.parse(raw);
    state.coins = d.coins ?? state.coins;
    state.day = d.day ?? 1;
    state.levels = { ...state.levels, ...(d.levels || {}) };
    state.ownedBaits = d.ownedBaits || ['worm'];
    state.baitIndex = d.baitIndex || 0;
    state.bestKg = d.bestKg || 0;
    state.totalCaughtAll = d.totalCaughtAll || 0;
  } catch (e) { /* corrupted save: start fresh */ }
}
load();

function toast(message) {
  state.toast = message;
  state.toastAge = 0;
}
function setPhase(phase) {
  state.phase = phase;
  state.phaseAge = 0;
}
function bait() { return BAITS[state.baitIndex]; }
function safeZone() {
  const line = state.levels.line;
  return [Math.max(0.16, 0.34 - line * 0.045), Math.min(0.9, 0.7 + line * 0.05)];
}

function spawnAmbient() {
  state.ambient = [];
  for (let i = 0; i < 10; i++) {
    const species = SPECIES[Math.floor(rng() * 8)];
    state.ambient.push({
      species,
      x: 80 + rng() * (SCENE_W - 160),
      y: WATER_Y + 46 + rng() * 290,
      len: 44 + rng() * 74,
      dir: rng() < 0.5 ? 1 : -1,
      speed: 9 + rng() * 22,
      depth: rng(),
      phase: rng() * 9,
    });
  }
}
spawnAmbient();

function ripple(x, y, life = 1.1) {
  state.ripples.push({ x, y, age: 0, life });
}
function splash(x, y, n = 16, colour = '#dff4fb') {
  for (let i = 0; i < n; i++) {
    state.particles.push({
      x, y,
      vx: (rng() - 0.5) * 190,
      vy: -60 - rng() * 170,
      r: 1.6 + rng() * 3,
      age: 0, life: 0.55 + rng() * 0.5,
      colour,
    });
  }
  ripple(x, y);
}

// ---- the fishing loop -------------------------------------------------------

function startCharge() {
  if (state.phase !== 'ready') return;
  state.power = 0;
  state.powerDir = 1;
  setPhase('charging');
}
function releaseCast() {
  if (state.phase !== 'charging') return;
  const reach = 430 + state.levels.rod * 46;
  const targetX = Math.min(SCENE_W - 34, 392 + state.power * reach);
  state.castFrom = { x: ROD_TIP.x, y: ROD_TIP.y };
  state.castTo = { x: targetX, y: WATER_Y + 8 + state.power * 26 };
  state.bobber = { ...state.castFrom };
  setPhase('casting');
  sfx.cast();
}
function landBobber() {
  state.bobber = { ...state.castTo };
  splash(state.bobber.x, state.bobber.y, 14);
  sfx.splash();
  const depth01 = Math.min(1, Math.max(0, (state.castTo.x - 392) / 500));
  state.castDepth = depth01;
  state.biteIn = (2.4 + rng() * 4.2) / bait().lure;
  state.nibbleIn = 0.9 + rng() * 1.6;
  setPhase('waiting');
}
function strike() {
  if (state.phase === 'waiting') {
    toast('Too soon — you scared it off!');
    splash(state.bobber.x, state.bobber.y, 8);
    sfx.escape();
    setPhase('ready');
    return;
  }
  if (state.phase !== 'bite') return;
  const species = rollSpecies(rng, state.castDepth ?? 0.4, bait(), state.levels.boat, state.dayProgress);
  const kg = rollWeight(rng, species);
  state.hooked = {
    species,
    kg,
    len: 74 + Math.min(120, kg * 13),
    x: state.bobber.x,
    y: state.bobber.y + 54 + species.depth * 120,
    dir: -1,
    distance: 7 + (state.bobber.x - 330) / 30,
    stamina: Math.min(1, 0.42 + species.rarity * 0.13 + kg * 0.016),
    surgeIn: 1.1 + rng() * 1.6,
    surging: false,
    surgeAge: 0,
  };
  state.tension = 0.42;
  state.safeZone = safeZone();
  state.snapTimer = 0;
  state.slackTimer = 0;
  splash(state.bobber.x, state.bobber.y, 26);
  sfx.hook();
  toast(`Hooked a ${species.name}!`);
  setPhase('reeling');
}
function loseFish(reason) {
  const f = state.hooked;
  if (f) splash(f.x, WATER_Y + 10, 22);
  state.hooked = null;
  if (reason === 'snap') { toast('The line snapped! Ease off in the red.'); sfx.snap(); }
  else { toast('It shook free in the slack. Keep tension green.'); sfx.escape(); }
  setPhase('ready');
}
function landFish() {
  const f = state.hooked;
  const value = fishValue(f.species, f.kg);
  const entry = {
    species: f.species,
    kg: f.kg,
    value,
    lengthCm: Math.round(16 + f.kg * 9 + f.species.rarity * 4),
    isRecord: f.kg > state.bestKg,
  };
  state.log.push(entry);
  state.caught++;
  state.totalCaughtAll++;
  state.totalKg += f.kg;
  state.coins += value;
  state.earnedToday += value;
  if (entry.isRecord) state.bestKg = f.kg;
  if (!state.bestToday || f.kg > state.bestToday.kg) state.bestToday = entry;
  state.lastCatch = entry;
  state.hooked = null;
  splash(330, WATER_Y + 6, 34, '#ffe9b0');
  sfx.catchFish(f.species.rarity);
  setTimeout(() => sfx.coin(), 420);
  updateQuests();
  save();
  setPhase('caught');
}
function updateQuests() {
  const metrics = {
    caught: state.caught,
    kg: state.totalKg,
    earned: state.earnedToday,
    rare: state.log.filter((e) => e.species.rarity >= 2).length,
  };
  for (const q of state.quests) {
    q.progress = metrics[q.metric] || 0;
    if (!q.done && q.progress >= q.goal) {
      q.done = true;
      state.coins += q.reward;
      state.earnedToday += q.reward;
      toast(`Quest done: ${q.text} (+${q.reward} coins)`);
      sfx.quest();
    }
  }
}
function endDay() {
  setPhase('summary');
  save();
}
function nextDay() {
  state.day++;
  state.dayProgress = 0.03;
  state.caught = 0;
  state.totalKg = 0;
  state.earnedToday = 0;
  state.log = [];
  state.bestToday = null;
  state.lastCatch = null;
  state.quests = freshQuests();
  state.tab = 'log';
  toast(`Day ${state.day} — first light on the cove.`);
  save();
  setPhase('ready');
}
function afterCatch() {
  if (state.dayProgress >= 1) endDay();
  else setPhase('ready');
}

// ---- shop -------------------------------------------------------------------

function buyBait(index) {
  const b = BAITS[index];
  if (state.ownedBaits.includes(b.id)) {
    state.baitIndex = index;
    toast(`${b.name} on the hook.`);
    sfx.click();
  } else if (state.coins >= b.price) {
    state.coins -= b.price;
    state.ownedBaits.push(b.id);
    state.baitIndex = index;
    toast(`Bought ${b.name} for ${b.price} coins.`);
    sfx.coin();
  } else {
    toast(`Need ${b.price - state.coins} more coins for ${b.name}.`);
    sfx.deny();
  }
  save();
}
function buyUpgrade(index) {
  const up = UPGRADES[index];
  const level = state.levels[up.id];
  if (level >= up.levels.length - 1) { toast(`${up.name} is already the finest there is.`); sfx.deny(); return; }
  const price = up.prices[level + 1];
  if (state.coins < price) { toast(`Need ${price - state.coins} more coins for the ${up.levels[level + 1]}.`); sfx.deny(); return; }
  state.coins -= price;
  state.levels[up.id]++;
  toast(`${up.levels[level + 1]} equipped!`);
  sfx.coin();
  save();
}

// ---- input ------------------------------------------------------------------

function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / rect.width * W,
    y: (event.clientY - rect.top) / rect.height * H,
  };
}
function press() {
  initAudio();
  if (state.paused) return;
  if (state.phase === 'title') { setPhase('ready'); toast('Hold to charge your first cast.'); return; }
  if (state.phase === 'caught') { if (state.phaseAge > 0.45) afterCatch(); return; }
  if (state.phase === 'summary') { if (state.phaseAge > 0.45) nextDay(); return; }
  if (state.phase === 'ready') startCharge();
  else if (state.phase === 'waiting' || state.phase === 'bite') strike();
}
function release() {
  if (state.phase === 'charging') releaseCast();
}
canvas.addEventListener('pointerdown', (event) => {
  const p = canvasPos(event);
  initAudio();
  if (p.x > SCENE_W) {
    for (const b of tabButtons()) {
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
        state.tab = b.id; sfx.click(); return;
      }
    }
    if (state.tab === 'shop') {
      for (const b of shopButtons(state)) {
        if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
          if (b.kind === 'bait') buyBait(b.index); else buyUpgrade(b.index);
          return;
        }
      }
    }
    return;
  }
  state.holding = true;
  press();
});
window.addEventListener('pointerup', () => {
  if (state.holding) release();
  state.holding = false;
});
canvas.addEventListener('pointermove', (event) => { state.hover = canvasPos(event); });

window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  const key = event.key.toLowerCase();
  if (key === ' ' || key === 'enter') {
    event.preventDefault();
    state.holding = true;
    press();
  } else if (key >= '1' && key <= '4') {
    initAudio();
    buyBait(Number(key) - 1);
  } else if (key === 'b') { state.tab = 'shop'; }
  else if (key === 'l') { state.tab = 'log'; }
  else if (key === 'p') { state.paused = !state.paused; }
  else if (key === 'm') { initAudio(); setMuted(!isMuted()); toast(isMuted() ? 'Sound off.' : 'Sound on.'); }
});
window.addEventListener('keyup', (event) => {
  if (event.key === ' ' || event.key === 'Enter') {
    if (state.holding) release();
    state.holding = false;
  }
});

// ---- simulation -------------------------------------------------------------

function update(dt, t) {
  state.phaseAge += dt;
  state.toastAge += dt;
  for (const f of state.ambient) {
    f.x += f.dir * f.speed * dt;
    f.y += Math.sin(t * 1.3 + f.phase) * 7 * dt;
    if (f.x > SCENE_W - 40) f.dir = -1;
    if (f.x < 60) f.dir = 1;
  }
  for (const r of state.ripples) r.age += dt;
  state.ripples = state.ripples.filter((r) => r.age < r.life);
  for (const p of state.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 520 * dt;
  }
  state.particles = state.particles.filter((p) => p.age < p.life);
  if (state.paused) return;

  const fishing = ['ready', 'charging', 'casting', 'waiting', 'bite', 'reeling'].includes(state.phase);
  if (fishing && state.dayProgress < 1) {
    state.dayProgress = Math.min(1, state.dayProgress + dt / DAY_SECONDS);
  }

  switch (state.phase) {
    case 'ready':
      state.prompt = state.dayProgress >= 1
        ? 'Dusk. Press Space to see the day\'s worth.'
        : `Hold SPACE / mouse to cast · bait: ${bait().name} (1-4) · B shop`;
      if (state.dayProgress >= 1 && state.holding) endDay();
      break;
    case 'charging':
      state.power += state.powerDir * dt / 1.05;
      if (state.power >= 1) { state.power = 1; state.powerDir = -1; }
      if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
      state.prompt = 'Release in the gold for deep water…';
      break;
    case 'casting': {
      const k = Math.min(1, state.phaseAge / 0.85);
      state.bobber.x = state.castFrom.x + (state.castTo.x - state.castFrom.x) * k;
      const arc = Math.sin(k * Math.PI) * 150;
      state.bobber.y = state.castFrom.y + (state.castTo.y - state.castFrom.y) * k - arc;
      state.prompt = '';
      if (k >= 1) landBobber();
      break;
    }
    case 'waiting': {
      state.prompt = 'Watch the bobber… strike only on the red !';
      state.biteIn -= dt;
      state.nibbleIn -= dt;
      if (state.nibbleIn <= 0 && state.biteIn > 0.7) {
        state.nibbleIn = 1 + rng() * 2.2;
        ripple(state.bobber.x, state.bobber.y + 4, 0.8);
        sfx.nibble();
        toast('A nibble… not yet.');
      }
      if (rng() < dt * 0.5) ripple(state.bobber.x + (rng() - 0.5) * 60, WATER_Y + 16 + rng() * 40, 1.4);
      if (state.biteIn <= 0) {
        state.biteWindow = 0.8 + state.levels.rod * 0.09;
        splash(state.bobber.x, state.bobber.y, 12);
        sfx.bite();
        setPhase('bite');
      }
      break;
    }
    case 'bite':
      state.prompt = 'STRIKE! Press Space / click NOW!';
      state.biteWindow -= dt;
      if (state.biteWindow <= 0) {
        toast('It spat the hook. Gone.');
        sfx.escape();
        setPhase('ready');
      }
      break;
    case 'reeling': {
      const f = state.hooked;
      state.prompt = 'HOLD to reel in the green · release when it surges';
      f.surgeIn -= dt;
      if (!f.surging && f.surgeIn <= 0) {
        f.surging = true;
        f.surgeAge = 0;
        sfx.strain();
      }
      if (f.surging) {
        f.surgeAge += dt;
        state.tension += dt * (0.34 + f.species.rarity * 0.05);
        f.distance += dt * 0.85;
        if (f.surgeAge > 0.85) {
          f.surging = false;
          f.surgeIn = 1.3 + rng() * 1.9 - f.species.rarity * 0.16;
        }
      }
      if (state.holding) {
        state.tension += dt * (0.62 - state.levels.rod * 0.045);
        if (rng() < dt * 14) sfx.reelTick();
      } else {
        state.tension -= dt * 0.78;
      }
      state.tension = Math.max(0, Math.min(1.05, state.tension));
      const [lo, hi] = state.safeZone;
      if (state.holding && state.tension >= lo && state.tension <= hi) {
        f.distance -= dt * (2.5 + state.levels.rod * 0.35) * (1.25 - f.stamina * 0.55);
        f.stamina = Math.max(0, f.stamina - dt * 0.05);
      }
      if (state.tension > 0.96) {
        state.snapTimer += dt;
        if (state.snapTimer > 0.55) { loseFish('snap'); break; }
      } else state.snapTimer = Math.max(0, state.snapTimer - dt * 2);
      if (state.tension < 0.07) {
        state.slackTimer += dt;
        if (state.slackTimer > 0.9) { loseFish('slack'); break; }
      } else state.slackTimer = Math.max(0, state.slackTimer - dt * 2);
      f.x = 330 + f.distance * 30;
      f.y = WATER_Y + 58 + f.species.depth * 130 + Math.sin(t * 7) * 9;
      f.dir = f.surging ? 1 : -1;
      state.bobber.x = f.x - 30;
      state.bobber.y = WATER_Y + 12;
      if (rng() < dt * 7) splash(f.x, WATER_Y + 8, 4);
      if (f.distance <= 1.1) landFish();
      break;
    }
    case 'caught':
      state.prompt = '';
      break;
    case 'summary':
      state.prompt = '';
      break;
    default:
      state.prompt = '';
  }
}

// ---- staged scenes for screenshots (?scene=cover|reel|catch|shop) ----------

function stageScene(name) {
  const seeded = mulberry32(20261214);
  const entries = [
    { species: speciesById('perch'), kg: 0.84 },
    { species: speciesById('trout'), kg: 1.62 },
    { species: speciesById('bream'), kg: 2.05 },
    { species: speciesById('pike'), kg: 3.41 },
    { species: speciesById('koi'), kg: 2.87 },
  ].map((e) => ({ ...e, value: fishValue(e.species, e.kg), lengthCm: 40, isRecord: false }));
  state.log = entries;
  state.caught = entries.length;
  state.totalKg = entries.reduce((sum, e) => sum + e.kg, 0);
  state.earnedToday = entries.reduce((sum, e) => sum + e.value, 0);
  state.coins = 386;
  state.bestKg = 3.41;
  state.totalCaughtAll = 23;
  state.levels = { rod: 1, line: 1, boat: 1 };
  state.ownedBaits = ['worm', 'shrimp'];
  state.baitIndex = 1;
  state.ambient.forEach((f, i) => { f.x = 140 + seeded() * 760; f.y = WATER_Y + 60 + seeded() * 260; f.dir = i % 2 ? 1 : -1; });
  updateQuests();
  state.coins = 386; // quest rewards are already in the purse in this staged day
  state.earnedToday = entries.reduce((sum, e) => sum + e.value, 0) + 295;
  if (name === 'cover') {
    state.dayProgress = 0.16;
    state.bobber = { x: 742, y: WATER_Y + 22 };
    state.castDepth = 0.72;
    state.biteWindow = 99;
    toast('Something big is under the bobber…');
    setPhase('bite');
  } else if (name === 'reel') {
    state.dayProgress = 0.52;
    const species = speciesById('koi');
    state.hooked = {
      species, kg: 2.87, len: 132, x: 690, y: WATER_Y + 128, dir: -1,
      distance: 12, stamina: 0.46, surgeIn: 99, surging: false, surgeAge: 0,
    };
    state.bobber = { x: 660, y: WATER_Y + 12 };
    state.tension = 0.55;
    state.safeZone = safeZone();
    state.holding = true;
    toast('Hooked a Lantern Koi!');
    setPhase('reeling');
  } else if (name === 'catch') {
    state.dayProgress = 0.78;
    state.lastCatch = { species: speciesById('moonfish'), kg: 3.24, value: fishValue(speciesById('moonfish'), 3.24), lengthCm: 58, isRecord: false };
    toast('A legend rises at dusk!');
    setPhase('caught');
    state.phaseAge = 1;
  } else if (name === 'shop') {
    state.dayProgress = 0.9;
    state.tab = 'shop';
    state.coins = 640;
    toast('Dusk gold. Time to gear up for tomorrow.');
    setPhase('ready');
  }
  state.prompt = state.phase === 'bite' ? 'STRIKE! Press Space / click NOW!'
    : state.phase === 'reeling' ? 'HOLD to reel in the green · release when it surges'
    : state.prompt;
}
const sceneParam = new URLSearchParams(window.location.search).get('scene');
if (sceneParam) stageScene(sceneParam);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!sceneParam) update(dt, now / 1000);
  else {
    // staged scenes: animate water and fish, freeze the game state
    state.toastAge = 0.4;
    for (const f of state.ambient) {
      f.x += f.dir * f.speed * dt;
      if (f.x > SCENE_W - 40) f.dir = -1;
      if (f.x < 60) f.dir = 1;
    }
    if (state.phase === 'bite' && state.ripples.length < 3 && Math.random() < dt * 2) {
      ripple(state.bobber.x, state.bobber.y + 4, 1.2);
    }
    for (const r of state.ripples) r.age += dt;
    state.ripples = state.ripples.filter((r) => r.age < r.life);
  }
  drawScene(ctx, state, now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
