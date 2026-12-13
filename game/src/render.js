// render.js — all of Lantern Tide is drawn on one canvas: sky, cove, dock,
// fisher, fish, HUD, catch log, shop and overlays. No images ship with the game.

import { BAITS, UPGRADES, RARITY_NAMES, RARITY_COLOURS } from './species.js';

export const W = 1280;
export const H = 720;
export const SCENE_W = 958;
export const WATER_Y = 332;
export const DOCK_X = 238;
export const ROD_TIP = { x: 318, y: 196 };

const INK = '#eaf4f2';
const DIM = '#9fc3bd';
const GOLD = '#ffd166';
const PANEL = '#0d2b38';

function lerp(a, b, t) { return a + (b - a) * t; }
function mix(c1, c2, t) {
  const p = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const a = p(c1), b = p(c2);
  return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join(',')})`;
}
// Sky keyframes across the day: dawn, morning, noon, gold, dusk.
const SKY = [
  { top: '#2c4a72', mid: '#e88ca0', low: '#ffd9a0', water: '#1d5f74', deep: '#0d3348' },
  { top: '#4a90c4', mid: '#9fd3e8', low: '#e8f4e2', water: '#1f7a8c', deep: '#0f4258' },
  { top: '#3d8fd1', mid: '#a8dcf0', low: '#f2f7e8', water: '#1b8aa0', deep: '#0e4a63' },
  { top: '#5a6fb0', mid: '#f0a868', low: '#ffd98a', water: '#1d6a80', deep: '#10394f' },
  { top: '#232c52', mid: '#8a5a7d', low: '#e88a5f', water: '#174a63', deep: '#0a2a3f' },
];
function skyAt(t) {
  const seg = Math.min(3, Math.floor(t * 4));
  const f = t * 4 - seg;
  const a = SKY[seg], b = SKY[seg + 1];
  const out = {};
  for (const k of Object.keys(a)) out[k] = mix(a[k], b[k], f);
  return out;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function text(ctx, s, x, y, size, colour, align = 'left', weight = '600') {
  ctx.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.fillStyle = colour;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

export function drawFish(ctx, x, y, len, species, flip = 1, wiggle = 0) {
  const hgt = len * 0.36;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip, 1);
  ctx.rotate(Math.sin(wiggle) * 0.08);
  // tail
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  const sway = Math.sin(wiggle * 2.2) * len * 0.06;
  ctx.moveTo(-len * 0.42, 0);
  ctx.lineTo(-len * 0.66, -hgt * 0.62 + sway);
  ctx.lineTo(-len * 0.60, sway * 0.4);
  ctx.lineTo(-len * 0.66, hgt * 0.62 + sway);
  ctx.closePath();
  ctx.fill();
  // body
  const grad = ctx.createLinearGradient(0, -hgt / 2, 0, hgt / 2);
  grad.addColorStop(0, species.body);
  grad.addColorStop(1, species.fin);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(0, 0, len * 0.5, hgt * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // pattern
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 0, len * 0.5, hgt * 0.5, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = species.fin;
  if (species.pattern === 'bars' || species.pattern === 'plates') {
    for (let i = -2; i <= 2; i++) ctx.fillRect(i * len * 0.16 - 3, -hgt / 2, 6, hgt);
  } else if (species.pattern === 'spots' || species.pattern === 'patches') {
    const spots = [[-0.28, -0.12], [-0.05, 0.14], [0.16, -0.16], [0.3, 0.1], [-0.16, 0.18]];
    for (const [sx, sy] of spots) {
      ctx.beginPath();
      ctx.arc(sx * len, sy * hgt, len * 0.07, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'stripe') {
    ctx.fillRect(-len / 2, -2, len, 5);
  } else if (species.pattern === 'scales') {
    ctx.strokeStyle = species.fin;
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(-len * 0.3 + i * len * 0.15, 0, hgt * 0.3, -1.1, 1.1);
      ctx.stroke();
    }
  } else if (species.pattern === 'glow') {
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = '#fff6d8';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(-len * 0.3 + i * len * 0.2, Math.sin(i * 2.1) * hgt * 0.16, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  // dorsal fin, gill, eye, mouth
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.12, -hgt * 0.42);
  ctx.quadraticCurveTo(len * 0.05, -hgt * 0.78, len * 0.2, -hgt * 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,40,50,.45)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(len * 0.26, 0, hgt * 0.34, -1.2, 1.2);
  ctx.stroke();
  ctx.fillStyle = '#12242e';
  ctx.beginPath();
  ctx.arc(len * 0.36, -hgt * 0.12, Math.max(2, len * 0.035), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(len * 0.375, -hgt * 0.16, Math.max(1, len * 0.014), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSky(ctx, s, t) {
  const sky = skyAt(s.dayProgress);
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, sky.top);
  grad.addColorStop(0.62, sky.mid);
  grad.addColorStop(1, sky.low);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, SCENE_W, WATER_Y);
  // sun travels an arc; it is the day clock you can see
  const sunX = lerp(90, SCENE_W - 110, s.dayProgress);
  const sunY = WATER_Y - 40 - Math.sin(s.dayProgress * Math.PI) * 215;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 130);
  glow.addColorStop(0, 'rgba(255,236,180,.95)');
  glow.addColorStop(0.25, 'rgba(255,205,120,.45)');
  glow.addColorStop(1, 'rgba(255,205,120,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 140, sunY - 140, 280, 280);
  ctx.fillStyle = '#fff3cf';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 27, 0, Math.PI * 2);
  ctx.fill();
  // clouds drift
  ctx.fillStyle = 'rgba(255,255,255,.72)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 197 + t * (4 + i)) % (SCENE_W + 240)) - 120;
    const cy = 44 + (i % 3) * 42;
    const sc = 0.7 + (i % 4) * 0.22;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52 * sc, 15 * sc, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34 * sc, cy + 4, 38 * sc, 12 * sc, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 36 * sc, cy + 5, 34 * sc, 11 * sc, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // far hills, two layers
  const hill = (base, amp, colour, seed) => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(0, WATER_Y);
    for (let x = 0; x <= SCENE_W; x += 16) {
      const y = base - Math.abs(Math.sin(x * 0.006 + seed)) * amp - Math.sin(x * 0.02 + seed * 2) * 9;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(SCENE_W, WATER_Y);
    ctx.closePath();
    ctx.fill();
  };
  hill(WATER_Y - 46, 96, 'rgba(70,110,120,.55)', 1.7);
  hill(WATER_Y - 8, 58, 'rgba(43,88,84,.8)', 4.2);
  // pine silhouettes on the near hill
  ctx.fillStyle = 'rgba(26,64,58,.9)';
  for (let i = 0; i < 26; i++) {
    const x = 24 + i * 37 + Math.sin(i * 7.3) * 9;
    const y = WATER_Y - 14 - Math.abs(Math.sin(x * 0.006 + 4.2)) * 44;
    const hgt = 22 + (i % 5) * 6;
    ctx.beginPath();
    ctx.moveTo(x, y - hgt);
    ctx.lineTo(x - 8, y);
    ctx.lineTo(x + 8, y);
    ctx.closePath();
    ctx.fill();
  }
  // birds
  ctx.strokeStyle = 'rgba(30,50,66,.75)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const bx = ((i * 260 + t * 22) % (SCENE_W + 120)) - 60;
    const by = 66 + i * 17 + Math.sin(t * 2 + i) * 5;
    const flap = Math.sin(t * 7 + i * 1.7) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 10, by + flap);
    ctx.quadraticCurveTo(bx - 3, by - 4, bx, by);
    ctx.quadraticCurveTo(bx + 3, by - 4, bx + 10, by + flap);
    ctx.stroke();
  }
  return sky;
}

function drawWater(ctx, s, t, sky) {
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, H);
  grad.addColorStop(0, sky.water);
  grad.addColorStop(1, sky.deep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, SCENE_W, H - WATER_Y);
  // sun glitter path
  const sunX = lerp(90, SCENE_W - 110, s.dayProgress);
  ctx.fillStyle = 'rgba(255,230,170,.20)';
  for (let i = 0; i < 34; i++) {
    const y = WATER_Y + 8 + i * 10.5;
    const wdt = 14 + i * 3.4 + Math.sin(t * 2.4 + i * 1.9) * 12;
    const x = sunX + Math.sin(t * 1.7 + i * 2.6) * (10 + i * 1.4);
    ctx.fillRect(x - wdt / 2, y, wdt, 2.4);
  }
  // surface wave lines
  ctx.strokeStyle = 'rgba(255,255,255,.34)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= SCENE_W; x += 8) {
    const y = WATER_Y + Math.sin(x * 0.035 + t * 2.6) * 2.6;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.13)';
  for (let row = 0; row < 7; row++) {
    ctx.beginPath();
    for (let x = 0; x <= SCENE_W; x += 14) {
      const y = WATER_Y + 34 + row * 48 + Math.sin(x * 0.02 + t * 1.6 + row * 2) * 3;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // underwater plants, rocks, light shafts
  ctx.fillStyle = 'rgba(255,255,220,.055)';
  for (let i = 0; i < 5; i++) {
    const x = 180 + i * 175 + Math.sin(t * 0.4 + i) * 12;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y);
    ctx.lineTo(x + 42, WATER_Y);
    ctx.lineTo(x + 110, H);
    ctx.lineTo(x + 10, H);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(64,160,110,.65)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 22; i++) {
    const x = 30 + i * 44 + Math.sin(i * 5.1) * 12;
    const hgt = 44 + (i % 6) * 17;
    ctx.beginPath();
    ctx.moveTo(x, H);
    ctx.quadraticCurveTo(x + Math.sin(t * 1.4 + i) * 12, H - hgt * 0.6, x + Math.sin(t * 1.4 + i * 1.3) * 20, H - hgt);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(38,66,78,.9)';
  for (const [x, wdt] of [[120, 130], [430, 180], [760, 150]]) {
    ctx.beginPath();
    ctx.ellipse(x, H + 6, wdt / 2, 34, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }
  // ambient fish shadows cruising under the surface
  for (const f of s.ambient) {
    ctx.globalAlpha = 0.34 + f.depth * 0.3;
    drawFish(ctx, f.x, f.y, f.len, f.species, f.dir, t * 6 + f.phase);
    ctx.globalAlpha = 1;
  }
  // lily pads and reeds at the edges
  for (const [x, y, r] of [[856, WATER_Y + 26, 30], [902, WATER_Y + 52, 22], [70, WATER_Y + 40, 26]]) {
    ctx.fillStyle = '#3f8a5a';
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.32, 0, 0.35, Math.PI * 2 - 0.35);
    ctx.lineTo(x, y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f6b8c9';
    ctx.beginPath();
    ctx.arc(x + r * 0.3, y - 4, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#2f7350';
  ctx.lineWidth = 3.4;
  for (let i = 0; i < 9; i++) {
    const x = 896 + i * 7;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y + 46);
    ctx.quadraticCurveTo(x + Math.sin(t * 1.8 + i) * 7, WATER_Y - 28, x + Math.sin(t * 1.8 + i * 1.4) * 13, WATER_Y - 72 - (i % 3) * 14);
    ctx.stroke();
    ctx.fillStyle = '#8a5a34';
    ctx.beginPath();
    ctx.ellipse(x + Math.sin(t * 1.8 + i * 1.4) * 13, WATER_Y - 78 - (i % 3) * 14, 4, 11, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  // ripples and splashes
  for (const r of s.ripples) {
    ctx.strokeStyle = `rgba(255,255,255,${Math.max(0, 0.55 * (1 - r.age / r.life))})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, 6 + r.age * 46, (6 + r.age * 46) * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const p of s.particles) {
    ctx.fillStyle = p.colour;
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

function drawDockAndFisher(ctx, s, t) {
  // dock planks and posts
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(0, WATER_Y + 34, 322, 15);
  ctx.fillStyle = '#8f6338';
  for (let x = 4; x < 318; x += 38) ctx.fillRect(x, WATER_Y + 34, 33, 15);
  ctx.strokeStyle = 'rgba(60,36,16,.55)';
  ctx.lineWidth = 1.4;
  for (let x = 4; x < 318; x += 38) ctx.strokeRect(x, WATER_Y + 34, 33, 15);
  ctx.fillStyle = '#5e3d20';
  for (const x of [36, 150, 292]) ctx.fillRect(x, WATER_Y + 46, 13, 120);
  // bucket of the day's catch beside the fisher
  ctx.fillStyle = '#b8433a';
  ctx.beginPath();
  ctx.moveTo(118, WATER_Y + 2);
  ctx.lineTo(158, WATER_Y + 2);
  ctx.lineTo(152, WATER_Y + 34);
  ctx.lineTo(124, WATER_Y + 34);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d95f52';
  ctx.fillRect(116, WATER_Y - 3, 44, 7);
  if (s.caught > 0) {
    const last = s.log[s.log.length - 1];
    drawFish(ctx, 138, WATER_Y - 8, 46, last.species, 1, t * 7);
  }
  // lantern on a post — it brightens as the day fades
  const lx = 52, ly = WATER_Y - 92;
  ctx.fillStyle = '#5e3d20';
  ctx.fillRect(lx - 3, ly, 6, 126);
  ctx.fillRect(lx - 3, ly - 4, 30, 6);
  const dusk = Math.max(0, (s.dayProgress - 0.55) / 0.45);
  const flicker = 0.9 + Math.sin(t * 11) * 0.06 + Math.sin(t * 23) * 0.04;
  const glowR = (34 + s.levels.boat * 16) * (0.35 + dusk) * flicker;
  const glow = ctx.createRadialGradient(lx + 24, ly + 16, 2, lx + 24, ly + 16, glowR * 2.4);
  glow.addColorStop(0, 'rgba(255,214,130,.85)');
  glow.addColorStop(1, 'rgba(255,214,130,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(lx + 24 - glowR * 2.4, ly + 16 - glowR * 2.4, glowR * 4.8, glowR * 4.8);
  ctx.fillStyle = '#31424e';
  rr(ctx, lx + 13, ly + 2, 22, 30, 4);
  ctx.fill();
  ctx.fillStyle = '#ffd98a';
  rr(ctx, lx + 17, ly + 7, 14, 20, 3);
  ctx.fill();

  // the fisher: seated, straw hat, teal coat — silhouette reads at a glance
  const fx = DOCK_X, fy = WATER_Y + 34;
  const lean = s.phase === 'reeling' ? -7 + Math.sin(t * 9) * 2.4
    : s.phase === 'charging' ? 4 + s.power * 7 : Math.sin(t * 1.6) * 1.6;
  ctx.save();
  ctx.translate(fx, fy);
  ctx.rotate(lean * Math.PI / 180);
  // legs dangling off the dock edge
  ctx.strokeStyle = '#33566b';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(6, -34);
  ctx.lineTo(34, -30);
  ctx.lineTo(38, 6 + Math.sin(t * 2.2) * 4);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-2, -32);
  ctx.lineTo(22, -24);
  ctx.lineTo(24, 10 + Math.cos(t * 2.2) * 4);
  ctx.stroke();
  ctx.fillStyle = '#e8e2d2';
  ctx.beginPath(); ctx.ellipse(41, 10 + Math.sin(t * 2.2) * 4, 10, 5, 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(27, 14 + Math.cos(t * 2.2) * 4, 10, 5, 0.3, 0, Math.PI * 2); ctx.fill();
  // coat body
  ctx.fillStyle = '#1f7a74';
  ctx.beginPath();
  ctx.moveTo(-24, -30);
  ctx.quadraticCurveTo(-30, -86, -8, -104);
  ctx.quadraticCurveTo(20, -110, 26, -82);
  ctx.quadraticCurveTo(30, -50, 22, -30);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f2b04e';
  ctx.fillRect(-25, -44, 50, 9); // sash
  // head and straw hat
  ctx.fillStyle = '#f0c297';
  ctx.beginPath();
  ctx.arc(6, -122, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5a3d24';
  ctx.beginPath();
  ctx.arc(-2, -116, 13, Math.PI * 0.7, Math.PI * 1.75);
  ctx.fill();
  ctx.fillStyle = '#e8c96a';
  ctx.beginPath();
  ctx.ellipse(6, -134, 34, 8, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(6, -140, 18, 11, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c94f43';
  ctx.fillRect(-12, -140, 36, 5);
  // arms to the rod grip
  ctx.strokeStyle = '#1f7a74';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(14, -92);
  ctx.quadraticCurveTo(44, -84, 62, -104);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(10, -78);
  ctx.quadraticCurveTo(36, -70, 50, -92);
  ctx.stroke();
  ctx.fillStyle = '#f0c297';
  ctx.beginPath(); ctx.arc(63, -105, 7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(51, -93, 7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // rod: bends with power while charging and with tension while reeling
  const grip = { x: fx + 58, y: fy - 104 };
  const bend = s.phase === 'charging' ? s.power * 46
    : s.phase === 'reeling' ? 14 + s.tension * 52
    : s.phase === 'casting' ? -26 : 6 + Math.sin(t * 1.8) * 2;
  const tip = { x: ROD_TIP.x + bend * 0.35, y: ROD_TIP.y + bend };
  ctx.strokeStyle = '#6b4423';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(fx + 30, fy - 66);
  ctx.quadraticCurveTo(grip.x + 46, grip.y - 52, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = '#a8763e';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(grip.x + 40, grip.y - 46);
  ctx.quadraticCurveTo(grip.x + 74, grip.y - 74, tip.x, tip.y);
  ctx.stroke();
  // reel spool
  ctx.fillStyle = '#31424e';
  ctx.beginPath();
  ctx.arc(grip.x - 4, grip.y + 12, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.arc(grip.x - 4, grip.y + 12, 4, 0, Math.PI * 2);
  ctx.fill();
  return tip;
}

function drawLineAndBobber(ctx, s, t, tip) {
  if (s.phase === 'ready' || s.phase === 'charging' || s.phase === 'shop' || s.phase === 'summary') {
    // lure dangling from the tip, swaying
    const lx = tip.x + Math.sin(t * 2.1) * 7;
    const ly = tip.y + 44;
    ctx.strokeStyle = 'rgba(240,248,250,.85)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.lineTo(lx, ly);
    ctx.stroke();
    drawBobber(ctx, lx, ly, t);
    return;
  }
  const b = s.bobber;
  ctx.strokeStyle = 'rgba(240,248,250,.9)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  const sag = s.phase === 'waiting' || s.phase === 'bite' ? 66 : 12;
  ctx.quadraticCurveTo((tip.x + b.x) / 2, Math.max(tip.y, b.y) + sag * 0.4, b.x, b.y);
  ctx.stroke();
  if (s.phase === 'reeling' && s.hooked) {
    const f = s.hooked;
    // the fish on the end of the line, fighting under the surface
    ctx.globalAlpha = 0.92;
    drawFish(ctx, f.x, f.y, f.len, f.species, f.dir, t * 11);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(240,248,250,.75)';
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(f.x + f.dir * f.len * 0.42, f.y - 4);
    ctx.stroke();
  } else {
    drawBobber(ctx, b.x, b.y + (s.phase === 'bite' ? 7 : Math.sin(t * 3) * 2.4), t);
  }
  if (s.phase === 'bite') {
    const pulse = 1 + Math.sin(t * 14) * 0.16;
    ctx.save();
    ctx.translate(b.x, b.y - 58);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#e8452c';
    ctx.beginPath();
    ctx.arc(0, 0, 21, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.stroke();
    text(ctx, '!', 0, 1, 30, '#ffffff', 'center', '800');
    ctx.restore();
    text(ctx, 'STRIKE!', b.x, b.y - 96, 21, '#ffffff', 'center', '800');
  }
}

function drawBobber(ctx, x, y, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(t * 3) * 0.14);
  ctx.fillStyle = '#e8452c';
  ctx.beginPath();
  ctx.arc(0, 0, 8, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f6f2e8';
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = '#31424e';
  ctx.fillRect(-1.6, -16, 3.2, 9);
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.arc(0, -17, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, s, t) {
  ctx.fillStyle = 'rgba(8,32,44,.72)';
  rr(ctx, 14, 12, SCENE_W - 28, 52, 12);
  ctx.fill();
  text(ctx, `Day ${s.day}`, 34, 38, 21, INK, 'left', '800');
  const clock = 6 + s.dayProgress * 13; // 06:00 to 19:00
  const hh = Math.floor(clock);
  const mm = Math.floor((clock - hh) * 60);
  text(ctx, `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`, 118, 38, 19, DIM);
  // day progress bar with a little sun
  ctx.fillStyle = 'rgba(255,255,255,.16)';
  rr(ctx, 196, 31, 210, 13, 6);
  ctx.fill();
  const grad = ctx.createLinearGradient(196, 0, 406, 0);
  grad.addColorStop(0, '#f2a65a');
  grad.addColorStop(0.5, '#ffd166');
  grad.addColorStop(1, '#e86a5a');
  ctx.fillStyle = grad;
  rr(ctx, 196, 31, Math.max(13, 210 * s.dayProgress), 13, 6);
  ctx.fill();
  ctx.fillStyle = '#fff3cf';
  ctx.beginPath();
  ctx.arc(196 + 210 * s.dayProgress, 37, 8, 0, Math.PI * 2);
  ctx.fill();
  // coins, catch count, weight — the day counted at all times
  const stat = (x, label, value, colour) => {
    text(ctx, label, x, 27, 12.5, DIM, 'left', '700');
    text(ctx, value, x, 49, 20, colour, 'left', '800');
  };
  stat(446, 'COINS', `${s.coins}`, GOLD);
  stat(560, 'CAUGHT', `${s.caught} fish`, INK);
  stat(680, 'HAUL', `${s.totalKg.toFixed(1)} kg`, INK);
  stat(792, 'EARNED TODAY', `${s.earnedToday}`, '#8fe3a8');
  // toast message
  if (s.toast && s.toastAge < 3.4) {
    const a = Math.min(1, (3.4 - s.toastAge) / 0.6);
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(8,32,44,.82)';
    const wdt = 26 + s.toast.length * 9.4;
    rr(ctx, SCENE_W / 2 - wdt / 2, 78, wdt, 40, 20);
    ctx.fill();
    text(ctx, s.toast, SCENE_W / 2, 99, 18.5, INK, 'center', '700');
    ctx.globalAlpha = 1;
  }
  // contextual prompt along the bottom of the scene
  const prompt = s.prompt;
  if (prompt) {
    ctx.fillStyle = 'rgba(8,32,44,.78)';
    const wdt = 34 + prompt.length * 9.2;
    rr(ctx, SCENE_W / 2 - wdt / 2, H - 52, wdt, 38, 19);
    ctx.fill();
    text(ctx, prompt, SCENE_W / 2, H - 32, 17.5, INK, 'center', '700');
  }
  if (s.phase === 'charging') drawPowerMeter(ctx, s);
  if (s.phase === 'reeling') drawTensionMeter(ctx, s, t);
}

function drawPowerMeter(ctx, s) {
  const x = 352, y = 120, wdt = 300, hgt = 24;
  ctx.fillStyle = 'rgba(8,32,44,.8)';
  rr(ctx, x - 14, y - 36, wdt + 28, 76, 12);
  ctx.fill();
  text(ctx, 'CAST POWER — release to throw', x + wdt / 2, y - 18, 15, DIM, 'center', '700');
  ctx.fillStyle = 'rgba(255,255,255,.15)';
  rr(ctx, x, y, wdt, hgt, 8);
  ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + wdt, 0);
  grad.addColorStop(0, '#5fb6e8');
  grad.addColorStop(0.62, '#8fe3a8');
  grad.addColorStop(0.88, GOLD);
  grad.addColorStop(1, '#e8452c');
  ctx.fillStyle = grad;
  rr(ctx, x, y, Math.max(10, wdt * s.power), hgt, 8);
  ctx.fill();
  // sweet-spot marker: deep water lives out there
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + wdt * 0.78 - 2, y - 5, 4, hgt + 10);
  text(ctx, 'deep', x + wdt * 0.78, y + hgt + 13, 12.5, DIM, 'center', '700');
}

function drawTensionMeter(ctx, s, t) {
  const f = s.hooked;
  if (!f) return;
  const x = 250, y = H - 128, wdt = 470, hgt = 26;
  ctx.fillStyle = 'rgba(8,32,44,.85)';
  rr(ctx, x - 18, y - 52, wdt + 36, 118, 14);
  ctx.fill();
  text(ctx, `${f.species.name}  ·  ${f.kg.toFixed(2)} kg`, x, y - 32, 18, RARITY_COLOURS[f.species.rarity], 'left', '800');
  text(ctx, `${Math.max(0, f.distance).toFixed(1)} m out`, x + wdt, y - 32, 16, DIM, 'right', '700');
  // tension track: slack (blue) / safe (green) / snap (red)
  const zone = s.safeZone;
  ctx.fillStyle = '#3d7ea6';
  rr(ctx, x, y, wdt * zone[0], hgt, 7);
  ctx.fill();
  ctx.fillStyle = '#57c46a';
  ctx.fillRect(x + wdt * zone[0], y, wdt * (zone[1] - zone[0]), hgt);
  ctx.fillStyle = '#e8452c';
  rr(ctx, x + wdt * zone[1], y, wdt * (1 - zone[1]), hgt, 7);
  ctx.fill();
  text(ctx, 'slack', x + wdt * zone[0] / 2, y + hgt / 2, 13, '#eaf6ff', 'center', '800');
  text(ctx, 'HOLD to reel', x + wdt * (zone[0] + zone[1]) / 2, y + hgt / 2, 14.5, '#0d2b1a', 'center', '800');
  text(ctx, 'SNAP!', x + wdt * (zone[1] + 1) / 2, y + hgt / 2, 13, '#ffffff', 'center', '800');
  // needle
  const nx = x + wdt * Math.min(1, Math.max(0, s.tension));
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(nx, y - 9);
  ctx.lineTo(nx - 8, y - 22);
  ctx.lineTo(nx + 8, y - 22);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(nx - 2.4, y - 4, 4.8, hgt + 8);
  // fish stamina
  text(ctx, 'fish stamina', x, y + hgt + 20, 13, DIM, 'left', '700');
  ctx.fillStyle = 'rgba(255,255,255,.16)';
  rr(ctx, x + 104, y + hgt + 12, wdt - 104, 14, 6);
  ctx.fill();
  ctx.fillStyle = f.stamina > 0.35 ? '#f2b04e' : '#e8452c';
  rr(ctx, x + 104, y + hgt + 12, Math.max(8, (wdt - 104) * f.stamina), 14, 6);
  ctx.fill();
  if (f.surging) text(ctx, 'IT SURGES — ease off!', x + wdt / 2, y - 70, 19, '#ffb3a3', 'center', '800');
}

// ---- right panel: log / shop / quests -------------------------------------

export function tabButtons() {
  return [
    { id: 'log', x: SCENE_W + 18, y: 86, w: 138, h: 38, label: 'CATCH LOG' },
    { id: 'shop', x: SCENE_W + 166, y: 86, w: 138, h: 38, label: 'SHOP' },
  ];
}
export function shopButtons(s) {
  const out = [];
  let y = 150;
  BAITS.forEach((b, i) => { out.push({ kind: 'bait', index: i, x: SCENE_W + 18, y, w: 286, h: 56 }); y += 64; });
  y += 8;
  UPGRADES.forEach((u, i) => { out.push({ kind: 'upgrade', index: i, x: SCENE_W + 18, y, w: 286, h: 56 }); y += 64; });
  return out;
}

function drawPanel(ctx, s, t) {
  ctx.fillStyle = PANEL;
  ctx.fillRect(SCENE_W, 0, W - SCENE_W, H);
  ctx.fillStyle = 'rgba(255,209,102,.14)';
  ctx.fillRect(SCENE_W, 0, 3, H);
  text(ctx, 'LANTERN TIDE', SCENE_W + 161, 34, 27, GOLD, 'center', '800');
  text(ctx, 'a dawn fishing day', SCENE_W + 161, 60, 14.5, DIM, 'center', '600');
  for (const b of tabButtons()) {
    const active = s.tab === b.id;
    ctx.fillStyle = active ? '#1f7a74' : 'rgba(255,255,255,.08)';
    rr(ctx, b.x, b.y, b.w, b.h, 10);
    ctx.fill();
    text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, 16, active ? '#ffffff' : DIM, 'center', '800');
  }
  if (s.tab === 'log') drawLog(ctx, s, t);
  else drawShop(ctx, s);
  // footer controls
  text(ctx, 'Hold SPACE / mouse — cast & reel', SCENE_W + 161, H - 58, 13.5, DIM, 'center', '600');
  text(ctx, '1-4 bait · B shop · L log · P pause · M mute', SCENE_W + 161, H - 36, 13.5, DIM, 'center', '600');
  text(ctx, `best fish ${s.bestKg.toFixed(2)} kg · ${s.totalCaughtAll} all-time`, SCENE_W + 161, H - 14, 12.5, 'rgba(159,195,189,.75)', 'center', '600');
}

function drawLog(ctx, s, t) {
  let y = 152;
  text(ctx, `TODAY — ${s.caught} caught · ${s.totalKg.toFixed(1)} kg · ${s.earnedToday} coins`, SCENE_W + 18, y, 14.5, INK, 'left', '800');
  y += 16;
  if (s.log.length === 0) {
    text(ctx, 'Nothing yet. The cove is waking up…', SCENE_W + 18, y + 22, 15, DIM);
    y += 52;
  } else {
    const rows = s.log.slice(-6).reverse();
    for (const entry of rows) {
      ctx.fillStyle = 'rgba(255,255,255,.06)';
      rr(ctx, SCENE_W + 18, y, 286, 44, 9);
      ctx.fill();
      drawFish(ctx, SCENE_W + 56, y + 22, 58, entry.species, 1, t * 5 + entry.kg * 10);
      text(ctx, entry.species.name, SCENE_W + 96, y + 15, 15.5, RARITY_COLOURS[entry.species.rarity], 'left', '800');
      text(ctx, `${entry.kg.toFixed(2)} kg · ${RARITY_NAMES[entry.species.rarity]}`, SCENE_W + 96, y + 32, 13, DIM);
      text(ctx, `+${entry.value}`, SCENE_W + 292, y + 22, 16, GOLD, 'right', '800');
      y += 50;
    }
    y += 4;
  }
  // quests: what the day is worth, in goals
  text(ctx, 'DAY QUESTS', SCENE_W + 18, y + 8, 15, GOLD, 'left', '800');
  y += 26;
  for (const q of s.quests) {
    const done = q.done;
    ctx.fillStyle = done ? 'rgba(87,196,106,.16)' : 'rgba(255,255,255,.05)';
    rr(ctx, SCENE_W + 18, y, 286, 34, 8);
    ctx.fill();
    text(ctx, done ? '✓' : '○', SCENE_W + 34, y + 17, 16, done ? '#8fe3a8' : DIM, 'center', '800');
    text(ctx, q.text, SCENE_W + 50, y + 12, 13.5, done ? DIM : INK, 'left', '700');
    const prog = Math.min(q.goal, Math.floor(q.progress * 10) / 10);
    text(ctx, `${prog}/${q.goal} · reward ${q.reward}`, SCENE_W + 50, y + 26, 12, DIM);
    ctx.fillStyle = 'rgba(255,255,255,.14)';
    rr(ctx, SCENE_W + 224, y + 12, 68, 9, 4);
    ctx.fill();
    ctx.fillStyle = done ? '#57c46a' : GOLD;
    rr(ctx, SCENE_W + 224, y + 12, Math.max(6, 68 * Math.min(1, q.progress / q.goal)), 9, 4);
    ctx.fill();
    y += 39;
    if (y > H - 150) break;
  }
}

function drawShop(ctx, s) {
  text(ctx, `You have ${s.coins} coins — spend them well`, SCENE_W + 18, 140, 14.5, GOLD, 'left', '800');
  for (const b of shopButtons(s)) {
    const hover = s.hover && s.hover.x >= b.x && s.hover.x <= b.x + b.w && s.hover.y >= b.y && s.hover.y <= b.y + b.h;
    ctx.fillStyle = hover ? 'rgba(255,255,255,.13)' : 'rgba(255,255,255,.06)';
    rr(ctx, b.x, b.y, b.w, b.h, 10);
    ctx.fill();
    if (b.kind === 'bait') {
      const bait = BAITS[b.index];
      const owned = s.ownedBaits.includes(bait.id);
      const equipped = s.baitIndex === b.index;
      if (equipped) { ctx.strokeStyle = GOLD; ctx.lineWidth = 2; rr(ctx, b.x, b.y, b.w, b.h, 10); ctx.stroke(); }
      text(ctx, `${b.index + 1}. ${bait.name}`, b.x + 14, b.y + 18, 16, INK, 'left', '800');
      text(ctx, bait.blurb, b.x + 14, b.y + 39, 12.5, DIM);
      const tag = equipped ? 'EQUIPPED' : owned ? 'equip' : `${bait.price} coins`;
      text(ctx, tag, b.x + b.w - 12, b.y + 28, 14, equipped ? GOLD : (owned || s.coins >= bait.price ? '#8fe3a8' : '#e88a7d'), 'right', '800');
    } else {
      const up = UPGRADES[b.index];
      const level = s.levels[up.id];
      const maxed = level >= up.levels.length - 1;
      text(ctx, up.levels[level], b.x + 14, b.y + 18, 16, INK, 'left', '800');
      text(ctx, maxed ? up.short : `next: ${up.levels[level + 1]}`, b.x + 14, b.y + 39, 12.5, DIM);
      // level pips
      for (let i = 0; i < up.levels.length; i++) {
        ctx.fillStyle = i <= level ? GOLD : 'rgba(255,255,255,.2)';
        ctx.beginPath();
        ctx.arc(b.x + b.w - 66 + i * 16, b.y + 15, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      const tag = maxed ? 'MAX' : `${up.prices[level + 1]} coins`;
      text(ctx, tag, b.x + b.w - 12, b.y + 39, 14, maxed ? DIM : (s.coins >= up.prices[level + 1] ? '#8fe3a8' : '#e88a7d'), 'right', '800');
    }
  }
  text(ctx, 'Click a row to buy / equip. Keys 1-4 swap bait.', SCENE_W + 161, H - 96, 13, DIM, 'center', '600');
}

// ---- overlays --------------------------------------------------------------

function dimScene(ctx, alpha = 0.45) {
  ctx.fillStyle = `rgba(6,24,36,${alpha})`;
  ctx.fillRect(0, 0, SCENE_W, H);
}

function drawTitle(ctx, s, t) {
  dimScene(ctx, 0.34);
  const cx = SCENE_W / 2;
  ctx.fillStyle = 'rgba(8,32,44,.88)';
  rr(ctx, cx - 330, 108, 660, 430, 20);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,.5)';
  ctx.lineWidth = 2;
  rr(ctx, cx - 330, 108, 660, 430, 20);
  ctx.stroke();
  text(ctx, 'LANTERN TIDE', cx, 168, 54, GOLD, 'center', '800');
  text(ctx, 'One cove. One rod. Dawn to dusk to make the day worth it.', cx, 208, 17.5, INK, 'center', '600');
  drawFish(ctx, cx - 150, 268, 120, s.titleFish[0], 1, t * 6);
  drawFish(ctx, cx, 282, 150, s.titleFish[1], 1, t * 6 + 2);
  drawFish(ctx, cx + 160, 266, 104, s.titleFish[2], -1, t * 6 + 4);
  const lines = [
    'HOLD Space or mouse to charge your cast — release to throw.',
    'Wait for the bobber… when the red ! pops, STRIKE fast!',
    'Then HOLD to reel: keep the needle in the green.',
    'Too slack and it shakes free. Too tight and the line snaps.',
    'Sell every catch, finish quests, upgrade rod, line and lantern,',
    'and chase the Moonfish that only stirs near dusk.',
  ];
  lines.forEach((line, i) => text(ctx, line, cx, 340 + i * 27, 16.5, i < 4 ? INK : DIM, 'center', '600'));
  const pulse = 1 + Math.sin(t * 4) * 0.03;
  ctx.save();
  ctx.translate(cx, 512);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#e8762c';
  rr(ctx, -170, -26, 340, 52, 26);
  ctx.fill();
  text(ctx, 'CAST OFF — click or press Space', 0, 1, 18, '#ffffff', 'center', '800');
  ctx.restore();
}

function drawCatchCard(ctx, s, t) {
  const c = s.lastCatch;
  if (!c) return;
  dimScene(ctx, 0.38);
  const cx = SCENE_W / 2, cy = 300;
  const pop = Math.min(1, s.phaseAge * 3.2);
  const scale = 0.8 + 0.2 * (1 - Math.pow(1 - pop, 3));
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(8,32,44,.94)';
  rr(ctx, -270, -178, 540, 356, 20);
  ctx.fill();
  ctx.strokeStyle = RARITY_COLOURS[c.species.rarity];
  ctx.lineWidth = 3;
  rr(ctx, -270, -178, 540, 356, 20);
  ctx.stroke();
  text(ctx, c.isRecord ? 'NEW PERSONAL BEST!' : 'CAUGHT!', 0, -138, 30, GOLD, 'center', '800');
  // sparkles around a rare catch
  if (c.species.rarity >= 2) {
    ctx.fillStyle = GOLD;
    for (let i = 0; i < 14; i++) {
      const a = t * 1.6 + i * (Math.PI * 2 / 14);
      const r = 128 + Math.sin(t * 3 + i) * 14;
      ctx.globalAlpha = 0.5 + Math.sin(t * 5 + i * 2) * 0.4;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r * 1.45, -34 + Math.sin(a) * r * 0.52, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  drawFish(ctx, 0, -38, 300, c.species, 1, t * 8);
  text(ctx, c.species.name, 0, 52, 34, RARITY_COLOURS[c.species.rarity], 'center', '800');
  text(ctx, `${RARITY_NAMES[c.species.rarity]} · ${c.kg.toFixed(2)} kg · ${c.lengthCm} cm`, 0, 88, 18, INK, 'center', '700');
  text(ctx, `sold for ${c.value} coins`, 0, 120, 20, GOLD, 'center', '800');
  text(ctx, `catch #${s.caught} today · haul ${s.totalKg.toFixed(1)} kg`, 0, 148, 15, DIM, 'center', '600');
  ctx.restore();
  text(ctx, 'click or press Space to cast again', cx, cy + 216, 16, INK, 'center', '700');
}

function drawSummary(ctx, s, t) {
  dimScene(ctx, 0.52);
  const cx = SCENE_W / 2;
  ctx.fillStyle = 'rgba(8,32,44,.94)';
  rr(ctx, cx - 320, 84, 640, 520, 20);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,.55)';
  ctx.lineWidth = 2;
  rr(ctx, cx - 320, 84, 640, 520, 20);
  ctx.stroke();
  text(ctx, `DAY ${s.day} — THE TIDE GOES OUT`, cx, 132, 30, GOLD, 'center', '800');
  text(ctx, 'What the day was worth:', cx, 168, 17, DIM, 'center', '600');
  const rows = [
    ['Fish caught', `${s.caught}`],
    ['Total haul', `${s.totalKg.toFixed(1)} kg`],
    ['Coins earned', `${s.earnedToday}`],
    ['Quests finished', `${s.quests.filter((q) => q.done).length} / ${s.quests.length}`],
    ['Best fish today', s.bestToday ? `${s.bestToday.species.name} · ${s.bestToday.kg.toFixed(2)} kg` : '—'],
    ['Coin purse', `${s.coins}`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 212 + i * 42;
    if (i % 2 === 0) { ctx.fillStyle = 'rgba(255,255,255,.05)'; rr(ctx, cx - 280, y - 18, 560, 38, 9); ctx.fill(); }
    text(ctx, label, cx - 256, y, 18, DIM, 'left', '700');
    text(ctx, value, cx + 256, y, 19, INK, 'right', '800');
  });
  if (s.bestToday) drawFish(ctx, cx, 492, 190, s.bestToday.species, 1, t * 6);
  const grade = s.earnedToday >= 900 ? 'A legendary day on the water.'
    : s.earnedToday >= 500 ? 'The cove respects you now.'
    : s.earnedToday >= 250 ? 'A honest day\'s fishing.'
    : s.caught > 0 ? 'The fish mostly won today. Tomorrow, then.'
    : 'Not a nibble. The lantern believes in you anyway.';
  text(ctx, grade, cx, 540, 17.5, INK, 'center', '700');
  ctx.fillStyle = '#e8762c';
  rr(ctx, cx - 180, 562, 360, 50, 25);
  ctx.fill();
  text(ctx, `START DAY ${s.day + 1} — click / Space`, cx, 588, 18, '#ffffff', 'center', '800');
}

export function drawScene(ctx, s, t) {
  const sky = drawSky(ctx, s, t);
  drawWater(ctx, s, t, sky);
  const tip = drawDockAndFisher(ctx, s, t);
  drawLineAndBobber(ctx, s, t, tip);
  drawHud(ctx, s, t);
  drawPanel(ctx, s, t);
  if (s.phase === 'title') drawTitle(ctx, s, t);
  if (s.phase === 'caught') drawCatchCard(ctx, s, t);
  if (s.phase === 'summary') drawSummary(ctx, s, t);
  if (s.paused && s.phase !== 'title') {
    dimScene(ctx, 0.5);
    text(ctx, 'PAUSED', SCENE_W / 2, H / 2 - 20, 44, INK, 'center', '800');
    text(ctx, 'press P to keep fishing', SCENE_W / 2, H / 2 + 26, 18, DIM, 'center', '600');
  }
}
