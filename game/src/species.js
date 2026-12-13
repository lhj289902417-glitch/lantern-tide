// species.js — the fish of Lantern Cove, the bait shelf, and the day's quests.
// Every name, colour and price here is invented for this game.

export const SPECIES = [
  // id, name, rarity(0 common..4 legendary), zone depth 0..1, minKg, maxKg, coins/kg, body, fin, pattern
  { id: 'minnow',   name: 'Pale Minnow',    rarity: 0, depth: 0.18, minKg: 0.08, maxKg: 0.35, rate: 14,  body: '#cfe3d8', fin: '#8fb8a4', pattern: 'plain' },
  { id: 'perch',    name: 'Amber Perch',    rarity: 0, depth: 0.30, minKg: 0.25, maxKg: 1.10, rate: 22,  body: '#e8b25c', fin: '#c47f2e', pattern: 'bars' },
  { id: 'dace',     name: 'Silver Dace',    rarity: 0, depth: 0.42, minKg: 0.30, maxKg: 1.40, rate: 26,  body: '#d7e6ee', fin: '#93b4c6', pattern: 'stripe' },
  { id: 'bream',    name: 'Moss Bream',     rarity: 1, depth: 0.55, minKg: 0.70, maxKg: 2.60, rate: 34,  body: '#9db87a', fin: '#6d8a4c', pattern: 'spots' },
  { id: 'trout',    name: 'Ember Trout',    rarity: 1, depth: 0.38, minKg: 0.60, maxKg: 2.40, rate: 48,  body: '#d98a5f', fin: '#a85a38', pattern: 'spots' },
  { id: 'pike',     name: 'Reed Pike',      rarity: 2, depth: 0.62, minKg: 1.40, maxKg: 5.20, rate: 55,  body: '#7fa36b', fin: '#4f7242', pattern: 'bars' },
  { id: 'carp',     name: 'Honey Carp',     rarity: 2, depth: 0.74, minKg: 1.80, maxKg: 6.50, rate: 44,  body: '#e0aa4e', fin: '#b37d2c', pattern: 'scales' },
  { id: 'catfish',  name: 'Velvet Catfish', rarity: 2, depth: 0.86, minKg: 2.20, maxKg: 8.00, rate: 52,  body: '#6d7f9e', fin: '#46587a', pattern: 'plain' },
  { id: 'koi',      name: 'Lantern Koi',    rarity: 3, depth: 0.48, minKg: 1.20, maxKg: 4.20, rate: 72, body: '#f2e3c8', fin: '#d96f4e', pattern: 'patches' },
  { id: 'sturgeon', name: 'Old Sturgeon',   rarity: 3, depth: 0.92, minKg: 4.00, maxKg: 14.0, rate: 62,  body: '#8a93a3', fin: '#5b6474', pattern: 'plates' },
  { id: 'moonfish', name: 'Moonfish',       rarity: 4, depth: 0.66, minKg: 1.50, maxKg: 3.80, rate: 145, body: '#e9ecff', fin: '#a9b4e8', pattern: 'glow' },
  { id: 'gilded',   name: 'Gilded Leviathan', rarity: 4, depth: 0.96, minKg: 6.00, maxKg: 18.0, rate: 175, body: '#f4c95d', fin: '#c9932b', pattern: 'glow' },
];

export const RARITY_NAMES = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
export const RARITY_COLOURS = ['#b8c9c2', '#7fd08a', '#5fb6e8', '#c792ea', '#ffd166'];

export const BAITS = [
  { id: 'worm',   name: 'Garden Worm',  price: 0,   lure: 1.0,  rareBoost: 0.0,  blurb: 'Reliable. Everything nibbles.' },
  { id: 'shrimp', name: 'Pink Shrimp',  price: 60,  lure: 1.25, rareBoost: 0.35, blurb: 'Faster bites, better fish.' },
  { id: 'lure',   name: 'Brass Spoon',  price: 160, lure: 1.1,  rareBoost: 0.9,  blurb: 'Flashy. Legends notice it.' },
  { id: 'pearl',  name: 'Moon Pearl',   price: 420, lure: 1.45, rareBoost: 1.6,  blurb: 'It glows. So do they.' },
];

export const UPGRADES = [
  { id: 'rod',  name: 'Rod',  levels: ['Bamboo Rod', 'Cedar Rod', 'Carbon Rod', 'Lantern Rod'],
    prices: [0, 90, 240, 520], blurb: 'Longer casts, calmer tension.', short: 'longer casts' },
  { id: 'line', name: 'Line', levels: ['Cotton Line', 'Braided Line', 'Silk Line', 'Starline'],
    prices: [0, 70, 190, 430], blurb: 'Wider safe tension zone.', short: 'wider green zone' },
  { id: 'boat', name: 'Lantern', levels: ['Candle Jar', 'Oil Lantern', 'Storm Lantern', 'Dawn Beacon'],
    prices: [0, 80, 210, 470], blurb: 'Draws rare fish to your light.', short: 'draws rare fish' },
];

export const QUESTS = [
  { id: 'first',  text: 'Land your first fish',        goal: 1,   metric: 'caught', reward: 25 },
  { id: 'five',   text: 'Catch 5 fish today',          goal: 5,   metric: 'caught', reward: 60 },
  { id: 'weight', text: 'Haul 10 kg in one day',       goal: 10,  metric: 'kg',     reward: 90 },
  { id: 'rare',   text: 'Catch a Rare or better',      goal: 1,   metric: 'rare',   reward: 120 },
  { id: 'rich',   text: 'Earn 400 coins in one day',   goal: 400, metric: 'earned', reward: 150 },
  { id: 'twelve', text: 'Catch 12 fish today',         goal: 12,  metric: 'caught', reward: 220 },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}

// Pick the fish that takes the bait: depth match, bait and lantern all tilt it.
export function rollSpecies(rng, depth01, bait, lanternLevel, dayProgress) {
  let total = 0;
  const weights = SPECIES.map((s) => {
    const depthFit = Math.max(0.04, 1 - Math.abs(s.depth - depth01) * 2.1);
    let w = depthFit * Math.pow(0.42, s.rarity);
    if (s.rarity >= 2) w *= 1 + bait.rareBoost * 0.55 + lanternLevel * 0.22;
    if (s.rarity === 4) w *= 0.35 + dayProgress * 0.9; // legends stir late in the day
    total += w;
    return w;
  });
  let roll = rng() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

export function rollWeight(rng, species) {
  const t = Math.pow(rng(), 1.6); // most fish are modest, a few are monsters
  return species.minKg + (species.maxKg - species.minKg) * t;
}

export function fishValue(species, kg) {
  return Math.max(2, Math.round(species.rate * kg * (1 + species.rarity * 0.12)));
}
