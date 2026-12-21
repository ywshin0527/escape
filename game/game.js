// 바닥은 용암 99층 — pixel platform runner (demo)
{
'use strict';
const DATA = window.GAME_DATA;
const cv = document.getElementById('cv');
const ctx = cv.getContext('2d');
ctx.imageSmoothingEnabled = false;
const VW = 480, VH = 270, T = 16, R = 24;
const $ = id => document.getElementById(id);

// ------------------------------------------------------------------ save
const SKEY = 'fil_save_v1';
const FREE_AV = DATA.avatars.filter(a => a.unlock === 'free').map(a => a.key);
function freshSave() {
  return { floor: 1, best: 1, gems: 0, stars: 0, started: false, cleared: false, deaths: 0,
    up: { speed: 0, jump: 0, dbl: 0, shield: 0, magnet: 0, slow: 0 },
    own: { av: FREE_AV.slice(), acc: [], trail: [] },
    eq: { av: 'fox', head: null, face: null, neck: null, back: null, tail: null, trail: null } };
}
let S = freshSave();
try { const raw = localStorage.getItem(SKEY); if (raw) { const o = JSON.parse(raw); S = Object.assign(freshSave(), o); S.up = Object.assign(freshSave().up, o.up || {}); S.own = Object.assign(freshSave().own, o.own || {}); S.eq = Object.assign(freshSave().eq, o.eq || {}); } } catch (e) {}
function save() { try { localStorage.setItem(SKEY, JSON.stringify(S)); } catch (e) {} }

// ------------------------------------------------------------------ rng
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const hash = (x, y) => { let h = x * 374761393 + y * 668265263; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

// ------------------------------------------------------------------ themes
const THEMES = [
  { key: 'lava', sky: ['#2a0a12', '#8a1d0e', '#ff6a1a'], far: '#4a1010', mid: '#2a0808', sil: 'peaks', tile: ['#5a2a22', '#3a1814', '#ff9a3d', '#24100c'], liquid: ['#ff5a00', '#ffb000', '#ffe066'], fx: 'ember', wall: ['#1c0c0a', '#ff4d00'], spike: '#e8d8c8' },
  { key: 'ocean', sky: ['#04122e', '#0b3a6e', '#1f78a8'], far: '#0d3058', mid: '#082341', sil: 'kelp', tile: ['#2f5f78', '#1b3d52', '#7fe0d0', '#10283a'], liquid: ['#1269c7', '#47b4ff', '#bfe8ff'], fx: 'bubble', wall: ['#061a2e', '#47b4ff'], spike: '#e0f4ff' },
  { key: 'poison', sky: ['#0b1a0c', '#1e3d17', '#4d7a1f'], far: '#22381a', mid: '#142612', sil: 'trees', tile: ['#4a4030', '#2e281e', '#9be07a', '#1c1812'], liquid: ['#59c21a', '#a6ff3d', '#e4ff9e'], fx: 'spore', wall: ['#0f1a0c', '#a6ff3d'], spike: '#e8f0d8' },
  { key: 'snow', sky: ['#6fa7d8', '#b6dcf5', '#eef8ff'], far: '#93b9d8', mid: '#6d93b5', sil: 'snowpeaks', tile: ['#7d8fa8', '#5a6a82', '#ffffff', '#3d4a5e'], liquid: ['#e8f4ff', '#ffffff', '#ffffff'], fx: 'snow', wall: ['#2a3448', '#bfe8ff'], spike: '#ffffff', ice: true },
  { key: 'desert', sky: ['#7a3b1a', '#d9772b', '#ffcf6b'], far: '#c4793a', mid: '#a35a28', sil: 'dunes', tile: ['#c98d4a', '#9a6432', '#ffe0a0', '#6e4422'], liquid: ['#d9a54a', '#f2c46d', '#ffe6a8'], fx: 'sand', wall: ['#4a2a14', '#ffb347'], spike: '#fff1d6' },
  { key: 'candy', sky: ['#ff8fc7', '#ffc2e0', '#fff0f8'], far: '#ff9ed0', mid: '#f27bb5', sil: 'lollipop', tile: ['#a35bd6', '#7a3fb0', '#fff0f8', '#4f2477'], liquid: ['#6b3a22', '#8f5130', '#c47a4c'], fx: 'sprinkle', wall: ['#4a2340', '#ff8fc7'], spike: '#ffffff', sticky: true },
  { key: 'factory', sky: ['#1e2229', '#3a414d', '#646d7a'], far: '#2c323b', mid: '#1f242b', sil: 'chimneys', tile: ['#6b7280', '#4b525e', '#ffcc33', '#2c3038'], liquid: ['#16131c', '#3a2f4a', '#6b5a8a'], fx: 'steam', wall: ['#15181d', '#ffcc33'], spike: '#d8dde6', movers: true },
  { key: 'space', sky: ['#020208', '#0c0a24', '#25164a'], far: '#1a1440', mid: '#100c2c', sil: 'planets', tile: ['#5a5a78', '#3a3a52', '#b9a5ff', '#22223a'], liquid: ['#5a189a', '#9d4edd', '#e0aaff'], fx: 'star', wall: ['#08061a', '#c77dff'], spike: '#e0e0ff', lowg: true },
  { key: 'shadow', sky: ['#07040e', '#140a24', '#25123d'], far: '#1a0d2e', mid: '#0f0820', sil: 'spires', tile: ['#3e2f5c', '#2a1f40', '#8f6bd6', '#170f26'], liquid: ['#05030a', '#1d1030', '#3b2460'], fx: 'wisp', wall: ['#020104', '#8f6bd6'], spike: '#c8b8ff', dark: true },
  { key: 'rainbow', sky: ['#5bc0ff', '#a6e3ff', '#fff7d6'], far: '#ffd6f0', mid: '#c8f0ff', sil: 'clouds', tile: ['#7b6cff', '#5a4bd6', '#ffffff', '#3b2fa0'], liquid: ['#ff595e', '#ffca3a', '#8ac926'], fx: 'sparkle', wall: ['#2a1f5a', '#ffca3a'], spike: '#ffffff', rainbow: true },
  { key: 'final', sky: ['#050402', '#2a1e06', '#6b4a0a'], far: '#3a2a08', mid: '#1c1404', sil: 'pillars', tile: ['#3a3226', '#221c14', '#ffd23f', '#120e08'], liquid: ['#ffb000', '#ffd23f', '#fff3b0'], fx: 'ember', wall: ['#0a0804', '#ffd23f'], spike: '#ffe8a3' },
];
const themeIdx = f => f >= 99 ? 10 : Math.floor(f / 10);
const THEME_START = [1, 10, 20, 30, 40, 50, 60, 70, 80, 90, 99];
const THEME_NAME = ['화산', '심해', '독 늪', '설산', '사막', '사탕 나라', '기계 공장', '우주', '그림자', '무지개', '꼭대기'];

// ------------------------------------------------------------------ sprites
const OX = 18, OY = 14, SW = 28 + 30, SH = 28 + 20;
const avByKey = Object.fromEntries(DATA.avatars.map(a => [a.key, a]));
const accByKey = Object.fromEntries(DATA.accs.map(a => [a.key, a]));
const trailByKey = Object.fromEntries(DATA.trails.map(a => [a.key, a]));
const CH = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const spriteCache = new Map();
function buildSprite(avKey, eq) {
  const id = avKey + '|' + ['head', 'face', 'neck', 'back', 'tail'].map(s => eq[s] || '').join(',');
  if (spriteCache.has(id)) return spriteCache.get(id);
  const c = document.createElement('canvas'); c.width = SW; c.height = SH;
  const g = c.getContext('2d');
  const a = avByKey[avKey];
  a.rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) { const ch = r[x]; if (ch !== '.') { g.fillStyle = a.pal[CH.indexOf(ch)]; g.fillRect(x + OX, y + OY, 1, 1); } } });
  for (const slot of ['back', 'tail', 'neck', 'face', 'head']) {
    const k = eq[slot]; if (!k || !accByKey[k]) continue;
    const ac = accByKey[k]; const [ax, ay] = a.an[slot];
    for (const [x, y, col] of ac.px) { g.fillStyle = col; g.fillRect(OX + ax + ac.ox + x, OY + ay + ac.oy + y, 1, 1); }
  }
  spriteCache.set(id, c); return c;
}
function drawMap(rows, pal, x, y, flip) {
  const w = rows[0].length;
  for (let j = 0; j < rows.length; j++) for (let i = 0; i < w; i++) {
    const ch = rows[j][i]; if (ch === '.') continue;
    ctx.fillStyle = pal[ch]; ctx.fillRect(Math.round(x + (flip ? w - 1 - i : i)), Math.round(y + j), 1, 1);
  }
}
const GEM = ['...k...', '..kwck.', '.kwccck', 'kccccdk', '.kccdk.', '..kdk..', '...k...'];
const GEMP = { k: '#1a1423', w: '#ffffff', c: '#4cf0ff', d: '#1fa3c9' };
const STAR = ['...k...', '..kyk..', 'kkyyykk', 'kyyyyyk', '.kyyyk.', '.kykyk.', '.k...k.'];
const STARP = { k: '#1a1423', y: '#ffd23f' };
const PLANE = [
  'kk....................',
  'krk..........kkkk.....',
  'krrkkkkkkkkkkbbbbkk..g',
  'krrrrrrrrrrrrrrrrrrrkg',
  '.krrrwwwwwwwwrrrrrrrkg',
  '..kkkkkkkkkkkkkkkkkkkg',
  '.......kwwwwwk........',
  '........kkkkk.........'];
const PLANEP = { k: '#1a1423', r: '#e63946', w: '#ffffff', b: '#9ad1ff', g: '#c9d1da' };
function icon(canvas, rows, pal) { const g = canvas.getContext('2d'); rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.') { g.fillStyle = pal[ch]; g.fillRect(x, y, 1, 1); } })); }
document.querySelectorAll('#icoGem,.icoGem').forEach(c => icon(c, GEM, GEMP));
document.querySelectorAll('#icoStar,.icoStar').forEach(c => icon(c, STAR, STARP));

// ------------------------------------------------------------------ audio
let AC = null;
function audio() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (AC && AC.state === 'suspended') AC.resume(); }
function beep(f, d = .08, type = 'square', vol = .045, slide = 0) {
  if (!AC) return; const t = AC.currentTime; const o = AC.createOscillator(); const g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, f + slide), t + d);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + .02);
}
const SFX = {
  jump: () => beep(520, .09, 'square', .035, 260), gem: () => { beep(988, .06, 'square', .03); setTimeout(() => beep(1318, .08, 'square', .03), 50); },
  star: () => [784, 988, 1318, 1568].forEach((f, i) => setTimeout(() => beep(f, .09, 'triangle', .05), i * 60)),
  spring: () => beep(300, .2, 'triangle', .06, 600), boost: () => beep(220, .25, 'sawtooth', .03, 500),
  die: () => beep(400, .45, 'sawtooth', .05, -340), cannon: () => { beep(90, .35, 'sawtooth', .08, -40); beep(160, .15, 'square', .05, -100); },
  door: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, .1, 'triangle', .05), i * 70)),
  flip: () => beep(700, .18, 'sine', .06, -400), crumble: () => beep(120, .12, 'square', .03, -40), shield: () => beep(1200, .2, 'sine', .05, -600), buy: () => beep(880, .12, 'triangle', .05, 300),
};

// ------------------------------------------------------------------ level generation
// tiles: 0 empty, 1 solid, 2 spike up, 3 spike down, 4 spring, 5 speed, 6 sticky, 7 ice, 8 crumble
const SOLID = [0, 1, 0, 0, 1, 1, 1, 1, 1];
function genFloor(f) {
  const rnd = mulberry(f * 7919 + 13);
  const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const th = THEMES[themeIdx(f)];
  const final = f === 99;
  const len = final ? 210 : Math.min(150, 70 + f * 0.9 + ri(0, 12));
  const cols = Math.ceil(len) + 40;
  const map = new Uint8Array(cols * R);
  const E = { gems: [], stars: [], cannons: [], planes: [], orbs: [], movers: [] };
  const set = (x, y, v) => { if (x >= 0 && x < cols && y >= 0 && y < R) map[y * cols + x] = v; };
  const get = (x, y) => (x >= 0 && x < cols && y >= 0 && y < R) ? map[y * cols + x] : 0;
  let x = 0, h = 17;
  const surf = () => th.ice && rnd() < .35 ? 7 : th.sticky && rnd() < .12 ? 6 : 1;
  const col = (cx, ch, top) => { for (let y = ch; y < R; y++) set(cx, y, 1); if (top) set(cx, ch, top); };
  const gem = (gx, gy) => E.gems.push({ x: gx * T + 4, y: gy * T + 4 });
  const flat = (n, opt = {}) => { const s = opt.surf || 1; for (let i = 0; i < n; i++) { col(x, h, s === 'mix' ? surf() : s); if (opt.gems && i % 2 === 0) gem(x, h - 2); x++; } };
  const gapMax = Math.min(5, 2 + Math.floor(f / 18));
  const SEG = {
    flat() { flat(ri(3, 7), { gems: rnd() < .6, surf: 'mix' }); },
    gap() { flat(2); const w = ri(2, gapMax); for (let i = 0; i < w; i++) { if (i === Math.floor(w / 2)) gem(x, h - 4); x++; } const dh = ri(-1, 1); h = Math.max(9, Math.min(20, h + dh)); flat(3, { surf: 'mix' }); },
    step() { flat(2); const dh = rnd() < .55 ? -ri(1, 3) : ri(1, 3); h = Math.max(9, Math.min(20, h + dh)); flat(ri(3, 5), { gems: true }); },
    spikes() { flat(3); const k = ri(1, Math.min(3, 1 + Math.floor(f / 12))); for (let i = 0; i < k; i++) { col(x, h); set(x, h - 1, 2); x++; } gem(x - Math.ceil(k / 2), h - 4); flat(3); },
    hop() { flat(2); const w = ri(8, 11); let px = x + 2, ph = h; const end = x + w; while (px < end - 1) { ph = Math.max(8, Math.min(20, ph + ri(-3, 1))); const pw = ri(2, 3); for (let i = 0; i < pw; i++) set(px + i, ph, th.ice && rnd() < .4 ? 7 : 1); gem(px + 1, ph - 2); px += pw + ri(2, 3); } x = end; h = Math.max(9, Math.min(20, ph + ri(0, 2))); flat(3); },
    mover() { flat(2); const w = ri(9, 12); const vert = false; E.movers.push({ x: (x + 1) * T, y: (h - (vert ? 4 : 1)) * T, w: 3 * T, ax: vert ? 0 : (w - 5) * T, ay: vert ? 3 * T : 0, spd: 0.9 + f * 0.006, ph: rnd() * 6, dx: 0, dy: 0, x0: (x + 1) * T, y0: (h - (vert ? 4 : 1)) * T }); for (let i = 2; i < w - 1; i += 3) gem(x + i, h - 4); x += w; flat(3); },
    spring() { flat(2); col(x, h, 4); x++; col(x, h, 4); x++; const nh = Math.max(7, h - 6); h = nh; flat(4, { gems: true }); if (rnd() < .35) E.stars.push({ x: (x - 2) * T + 4, y: (h - 4) * T }); },
    speed() { flat(2); col(x, h, 5); x++; col(x, h, 5); x++; const w = ri(7, 8); for (let i = 0; i < w; i++) { if (i % 2) gem(x, h - 3); x++; } flat(4); },
    sticky() { flat(1); for (let i = 0; i < 5; i++) col(x++, h, 6); flat(3, { gems: true }); },
    ice() { for (let i = 0; i < 7; i++) { col(x, h, 7); if (i % 2) gem(x, h - 2); x++; } x += 3; flat(3); },
    crumble() { flat(2); const w = ri(6, 9); for (let i = 0; i < w; i++) { set(x, h, 8); if (i % 2) gem(x, h - 2); x++; } flat(3); },
    cannon() {
      flat(3); const cx = x; col(x, h); x++; col(x, h); x++;
      E.cannons.push({ x: cx * T, y: h * T, t: 0, state: 'idle' });
      const nh = Math.max(6, h - 4); x += 8;
      for (let i = 0; i < 9; i++) gem(cx + 3 + i, h - 6 - Math.round(3 * Math.sin(i / 8 * Math.PI)));
      if (rnd() < .5) E.stars.push({ x: (cx + 7) * T + 4, y: (h - 10) * T });
      h = nh; flat(12, { gems: true });
    },
    plane() {
      flat(3); const px = x; col(x, h); x++; col(x, h); x++; col(x, h); x++;
      E.planes.push({ x: px * T, y: h * T - 10, home: px * T, state: 'idle', vy: 0, x0: px * T, y0: h * T - 10 });
      const L = ri(26, 34) + Math.min(10, Math.floor(f / 10)); const gapS = Math.max(5, 7 - Math.floor(f / 30));
      let gc = h - 4;
      for (let i = 5; i < L - 3; i += ri(6, 8)) {
        gc = Math.max(5, Math.min(18, gc + ri(-4, 4)));
        const top = gc - Math.ceil(gapS / 2), bot = gc + Math.floor(gapS / 2) + 1;
        for (let k = 0; k < 2; k++) { for (let y = 0; y < top; y++) set(x + i + k, y, 1); for (let y = bot; y < R; y++) set(x + i + k, y, 1); }
        gem(x + i - 2, gc); if (rnd() < .2) E.stars.push({ x: (x + i - 3) * T + 4, y: gc * T });
      }
      x += L; h = Math.max(10, Math.min(20, gc + 4)); E.planes[E.planes.length - 1].end = x * T; flat(6, { gems: true });
    },
    ceiling() {
      flat(3); const c = Math.max(2, h - 7); const X0 = x; const L = ri(13, 17);
      E.orbs.push({ x: X0 * T + 8, y: (h - 1) * T, dir: -1, cd: 0 });
      for (let i = 0; i <= L + 2; i++) { for (let y = Math.max(0, c - 2); y <= c; y++) set(X0 + i, y, 1); if (i > 2 && i < L - 4 && i % 2) gem(X0 + i, c + 2); }
      const nsp = Math.min(3, 1 + Math.floor(f / 25));
      for (let k = 0; k < nsp; k++) { const sp = X0 + 5 + k * 4; if (sp < X0 + L - 6) set(sp, c + 1, 3); }
      E.orbs.push({ x: (X0 + L - 4) * T + 8, y: (c + 2) * T, dir: 1, cd: 0 });
      x = X0 + L - 3; flat(8, { gems: true });
    },
  };
  // start pad
  flat(8);
  let order;
  if (f === 1) order = ['flat', 'gap', 'step', 'spring', 'flat', 'spikes', 'cannon', 'gap', 'hop'];
  else if (f === 2) order = ['flat', 'speed', 'step', 'plane', 'spikes', 'gap', 'crumble'];
  else if (f === 3) order = ['flat', 'ceiling', 'gap', 'mover', 'spikes', 'spring', 'hop'];
  else order = null;
  const pool = [['flat', 3], ['gap', 6], ['step', 4], ['spikes', 5], ['hop', 4], ['spring', 3], ['speed', 3], ['crumble', f > 3 ? 3 : 0], ['mover', f > 4 ? (th.movers ? 6 : 3) : 0], ['cannon', 2], ['plane', f > 4 ? 1.4 : 0], ['ceiling', f > 4 ? 1.8 : 0], ['ice', th.ice ? 5 : 1], ['sticky', th.sticky ? 4 : 0.6]];
  const pick = () => { const tot = pool.reduce((s, p) => s + p[1], 0); let r = rnd() * tot; for (const p of pool) { r -= p[1]; if (r <= 0) return p[0]; } return 'flat'; };
  let i = 0, bigCount = 0;
  while (x < len) {
    let s = order ? order[i] : pick(); i++;
    if (order && i > order.length) { order = null; s = pick(); }
    if (['plane', 'cannon', 'ceiling'].includes(s)) { if (bigCount >= (final ? 6 : 2)) s = 'gap'; else bigCount++; }
    SEG[s]();
  }
  flat(4);
  const door = { x: (x + 1) * T, y: (h - 3) * T };
  flat(10);
  // fill rest with a wall
  for (let cx = x; cx < cols; cx++) for (let y = 0; y < R; y++) set(cx, y, 1);
  // skyline for parallax
  const sky = [0, 1].map(l => Array.from({ length: 80 }, () => rnd()));
  return { f, th, cols, map, get, set, E, door, sky, startY: 0 };
}

// ------------------------------------------------------------------ state
let L = null;           // level
let P = null;           // player
let parts = [];
let wallX = 0, liquidY = 0, tFloor = 0, cam = { x: 0, y: 0 }, shake = 0, flash = 0, fadeT = 0, fadeDir = 0, fadeCb = null;
let screen = 'menu';
let input = { l: false, r: false, j: false, d: false, jp: false };
let crumbleT = new Map();
let sprite = null;
let trailT = 0, rainbow = [];

function stats() {
  const u = S.up; const th = L ? L.th : THEMES[0];
  return { run: 150 * (1 + .07 * u.speed), jump: 430 * (1 + .05 * u.jump), dbl: u.dbl > 0, magnet: [0, 34, 56, 80][u.magnet], slow: 1 - .08 * u.slow, grav: th.lowg ? 1150 : 1400 };
}
function startFloor(f) {
  L = genFloor(f);
  const st = stats();
  P = { x: 2 * T, y: 0, w: 12, h: 20, vx: 0, vy: 0, g: 1, ground: false, face: 1, coyote: 0, buf: 0, jumps: 0, mode: 'run', boost: 0, launched: false, shield: S.up.shield, inv: 0, sq: 0, gtile: 0, t: 0, held: null };
  // place on ground
  let gy = 0; while (gy < R && !SOLID[L.get(2, gy)]) gy++; P.y = gy * T - P.h;
  wallX = -T * 4; liquidY = R * T - 20; tFloor = 0; parts = []; crumbleT.clear(); rainbow = [];
  cam.x = 0; cam.y = Math.max(0, Math.min(R * T - VH, P.y - VH * .55));
  sprite = buildSprite(S.eq.av, S.eq);
  void st; updateHud(true);
}

// ------------------------------------------------------------------ physics helpers
const tileAt = (px, py) => L.get(Math.floor(px / T), Math.floor(py / T));
function solidAt(px, py) { if (px < 0) return true; if (py < 0 || py >= R * T) return false; return SOLID[tileAt(px, py)] === 1; }
function boxHit(x, y, w, h) {
  const x0 = Math.floor(x / T), x1 = Math.floor((x + w - .01) / T), y0 = Math.floor(y / T), y1 = Math.floor((y + h - .01) / T);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) { if (tx < 0) return true; if (ty < 0 || ty >= R) continue; if (SOLID[L.get(tx, ty)]) return true; }
  return false;
}
function spikeHit(x, y, w, h) {
  const x0 = Math.floor(x / T), x1 = Math.floor((x + w) / T), y0 = Math.floor(y / T), y1 = Math.floor((y + h) / T);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    const v = L.get(tx, ty); if (v !== 2 && v !== 3) continue;
    const sx = tx * T + 3, sw = T - 6, sy = v === 2 ? ty * T + 7 : ty * T, sh = 9;
    if (x < sx + sw && x + w > sx && y < sy + sh && y + h > sy) return true;
  }
  return false;
}
function burst(x, y, cols, n = 14, spd = 120, size = 2) {
  for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, s = spd * (.3 + Math.random()); parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, life: .5 + Math.random() * .5, max: 1, col: cols[i % cols.length], size, g: 300 }); }
}
function dust(x, y, dir = 0) { for (let i = 0; i < 5; i++) parts.push({ x: x + (Math.random() - .5) * 8, y, vx: (Math.random() - .5) * 40 - dir * 30, vy: -Math.random() * 30 * P.g, life: .35, max: .35, col: 'rgba(255,255,255,.7)', size: 2, g: 0 }); }

// ------------------------------------------------------------------ update
function die(reason) {
  if (P.mode === 'dead' || P.mode === 'exit') return;
  if (reason === 'spike' && P.shield > 0 && P.inv <= 0) { P.shield--; P.inv = 1.2; SFX.shield(); P.vy = -300 * P.g; toast('방패가 막아줬어요!'); updateHud(true); return; }
  if (P.inv > 0 && reason === 'spike') return;
  P.mode = 'dead'; P.deadT = 0; S.deaths++; save(); SFX.die(); shake = .35; flash = .25;
  const av = avByKey[S.eq.av]; burst(P.x + 6, P.y + 10, av.pal.slice(0, 5), 26, 170, 3);
}
function update(dt) {
  tFloor += dt; P.t += dt;
  const st = stats();
  const th = L.th;
  // wall + liquid
  const base = (48 + L.f * 1.05) * st.slow;
  const gap = P.x - wallX;
  const rubber = gap > 300 ? (gap - 300) * 1.4 : 0;
  if (tFloor > 1.2) wallX += (base + rubber) * dt;
  const lv = (2.2 + L.f * .1) * st.slow * (1 + tFloor / 40);
  if (tFloor > 1.5) liquidY -= lv * dt;
  // movers
  for (const m of L.E.movers) { const nx = m.x0 + (m.ax ? (Math.sin(tFloor * m.spd + m.ph) * .5 + .5) * m.ax : 0); const ny = m.y0 - (m.ay ? (Math.sin(tFloor * m.spd + m.ph) * .5 + .5) * m.ay : 0); m.dx = nx - m.x; m.dy = ny - m.y; m.x = nx; m.y = ny; }
  // particles
  for (const p of parts) { p.life -= dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
  parts = parts.filter(p => p.life > 0);
  if (parts.length > 500) parts.splice(0, parts.length - 500);
  // ambient fx
  ambient(dt);

  if (P.mode === 'dead') { P.deadT += dt; if (P.deadT > 1) fade(() => startFloor(L.f)); return; }
  if (P.mode === 'exit') { P.exitT += dt; P.x += 40 * dt; if (P.exitT > .7 && !fadeCb) fade(floorClear); return; }
  if (P.inv > 0) P.inv -= dt;

  if (P.mode === 'cannon') { cannonUpdate(dt); }
  else if (P.mode === 'plane') { planeUpdate(dt, st); }
  else runUpdate(dt, st);

  // collectibles
  const cx = P.x + P.w / 2, cy = P.y + P.h / 2;
  for (const g of L.E.gems) {
    if (g.taken) continue;
    const dx = cx - g.x - 3, dy = cy - g.y - 3, d = Math.hypot(dx, dy);
    if (st.magnet && d < st.magnet) { g.x += dx / d * 260 * dt; g.y += dy / d * 260 * dt; }
    if (d < 12) { g.taken = true; S.gems++; SFX.gem(); burst(g.x + 3, g.y + 3, ['#4cf0ff', '#ffffff'], 6, 60, 1); updateHud(); }
  }
  for (const s of L.E.stars) {
    if (s.taken) continue;
    if (Math.hypot(cx - s.x - 3, cy - s.y - 3) < 13) { s.taken = true; S.stars++; SFX.star(); burst(s.x + 3, s.y + 3, ['#ffd23f', '#ffffff'], 14, 90, 2); toast('별 조각!'); updateHud(); }
  }
  // hazards
  if (P.mode !== 'dead') {
    if (P.y + P.h > liquidY + 4) die('liquid');
    else if (P.y > R * T + 40 || P.y < -80 && P.g < 0) die('fall');
    else if (P.mode === 'run' && spikeHit(P.x + 1, P.y + 2, P.w - 2, P.h - 3)) die('spike');
  }
  if (P.mode === 'run' && P.x < wallX) { P.x = wallX; if (boxHit(P.x, P.y, P.w, P.h)) die('wall'); }
  if (P.mode === 'plane' && P.x < wallX) die('wall');
  // door
  if (P.mode === 'run' && P.x + P.w > L.door.x + 6 && P.x < L.door.x + 26 && P.y + P.h > L.door.y && P.y < L.door.y + 48) { P.mode = 'exit'; P.exitT = 0; SFX.door(); }
  // trail
  trailEmit(dt);
  // camera
  const tx = Math.max(0, Math.min(L.cols * T - VW, P.x - VW * .36));
  const ty = Math.max(0, Math.min(R * T - VH, P.y - VH * (P.g > 0 ? .55 : .4)));
  cam.x += (tx - cam.x) * Math.min(1, dt * 8); cam.y += (ty - cam.y) * Math.min(1, dt * 5);
  if (shake > 0) shake -= dt;
  updateHud();
}
function runUpdate(dt, st) {
  const g = P.g;
  // tile under feet
  const fy = g > 0 ? P.y + P.h + 1 : P.y - 1;
  const ft = P.ground ? (tileAt(P.x + P.w / 2, fy) || tileAt(P.x + 1, fy) || tileAt(P.x + P.w - 1, fy)) : 0;
  P.gtile = ft;
  const ice = ft === 7, sticky = ft === 6;
  let max = st.run * (sticky ? .45 : 1);
  const dir = (input.r ? 1 : 0) - (input.l ? 1 : 0);
  if (dir) P.face = dir;
  const acc = ice ? 380 : P.ground ? 1500 : 1050;
  const fric = ice ? 120 : P.ground ? 1700 : 260;
  if (P.boost > 0) { P.boost -= dt; max = Math.max(max, 330); }
  if (P.launched) {
    P.vx += dir * 300 * dt;
  } else if (dir) {
    if (Math.sign(P.vx) !== dir && P.vx !== 0) P.vx += dir * fric * dt;
    P.vx += dir * acc * dt; if (Math.abs(P.vx) > max) P.vx = Math.sign(P.vx) * Math.max(max, Math.abs(P.vx) - fric * dt);
  } else {
    const s = Math.sign(P.vx); P.vx -= s * fric * dt; if (Math.sign(P.vx) !== s) P.vx = 0;
  }
  if (P.boost > 0 && P.ground && !dir) P.vx = Math.max(P.vx, 300);
  // jump
  if (P.ground) { P.coyote = .09; P.jumps = st.dbl ? 1 : 0; } else P.coyote -= dt;
  if (input.jp) P.buf = .12; else P.buf -= dt;
  if (P.buf > 0) {
    if (P.coyote > 0) { P.vy = -st.jump * (sticky ? .72 : 1) * g; P.coyote = 0; P.buf = 0; P.ground = false; SFX.jump(); dust(P.x + 6, g > 0 ? P.y + P.h : P.y, P.face); P.sq = .12; }
    else if (P.jumps > 0) { P.vy = -st.jump * .9 * g; P.jumps--; P.buf = 0; SFX.jump(); burst(P.x + 6, P.y + (g > 0 ? P.h : 0), ['#ffffff'], 6, 60, 1); }
  }
  if (!input.j && P.vy * g < -160 && !P.launched && !P.bounced) P.vy = -160 * g;
  P.vy += st.grav * g * dt; if (P.vy * g > 620) P.vy = 620 * g;
  // move X
  P.x += P.vx * dt;
  if (boxHit(P.x, P.y, P.w, P.h)) {
    if (P.vx > 0) P.x = Math.floor((P.x + P.w) / T) * T - P.w - .01; else if (P.vx < 0) P.x = (Math.floor(P.x / T) + 1) * T + .01;
    P.vx = 0; if (P.launched) P.launched = false;
  }
  // move Y
  const wasGround = P.ground; const prevBottom = P.y + P.h; const prevVy = P.vy;
  P.y += P.vy * dt; P.ground = false;
  if (boxHit(P.x, P.y, P.w, P.h)) {
    if (P.vy * g > 0) { // landing
      if (g > 0) P.y = Math.floor((P.y + P.h) / T) * T - P.h - .01; else P.y = (Math.floor(P.y / T) + 1) * T + .01;
      P.ground = true; P.launched = false; P.bounced = false;
    } else {
      if (P.vy > 0) P.y = Math.floor((P.y + P.h) / T) * T - P.h - .01; else P.y = (Math.floor(P.y / T) + 1) * T + .01;
    }
    P.vy = 0;
  }
  // moving platforms (one-way, normal gravity only)
  if (g > 0 && P.vy >= 0) for (const m of L.E.movers) {
    if (P.x + P.w > m.x && P.x < m.x + m.w && prevBottom <= m.y + 3 + Math.max(0, m.dy) && P.y + P.h >= m.y) { P.y = m.y - P.h - .01; P.vy = 0; P.ground = true; P.launched = false; P.x += m.dx; if (boxHit(P.x, P.y, P.w, P.h)) P.x -= m.dx; }
  }
  if (P.ground && !wasGround) { P.sq = -.14; if (prevVy * g > 300) dust(P.x + 6, g > 0 ? P.y + P.h : P.y); }
  // special tiles on landing
  if (P.ground) {
    const fy2 = g > 0 ? P.y + P.h + 1 : P.y - 1;
    const keys = [P.x + 2, P.x + P.w / 2, P.x + P.w - 2];
    const tt = keys.map(kx => tileAt(kx, fy2));
    if (tt.includes(4) && g > 0) { P.vy = -640 * (1 + .03 * S.up.jump); P.ground = false; P.bounced = true; SFX.spring(); P.sq = .2; burst(P.x + 6, P.y + P.h, ['#ff4d4d', '#ffd23f'], 8, 80, 2); }
    if (tt.includes(5)) { if (P.boost <= 0) SFX.boost(); P.boost = .9; P.vx = Math.max(P.vx, 330); }
    keys.forEach((kx, i) => { if (tt[i] === 8) { const k = Math.floor(kx / T) + ',' + Math.floor(fy2 / T); if (!crumbleT.has(k)) { crumbleT.set(k, 0); SFX.crumble(); } } });
  }
  for (const [k, t] of crumbleT) {
    const nt = t + dt; crumbleT.set(k, nt);
    if (nt > .38) { const [tx, ty] = k.split(',').map(Number); if (L.get(tx, ty) === 8) { L.set(tx, ty, 0); burst(tx * T + 8, ty * T + 8, [L.th.tile[0], L.th.tile[1]], 8, 60, 2); } crumbleT.delete(k); }
  }
  if (P.sq > 0) P.sq = Math.max(0, P.sq - dt); else if (P.sq < 0) P.sq = Math.min(0, P.sq + dt);
  // orbs
  for (const o of L.E.orbs) {
    o.cd -= dt;
    if (o.cd <= 0 && Math.abs(P.x + 6 - o.x) < 12 && Math.abs(P.y + 10 - o.y) < 16 && P.g !== o.dir) {
      P.g = o.dir; P.vy = 120 * P.g; o.cd = .5; SFX.flip(); burst(o.x, o.y, ['#c77dff', '#ffffff'], 12, 90, 2); P.ground = false;
    }
  }
  // cannons
  for (const c of L.E.cannons) {
    if (c.state === 'idle' && P.x + P.w > c.x + 2 && P.x < c.x + 28 && P.y + P.h > c.y - 26 && P.y < c.y) {
      c.state = 'loaded'; c.t = 0; P.mode = 'cannon'; P.held = c; P.vx = 0; P.vy = 0; P.g = 1; beep(300, .1, 'square', .04, -100);
    }
  }
  // planes
  for (const pl of L.E.planes) {
    if (pl.state === 'idle' && P.x + P.w > pl.x + 4 && P.x < pl.x + 22 && P.y + P.h > pl.y - 4 && P.y < pl.y + 10) {
      pl.state = 'fly'; pl.vy = -110; P.mode = 'plane'; P.held = pl; P.g = 1; beep(200, .3, 'sawtooth', .03, 200); toast('점프 키를 누르면 위로!');
    }
  }
}
function cannonUpdate(dt) {
  const c = P.held; c.t += dt;
  P.x = c.x + 8; P.y = c.y - 22;
  if (c.t > .65 || (input.jp && c.t > .12)) {
    c.state = 'fired'; c.t = 0; P.mode = 'run'; P.held = null;
    P.x = c.x + 22; P.y = c.y - 40; P.vx = 330; P.vy = -560; P.launched = true; P.ground = false; P.bounced = true;
    SFX.cannon(); shake = .25; burst(c.x + 30, c.y - 34, ['#ffffff', '#d8d8d8', '#ffb000'], 16, 120, 3);
  }
}
function planeUpdate(dt) {
  const pl = P.held;
  const up = input.j, down = input.d;
  pl.vy += (up ? -900 : down ? 700 : 420) * dt; pl.vy = Math.max(-170, Math.min(170, pl.vy));
  pl.x += 175 * dt; pl.y += pl.vy * dt;
  P.x = pl.x + 7; P.y = pl.y - 13; P.vx = 175; P.vy = pl.vy;
  if (pl.y < 4) { pl.y = 4; pl.vy = 0; }
  if (parts.length < 400 && Math.random() < .5) parts.push({ x: pl.x - 1, y: pl.y + 4, vx: -60, vy: (Math.random() - .5) * 20, life: .4, max: .4, col: 'rgba(255,255,255,.6)', size: 2, g: 0 });
  // crash
  if (boxHit(pl.x + 2, pl.y + 1, 19, 6) || boxHit(P.x + 2, P.y + 2, P.w - 4, 10)) {
    if (P.shield > 0) { P.shield--; SFX.shield(); pl.vy = -pl.vy * .8 - 60; pl.y += pl.vy * dt * 3; toast('방패가 막아줬어요!'); updateHud(true); }
    else { pl.state = 'crash'; P.mode = 'run'; die('crash'); return; }
  }
  if (pl.x > pl.end + 8) {
    pl.state = 'gone'; P.mode = 'run'; P.held = null; P.vx = 160; P.vy = -280; P.ground = false; P.bounced = true; P.launched = false;
    beep(500, .15, 'triangle', .05, 300);
  }
}
function trailEmit(dt) {
  const k = S.eq.trail; if (!k || P.mode === 'dead') return;
  const tr = trailByKey[k];
  const moving = Math.abs(P.vx) > 40 || !P.ground;
  if (k === 'rainbow') { if (moving) rainbow.push({ x: P.x + (P.face > 0 ? 0 : P.w), y: P.y + P.h / 2, life: .5 }); for (const r of rainbow) r.life -= dt; rainbow = rainbow.filter(r => r.life > 0); return; }
  trailT -= dt; if (!moving || trailT > 0) return; trailT = .06;
  parts.push({ x: P.x + (P.face > 0 ? -2 : P.w + 2), y: P.y + 6 + Math.random() * 10, vx: -P.face * 20, vy: (Math.random() - .5) * 20 - 10, life: .6, max: .6, col: tr.cols[Math.floor(Math.random() * tr.cols.length)], shape: tr.shapes[Math.floor(Math.random() * tr.shapes.length)], g: k === 'fire' ? -40 : 10 });
}
function ambient(dt) {
  const fx = L.th.fx; if (Math.random() > dt * 18) return;
  const x = cam.x + Math.random() * VW, y = cam.y + Math.random() * VH;
  const col = { ember: '#ffb000', bubble: '#bfe8ff', spore: '#c8ff7a', snow: '#ffffff', sand: '#ffe0a0', sprinkle: ['#ff5d8f', '#4cc9f0', '#ffd23f', '#8ac926'][Math.floor(Math.random() * 4)], steam: 'rgba(220,220,230,.5)', star: '#ffffff', wisp: '#8f6bd6', sparkle: '#ffffff' }[fx];
  const vy = { ember: -30, bubble: -25, spore: -8, snow: 30, sand: 6, sprinkle: 25, steam: -20, star: 0, wisp: -10, sparkle: -6 }[fx];
  const vx = fx === 'sand' ? -80 : fx === 'snow' ? -12 : 0;
  parts.push({ x, y: fx === 'snow' || fx === 'sprinkle' ? cam.y - 4 : fx === 'ember' || fx === 'bubble' ? cam.y + VH : y, vx, vy, life: 4, max: 4, col, size: fx === 'steam' ? 3 : 1, g: 0, amb: true });
}

// ------------------------------------------------------------------ draw
function draw() {
  const th = L.th;
  const sx = shake > 0 ? (Math.random() - .5) * 6 : 0, sy = shake > 0 ? (Math.random() - .5) * 6 : 0;
  const cx = Math.round(cam.x + sx), cy = Math.round(cam.y + sy);
  // sky
  const sk = ctx.createLinearGradient(0, 0, 0, VH);
  if (th.rainbow) { const h0 = (tFloor * 20) % 360; sk.addColorStop(0, `hsl(${h0},80%,72%)`); sk.addColorStop(1, `hsl(${(h0 + 60) % 360},90%,88%)`); }
  else { sk.addColorStop(0, th.sky[0]); sk.addColorStop(.6, th.sky[1]); sk.addColorStop(1, th.sky[2]); }
  ctx.fillStyle = sk; ctx.fillRect(0, 0, VW, VH);
  if (th.key === 'space' || th.key === 'final' || th.key === 'shadow') { ctx.fillStyle = '#fff'; for (let i = 0; i < 60; i++) { const x = (hash(i, 1) * 900 - cx * .05) % 480; ctx.globalAlpha = .3 + hash(i, 2) * .7; ctx.fillRect((x + 480) % 480, hash(i, 3) * 200, 1, 1); } ctx.globalAlpha = 1; }
  skyline(cx, cy, 0, th.far, .15); skyline(cx, cy, 1, th.mid, .4);
  // ambient behind
  for (const p of parts) if (p.amb) { ctx.globalAlpha = Math.min(1, p.life); ctx.fillStyle = p.col; ctx.fillRect(Math.round(p.x - cx), Math.round(p.y - cy), p.size, p.size); }
  ctx.globalAlpha = 1;
  // tiles
  const x0 = Math.floor(cx / T), x1 = Math.ceil((cx + VW) / T), y0 = Math.floor(cy / T), y1 = Math.ceil((cy + VH) / T);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) { const v = L.get(tx, ty); if (v) drawTile(tx, ty, v, tx * T - cx, ty * T - cy, th); }
  // movers
  for (const m of L.E.movers) { const mx = Math.round(m.x - cx), my = Math.round(m.y - cy); ctx.fillStyle = '#1a1423'; ctx.fillRect(mx - 1, my - 1, m.w + 2, 10); ctx.fillStyle = th.tile[1]; ctx.fillRect(mx, my, m.w, 8); ctx.fillStyle = th.tile[2]; ctx.fillRect(mx, my, m.w, 2); for (let i = 4; i < m.w; i += 8) { ctx.fillStyle = '#ffd23f'; ctx.fillRect(mx + i, my + 4, 3, 2); } }
  // door
  drawDoor(L.door.x - cx, L.door.y - cy, th);
  // collectibles
  const bob = Math.round(Math.sin(tFloor * 4) * 1.5);
  for (const g of L.E.gems) if (!g.taken) drawMap(GEM, GEMP, g.x - cx, g.y - cy + bob, false);
  for (const s of L.E.stars) if (!s.taken) { ctx.globalAlpha = .35 + .2 * Math.sin(tFloor * 6); ctx.fillStyle = '#ffd23f'; ctx.fillRect(s.x - cx - 2, s.y - cy - 2 + bob, 11, 11); ctx.globalAlpha = 1; drawMap(STAR, STARP, s.x - cx, s.y - cy + bob, false); }
  for (const o of L.E.orbs) drawOrb(o.x - cx, o.y - cy, o.dir);
  for (const c of L.E.cannons) drawCannon(c.x - cx, c.y - cy, c);
  // player
  if (P.mode !== 'dead') drawPlayer(cx, cy);
  for (const pl of L.E.planes) if (pl.state !== 'gone' && pl.state !== 'crash') drawPlane(pl.x - cx, pl.y - cy, pl);
  // rainbow trail
  if (rainbow.length > 1) { const cols = trailByKey.rainbow.cols; cols.forEach((c, i) => { ctx.fillStyle = c; for (const r of rainbow) ctx.fillRect(Math.round(r.x - cx) - 2, Math.round(r.y - cy) - 5 + i * 2, 3, 2); }); }
  // particles
  for (const p of parts) {
    if (p.amb) continue;
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.max * 1.5)); ctx.fillStyle = p.col;
    if (p.shape) { const px = Math.round(p.x - cx), py = Math.round(p.y - cy); p.shape.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === 'X') ctx.fillRect(px + i, py + j, 1, 1); }); }
    else ctx.fillRect(Math.round(p.x - cx), Math.round(p.y - cy), p.size, p.size);
  }
  ctx.globalAlpha = 1;
  // liquid
  drawLiquid(cx, cy, th);
  // wall
  drawWall(cx, cy, th);
  // darkness
  if (th.dark) { const px = P.x + 6 - cx, py = P.y + 10 - cy; const gr = ctx.createRadialGradient(px, py, 30, px, py, 150); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.88)'); ctx.fillStyle = gr; ctx.fillRect(0, 0, VW, VH); }
  if (flash > 0) { ctx.fillStyle = `rgba(255,255,255,${flash * 2})`; ctx.fillRect(0, 0, VW, VH); flash -= 1 / 60; }
  // danger overlay
  const d = Math.max(0, 1 - (P.x - wallX) / 110);
  $('danger').style.opacity = screen === 'play' ? d.toFixed(2) : 0;
}
function skyline(cx, cy, layer, col, k) {
  const th = L.th; const arr = L.sky[layer]; const base = VH - 30 - layer * 0 + Math.round(-cy * k * .3);
  ctx.fillStyle = col;
  const w = layer ? 26 : 40; const off = (cx * k) % (w * arr.length);
  for (let i = -1; i < VW / w + 2; i++) {
    const idx = ((Math.floor((cx * k) / w) + i) % arr.length + arr.length) % arr.length; const v = arr[idx];
    const x = i * w - (cx * k) % w; const hgt = 30 + v * (layer ? 70 : 110);
    const s = th.sil; const top = base - hgt;
    if (s === 'peaks' || s === 'snowpeaks') { for (let j = 0; j < w; j += 2) { const t = 1 - Math.abs(j - w / 2) / (w / 2); ctx.fillRect(Math.round(x + j), Math.round(base - hgt * t), 2, Math.ceil(hgt * t) + 60); if (s === 'snowpeaks' && layer === 0 && t > .7) { ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(x + j), Math.round(base - hgt * t), 2, 4); ctx.fillStyle = col; } } if (s === 'peaks' && layer === 0 && v > .7) { ctx.fillStyle = '#ff6a1a'; ctx.fillRect(Math.round(x + w / 2 - 2), Math.round(top), 4, 3); ctx.fillStyle = col; } }
    else if (s === 'dunes' || s === 'clouds') { for (let j = 0; j < w; j += 2) { const t = Math.sin(j / w * Math.PI); ctx.fillRect(Math.round(x + j), Math.round(base - hgt * .6 * t - 10), 2, 200); } if (s === 'dunes' && layer === 0 && v > .8) { for (let j = 0; j < 20; j += 2) ctx.fillRect(Math.round(x + 10 + j), Math.round(top + 20 + Math.abs(j - 10)), 2, 80); } }
    else if (s === 'kelp' || s === 'trees') { ctx.fillRect(Math.round(x + w / 2 - 2), Math.round(top), 4, hgt + 80); for (let j = 0; j < hgt; j += 10) ctx.fillRect(Math.round(x + w / 2 + (j % 20 ? 2 : -8)), Math.round(top + j), 6, 3); ctx.fillRect(Math.round(x), Math.round(base - 8), w, 100); }
    else if (s === 'lollipop') { ctx.fillRect(Math.round(x + w / 2 - 1), Math.round(top + 10), 2, hgt + 60); ctx.beginPath(); ctx.arc(Math.round(x + w / 2), Math.round(top + 8), 9 + layer * -2, 0, 7); ctx.fill(); ctx.fillRect(Math.round(x), Math.round(base - 6), w, 100); }
    else if (s === 'chimneys' || s === 'pillars' || s === 'spires') { const cw = s === 'spires' ? 8 : 14; ctx.fillRect(Math.round(x + 4), Math.round(top), cw, hgt + 80); if (s === 'spires') ctx.fillRect(Math.round(x + 7), Math.round(top - 10), 2, 10); if (s === 'pillars') { ctx.fillRect(Math.round(x + 1), Math.round(top), cw + 6, 4); } ctx.fillRect(Math.round(x), Math.round(base - 20), w, 100); }
    else if (s === 'planets') { if (layer === 0 && v > .75) { ctx.beginPath(); ctx.arc(Math.round(x + w / 2), Math.round(60 + v * 40), 10 + v * 10, 0, 7); ctx.fill(); } }
  }
  void off;
}
function drawTile(tx, ty, v, x, y, th) {
  const [top, fill, hi, dark] = th.tile;
  const above = L.get(tx, ty - 1), below = L.get(tx, ty + 1);
  if (v === 2 || v === 3) { // spikes
    for (let k = 0; k < 2; k++) {
      const bx = x + k * 8;
      for (let j = 0; j < 8; j++) { const ww = Math.max(2, 8 - j); ctx.fillStyle = '#1a1423'; ctx.fillRect(bx + ((8 - ww) >> 1), v === 2 ? y + 15 - j : y + j, ww, 1); }
      for (let j = 0; j < 6; j++) { const ww = Math.max(1, 6 - j); ctx.fillStyle = j < 2 ? th.spike : '#ffffff'; ctx.fillRect(bx + ((8 - ww) >> 1), v === 2 ? y + 14 - j : y + 1 + j, ww, 1); }
    }
    return;
  }
  if (v === 8) { const k = tx + ',' + ty; const jit = crumbleT.has(k) ? (Math.random() - .5) * 2 : 0; ctx.fillStyle = '#1a1423'; ctx.fillRect(x + jit, y, T, 8); ctx.fillStyle = '#b08850'; ctx.fillRect(x + 1 + jit, y + 1, T - 2, 5); ctx.fillStyle = '#e0bc80'; ctx.fillRect(x + 1 + jit, y + 1, T - 2, 1); ctx.fillStyle = '#1a1423'; ctx.fillRect(x + 5 + jit, y + 2, 1, 3); ctx.fillRect(x + 6 + jit, y + 4, 2, 1); ctx.fillRect(x + 11 + jit, y + 1, 1, 3); return; }
  const top3 = !SOLID[above];
  ctx.fillStyle = fill; ctx.fillRect(x, y, T, T);
  // texture
  ctx.fillStyle = dark;
  for (let k = 0; k < 3; k++) { const hx = hash(tx * 3 + k, ty); if (hx < .7) ctx.fillRect(x + Math.floor(hash(tx, ty * 7 + k) * 13) + 1, y + Math.floor(hash(tx * 5 + k, ty) * 12) + 3, 2, 2); }
  if (!SOLID[L.get(tx - 1, ty)]) { ctx.fillStyle = dark; ctx.fillRect(x, y, 1, T); }
  if (!SOLID[L.get(tx + 1, ty)]) { ctx.fillStyle = dark; ctx.fillRect(x + T - 1, y, 1, T); }
  if (!SOLID[below]) { ctx.fillStyle = dark; ctx.fillRect(x, y + T - 2, T, 2); }
  if (top3) { ctx.fillStyle = top; ctx.fillRect(x, y, T, 5); ctx.fillStyle = hi; ctx.fillRect(x, y, T, 2); ctx.fillStyle = dark; ctx.fillRect(x, y + 5, T, 1); if (hash(tx, ty) > .6) { ctx.fillStyle = hi; ctx.fillRect(x + 3 + (hash(ty, tx) * 8 | 0), y + 5, 2, 2); } }
  if (v === 4) { // spring
    ctx.fillStyle = '#1a1423'; ctx.fillRect(x + 1, y - 6, 14, 7);
    const s = Math.sin(tFloor * 10) > 0 ? 0 : 1;
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(x + 3, y - 3 + s, 10, 1); ctx.fillRect(x + 3, y - 1 + s, 10, 1);
    ctx.fillStyle = '#ff3d3d'; ctx.fillRect(x + 2, y - 5 + s, 12, 2); ctx.fillStyle = '#ff9a9a'; ctx.fillRect(x + 3, y - 5 + s, 4, 1);
  } else if (v === 5) { // speed
    ctx.fillStyle = '#1e9e4a'; ctx.fillRect(x, y, T, 5); ctx.fillStyle = '#7dffa0';
    const o = Math.floor(tFloor * 20) % 8; for (let k = -1; k < 2; k++) { const ax = x + k * 8 + o; for (let j = 0; j < 3; j++) { ctx.fillRect(ax + j, y + 1 + j, 1, 1); ctx.fillRect(ax + j, y + 3 - j + 1, 1, 1); } }
  } else if (v === 6) { // sticky
    ctx.fillStyle = '#ff5fa2'; ctx.fillRect(x, y, T, 4); ctx.fillStyle = '#ffb3d6'; ctx.fillRect(x + 2, y, 5, 1);
    ctx.fillStyle = '#ff5fa2'; ctx.fillRect(x + 4, y + 4, 2, 3 + (Math.sin(tFloor * 2 + tx) > 0 ? 1 : 0)); ctx.fillRect(x + 11, y + 4, 2, 2);
  } else if (v === 7) { // ice
    ctx.fillStyle = '#bfefff'; ctx.fillRect(x, y, T, 5); ctx.fillStyle = '#ffffff'; ctx.fillRect(x + ((tx * 5) % 10), y + 1, 4, 1); ctx.fillStyle = '#7cc8ea'; ctx.fillRect(x, y + 5, T, 1);
  }
}
function drawDoor(x, y, th) {
  x = Math.round(x); y = Math.round(y);
  ctx.fillStyle = '#1a1423'; ctx.fillRect(x - 2, y - 2, 36, 50);
  ctx.fillStyle = th.tile[2]; ctx.fillRect(x, y, 32, 48);
  ctx.fillStyle = '#5b3a29'; ctx.fillRect(x + 4, y + 6, 24, 42);
  ctx.fillStyle = '#7a4f36'; for (let i = 0; i < 3; i++) ctx.fillRect(x + 6 + i * 8, y + 8, 5, 38);
  ctx.fillStyle = '#ffd23f'; ctx.fillRect(x + 23, y + 28, 3, 3);
  const a = Math.round(Math.sin(tFloor * 5) * 2);
  ctx.fillStyle = '#ffd23f'; for (let j = 0; j < 5; j++) ctx.fillRect(x + 16 - j, y - 14 + j + a, j * 2 + 1, 1); ctx.fillRect(x + 14, y - 9 + a, 5, 5);
}
function drawOrb(x, y, dir) {
  x = Math.round(x); y = Math.round(y); const p = Math.sin(tFloor * 6) > 0 ? 1 : 0;
  ctx.fillStyle = 'rgba(199,125,255,.3)'; ctx.fillRect(x - 9 - p, y - 9 - p, 18 + p * 2, 18 + p * 2);
  ctx.fillStyle = '#1a1423'; ctx.fillRect(x - 6, y - 7, 12, 14); ctx.fillRect(x - 7, y - 6, 14, 12);
  ctx.fillStyle = '#9d4edd'; ctx.fillRect(x - 5, y - 6, 10, 12); ctx.fillRect(x - 6, y - 5, 12, 10);
  ctx.fillStyle = '#e0aaff'; ctx.fillRect(x - 4, y - 5, 3, 2);
  ctx.fillStyle = '#ffffff'; for (let j = 0; j < 3; j++) { const yy = dir < 0 ? y - 3 + j : y + 3 - j; ctx.fillRect(x - j, yy, j * 2 + 1, 1); } ctx.fillRect(x, dir < 0 ? y : y - 3, 1, 4);
}
function drawCannon(x, y, c) {
  x = Math.round(x); y = Math.round(y);
  const kick = c.state === 'fired' && c.t < .2 ? 2 : 0;
  // barrel (diagonal)
  for (let k = 0; k < 14; k++) { ctx.fillStyle = '#1a1423'; ctx.fillRect(x + 6 + k - kick, y - 18 - k + kick, 9, 9); }
  for (let k = 0; k < 14; k++) { ctx.fillStyle = k > 11 ? '#5a5f6b' : '#3a3f4b'; ctx.fillRect(x + 7 + k - kick, y - 17 - k + kick, 7, 7); ctx.fillStyle = '#6b7280'; ctx.fillRect(x + 8 + k - kick, y - 17 - k + kick, 2, 2); }
  ctx.fillStyle = '#ffd23f'; ctx.fillRect(x + 13 - kick, y - 22 + kick, 3, 3);
  // base
  ctx.fillStyle = '#1a1423'; ctx.fillRect(x + 1, y - 12, 26, 12);
  ctx.fillStyle = '#8b5a2b'; ctx.fillRect(x + 2, y - 11, 24, 10); ctx.fillStyle = '#a8743d'; ctx.fillRect(x + 2, y - 11, 24, 2);
  for (const wx of [6, 20]) { ctx.fillStyle = '#1a1423'; ctx.fillRect(x + wx - 4, y - 8, 8, 8); ctx.fillStyle = '#c9d1da'; ctx.fillRect(x + wx - 3, y - 7, 6, 6); ctx.fillStyle = '#1a1423'; ctx.fillRect(x + wx - 1, y - 5, 2, 2); }
  if (c.state === 'loaded') { ctx.fillStyle = '#ff5a00'; const fl = Math.random() > .5 ? 1 : 0; ctx.fillRect(x + 2, y - 15 - fl, 2, 3); }
}
function drawPlane(x, y, pl) {
  x = Math.round(x); y = Math.round(y);
  const tilt = pl.state === 'fly' ? Math.max(-2, Math.min(2, Math.round(pl.vy / 70))) : 0;
  if (P.mode === 'plane' && P.held === pl) { /* player already drawn behind */ }
  PLANE.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const ch = r[i]; if (ch === '.') continue; if (ch === 'g' && (Math.floor(tFloor * 30) % 2)) continue; ctx.fillStyle = PLANEP[ch]; ctx.fillRect(x + i, y + j + Math.round(tilt * (i - 11) / 11), 1, 1); } });
}
function drawPlayer(cx, cy) {
  if (P.inv > 0 && Math.floor(P.inv * 20) % 2) return;
  if (P.mode === 'cannon' || P.hidden) return;
  const moving = Math.abs(P.vx) > 20 && P.ground;
  const bob = moving ? (Math.floor(P.t * 12) % 2) : 0;
  const sq = P.sq;
  const px = Math.round(P.x - cx), py = Math.round(P.y - cy);
  ctx.save();
  const footY = P.g > 0 ? py + P.h : py;
  ctx.translate(px + P.w / 2, footY);
  ctx.scale(P.face * (1 - sq), P.g * (1 + sq));
  ctx.drawImage(sprite, -14 - OX, -26 - OY - bob);
  ctx.restore();
  if (P.shield > 0 && P.mode === 'run') { ctx.fillStyle = 'rgba(154,209,255,.35)'; ctx.fillRect(px - 3, py - 4, P.w + 6, 2); }
}
function drawLiquid(cx, cy, th) {
  const ly = Math.round(liquidY - cy); if (ly > VH + 10) return;
  const [a, b, c] = th.liquid;
  if (th.rainbow) { const cols = ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93']; for (let i = 0; i < 40; i++) { ctx.fillStyle = cols[(i + Math.floor(tFloor * 4)) % 5]; ctx.fillRect(0, ly + 3 + i * 6, VW, 6); } }
  else { ctx.fillStyle = a; ctx.fillRect(0, ly + 3, VW, VH - ly + 10); }
  for (let x = 0; x < VW; x += 4) {
    const w = Math.round(Math.sin((x + cx) * .05 + tFloor * 3) * 2 + Math.sin((x + cx) * .13 - tFloor * 2));
    ctx.fillStyle = b; ctx.fillRect(x, ly + w, 4, 6); ctx.fillStyle = c; ctx.fillRect(x, ly + w, 4, 2);
  }
  ctx.fillStyle = c; for (let i = 0; i < 12; i++) { const bx = (hash(i, 9) * VW + tFloor * 10 * (i % 3)) % VW; const by = ly + 10 + ((hash(i, 4) * 60 - tFloor * 20) % 60 + 60) % 60; ctx.globalAlpha = .6; ctx.fillRect(bx | 0, by | 0, 2, 2); } ctx.globalAlpha = 1;
  if (th.key === 'lava' || th.key === 'final') { const gr = ctx.createLinearGradient(0, ly - 30, 0, ly); gr.addColorStop(0, 'rgba(255,120,0,0)'); gr.addColorStop(1, 'rgba(255,120,0,.25)'); ctx.fillStyle = gr; ctx.fillRect(0, ly - 30, VW, 30); }
}
function drawWall(cx, cy, th) {
  const wx = Math.round(wallX - cx); if (wx < -4) return;
  const [d, glow] = th.wall;
  ctx.fillStyle = d; ctx.fillRect(0, 0, wx, VH);
  for (let y = -16; y < VH + 16; y += 16) { const yy = y - ((cy + tFloor * 0) % 16); ctx.fillStyle = 'rgba(255,255,255,.05)'; ctx.fillRect(Math.max(0, wx - 30), yy, Math.min(wx, 28), 14); }
  // spiky front edge
  ctx.fillStyle = '#1a1423'; ctx.fillRect(wx - 3, 0, 4, VH);
  ctx.fillStyle = glow;
  for (let y = -12; y < VH + 12; y += 12) { const yy = Math.round(y - (cy % 12)); for (let j = 0; j < 5; j++) ctx.fillRect(wx + j, yy + j, 1, 11 - j * 2); }
  ctx.globalAlpha = .5 + .3 * Math.sin(tFloor * 8); ctx.fillRect(wx - 2, 0, 2, VH); ctx.globalAlpha = 1;
  // eyes
  ctx.fillStyle = glow; const ey = Math.round(P.y - cy - 4); ctx.fillRect(wx - 14, ey, 4, 3); ctx.fillRect(wx - 14, ey + 10, 4, 3);
}

// ------------------------------------------------------------------ floor flow
function fade(cb) { if (fadeCb) return; fadeCb = cb; fadeDir = 1; fadeT = 0; }
function stepFade(dt) {
  if (!fadeDir) return;
  fadeT += dt * fadeDir * 3.2;
  if (fadeDir > 0 && fadeT >= 1) { fadeT = 1; const cb = fadeCb; fadeCb = null; cb && cb(); fadeDir = -1; }
  if (fadeDir < 0 && fadeT <= 0) { fadeT = 0; fadeDir = 0; }
}
function drawFade() { if (fadeT <= 0) return; const r = (1 - fadeT) * 300; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.rect(0, 0, VW, VH); ctx.arc(VW / 2, VH / 2, Math.max(0, r), 0, Math.PI * 2, true); ctx.fill(); }
function floorClear() {
  const f = L.f;
  S.floor = f + 1; S.best = Math.max(S.best, Math.min(99, f + 1)); S.started = true; save();
  if (f >= 99) { S.cleared = true; if (!S.own.av.includes('dragon')) S.own.av.push('dragon'); S.floor = 99; save(); showWin(); return; }
  if (f % 10 === 9 || f === 98) { openRest(); startFloor(f + 1); return; }
  startFloor(f + 1);
}

// ------------------------------------------------------------------ HUD
let hudCache = '';
function updateHud(force) {
  if (!L) return;
  const key = [L.f, S.gems, S.stars, S.best, P && P.shield].join('|');
  if (key === hudCache && !force) return; hudCache = key;
  $('hFloor').textContent = L.f + 'F';
  $('hTower').style.width = (L.f / 99 * 100).toFixed(1) + '%';
  $('hBest').textContent = '최고 ' + S.best + 'F';
  $('hGem').textContent = S.gems; $('hStar').textContent = S.stars;
  document.querySelectorAll('.wGem').forEach(e => e.textContent = S.gems); document.querySelectorAll('.wStar').forEach(e => e.textContent = S.stars);
  const sh = $('shieldTag'); sh.style.display = P && P.shield > 0 ? 'block' : 'none'; if (P) sh.textContent = '방패 ×' + P.shield;
}
let toastT = 0;
function toast(t) { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 1400); }

// ------------------------------------------------------------------ screens
const layers = ['menu', 'pause', 'avatar', 'rest', 'how', 'modal'];
function show(name) {
  screen = name;
  layers.forEach(l => $(l).classList.toggle('on', l === name));
  $('hud').classList.toggle('on', name === 'play' || name === 'pause');
  $('touch').classList.toggle('on', name === 'play' && touchMode);
  if (name === 'menu') refreshMenu();
  if (name === 'play' && document.activeElement) document.activeElement.blur();
  const first = $(name) && $(name).querySelector('button'); if (first && name !== 'play') setTimeout(() => first.focus({ preventScroll: true }), 30);
}
function refreshMenu() {
  $('bCont').disabled = !S.started;
  $('bCont').textContent = S.started ? `이어하기 (${S.floor}F)` : '이어하기';
  $('bNew').classList.toggle('main', !S.started); $('bCont').classList.toggle('main', S.started);
  menuSprite = buildSprite(S.eq.av, S.eq);
}
let menuSprite = null;
function play(fromFloor) { audio(); startFloor(fromFloor); S.started = true; save(); show('play'); }
let modalCb = null;
function ask(text, cb) { $('mText').textContent = text; modalCb = cb; screenBeforeModal = screen; layers.forEach(l => $(l).classList.toggle('on', l === 'modal' || (l === screenBeforeModal))); $('modal').classList.add('on'); setTimeout(() => $('mYes').focus(), 30); }
let screenBeforeModal = 'menu';
$('mYes').onclick = () => { $('modal').classList.remove('on'); const cb = modalCb; modalCb = null; cb && cb(); };
$('mNo').onclick = () => { $('modal').classList.remove('on'); modalCb = null; };

$('bCont').onclick = () => play(S.floor);
$('bNew').onclick = () => {
  const go = () => { S.floor = 1; S.up = freshSave().up; S.started = true; save(); play(1); };
  if (S.started) ask('1층부터 새로 시작할까요? 강화는 초기화되고, 보석·별 조각·아바타·장신구는 남아요.', go); else go();
};
$('bAvatar').onclick = () => openAvatar();
$('bHow').onclick = () => show('how');
$('hBack').onclick = () => show('menu');
$('aBack').onclick = () => show(avatarReturn);
$('pauseBtn').onclick = () => pauseGame();
$('pResume').onclick = () => show('play');
$('pRetry').onclick = () => { startFloor(L.f); show('play'); };
$('pQuit').onclick = () => { save(); show('menu'); };
function pauseGame() { if (screen === 'play') show('pause'); }
$('jumpList').innerHTML = THEME_START.map((f, i) => `<button class="tab" data-f="${f}">${f}F · ${THEME_NAME[i]}</button>`).join('');
$('jumpList').onclick = e => { const b = e.target.closest('button'); if (!b) return; const f = +b.dataset.f; S.floor = f; S.best = Math.max(S.best, f); S.started = true; save(); play(f); };

// ------------------------------------------------------------------ avatar screen
let avatarReturn = 'menu', aTab = 'av';
const TABS = [['av', '아바타'], ['head', '머리'], ['face', '얼굴'], ['neck', '목'], ['back', '등'], ['tail', '꼬리'], ['trail', '이동 효과']];
function openAvatar(from = 'menu') { avatarReturn = from; renderAvatar(); show('avatar'); }
function priceText(u) { if (u === 'free') return '기본'; if (u === 'clear') return '99층 클리어'; const [k, n] = u.split(':'); return (k === 'gem' ? '보석 ' : '별 조각 ') + n; }
function smallCanvas(drawFn, w = 44, h = 40) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; drawFn(g); return c; }
function renderAvatar() {
  $('aTabs').innerHTML = TABS.map(([k, n]) => `<button class="tab${k === aTab ? ' on' : ''}" data-t="${k}">${n}</button>`).join('');
  const grid = $('aGrid'); grid.innerHTML = '';
  const eq = S.eq;
  const items = aTab === 'av' ? DATA.avatars.map(a => ({ key: a.key, name: a.name, owned: S.own.av.includes(a.key), sel: eq.av === a.key, price: priceText(a.unlock), sprite: buildSprite(a.key, { ...eq, av: a.key }) }))
    : aTab === 'trail' ? [{ key: null, name: '없음', owned: true, sel: !eq.trail }].concat(DATA.trails.map(t => ({ key: t.key, name: t.name, owned: S.own.trail.includes(t.key), sel: eq.trail === t.key, trail: t })))
    : [{ key: null, name: '없음', owned: true, sel: !eq[aTab] }].concat(DATA.accs.filter(a => a.slot === aTab).map(a => ({ key: a.key, name: a.name, owned: S.own.acc.includes(a.key), sel: eq[aTab] === a.key, sprite: buildSprite(eq.av, { ...eq, [aTab]: a.key }) })));
  for (const it of items) {
    const b = document.createElement('button'); b.className = 'card' + (it.sel ? ' sel' : '') + (it.owned ? '' : ' locked');
    const cvs = smallCanvas(g => {
      const sp = it.sprite || buildSprite(eq.av, aTab === 'trail' ? eq : { ...eq, [aTab]: null });
      g.drawImage(sp, -2, -4);
      if (it.trail) drawTrailSample(g, it.trail);
    });
    b.appendChild(cvs);
    const nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = it.name; b.appendChild(nm);
    if (!it.owned) { const pr = document.createElement('span'); pr.className = 'pr'; pr.textContent = aTab === 'av' ? it.price : '휴게실 상점'; b.appendChild(pr); }
    b.onclick = () => pickItem(it);
    grid.appendChild(b);
  }
  // preview
  const pv = $('aPrev'); const g = pv.getContext('2d'); g.imageSmoothingEnabled = false; g.clearRect(0, 0, pv.width, pv.height);
  g.drawImage(buildSprite(eq.av, eq), -6, -2); if (eq.trail) drawTrailSample(g, trailByKey[eq.trail]);
  const av = avByKey[eq.av]; $('aName').textContent = av.name; $('aTrait').textContent = av.trait;
  pv.style.background = av.bg + '33';
  updateHud(true); document.querySelectorAll('.wGem').forEach(e => e.textContent = S.gems); document.querySelectorAll('.wStar').forEach(e => e.textContent = S.stars);
}
function drawTrailSample(g, t) {
  if (t.key === 'rainbow') { t.cols.forEach((c, i) => { g.fillStyle = c; g.fillRect(0, 24 + i, 16, 1); }); return; }
  [[2, 22], [9, 27], [4, 32], [12, 20]].forEach(([x, y], i) => { const sh = t.shapes[i % t.shapes.length]; g.fillStyle = t.cols[i % t.cols.length]; sh.forEach((r, j) => { for (let k = 0; k < r.length; k++) if (r[k] === 'X') g.fillRect(x + k, y + j, 1, 1); }); });
}
$('aTabs').onclick = e => { const b = e.target.closest('button'); if (!b) return; aTab = b.dataset.t; renderAvatar(); };
function pickItem(it) {
  if (aTab === 'av') {
    if (!it.owned) {
      const a = avByKey[it.key];
      if (a.unlock === 'clear') return toast('99층을 클리어하면 열려요');
      const [k, n] = a.unlock.split(':'); const cost = +n; const have = k === 'gem' ? S.gems : S.stars;
      if (have < cost) return toast((k === 'gem' ? '보석' : '별 조각') + '이 부족해요');
      return ask(`${a.name}을(를) ${priceText(a.unlock)}로 열까요?`, () => { if (k === 'gem') S.gems -= cost; else S.stars -= cost; S.own.av.push(a.key); S.eq.av = a.key; SFX.buy(); save(); renderAvatar(); });
    }
    S.eq.av = it.key;
  } else {
    if (!it.owned) return toast('휴게실 상점에서 살 수 있어요');
    S.eq[aTab] = it.key;
  }
  save(); renderAvatar();
}

// ------------------------------------------------------------------ rest room
let rTab = 'up';
const UPS = [
  { k: 'speed', n: '스피드', d: '달리기 속도 +7%', max: 5, cost: lv => ({ gem: 40 * (lv + 1) }) },
  { k: 'jump', n: '점프력', d: '점프 높이 +5%', max: 3, cost: lv => ({ gem: 50 * (lv + 1) }) },
  { k: 'dbl', n: '이단 점프', d: '공중에서 한 번 더 점프', max: 1, cost: () => ({ star: 3 }) },
  { k: 'shield', n: '방패', d: '층마다 가시·충돌 1번 막기', max: 3, cost: lv => ({ gem: 60 * (lv + 1) }) },
  { k: 'magnet', n: '자석', d: '근처 보석을 끌어당겨요', max: 3, cost: lv => ({ gem: 40 * (lv + 1) }) },
  { k: 'slow', n: '슬로우', d: '벽과 용암이 8% 느려져요', max: 3, cost: lv => ({ star: 2 * (lv + 1) }) },
];
function openRest() { $('rTitle').textContent = `휴게실 · 다음은 ${S.floor}F`; rTab = 'up'; renderRest(); show('rest'); }
function costText(c) { return c.gem ? `보석 ${c.gem}` : `별 조각 ${c.star}`; }
function canPay(c) { return c.gem ? S.gems >= c.gem : S.stars >= c.star; }
function pay(c) { if (c.gem) S.gems -= c.gem; else S.stars -= c.star; }
function renderRest() {
  $('rtUp').classList.toggle('on', rTab === 'up'); $('rtShop').classList.toggle('on', rTab === 'shop');
  const body = $('rBody'); body.innerHTML = '';
  if (rTab === 'up') {
    const wrap = document.createElement('div'); wrap.className = 'ups';
    for (const u of UPS) {
      const lv = S.up[u.k]; const full = lv >= u.max; const c = u.cost(lv);
      const el = document.createElement('div'); el.className = 'up';
      el.innerHTML = `<h3></h3><p></p><div class="lv">${Array.from({ length: u.max }, (_, i) => `<i class="${i < lv ? 'f' : ''}"></i>`).join('')}</div>`;
      el.querySelector('h3').textContent = u.n; el.querySelector('p').textContent = u.d;
      const b = document.createElement('button'); b.className = 'btn' + (full ? '' : ' main'); b.textContent = full ? '최대' : costText(c); b.disabled = full;
      b.onclick = () => { if (!canPay(c)) return toast('재료가 부족해요'); pay(c); S.up[u.k]++; SFX.buy(); save(); renderRest(); updateHud(true); };
      el.appendChild(b); wrap.appendChild(el);
    }
    body.appendChild(wrap);
  } else {
    const grid = document.createElement('div'); grid.className = 'grid';
    const list = DATA.accs.map(a => ({ ...a, type: 'acc' })).concat(DATA.trails.map(t => ({ ...t, type: 'trail' })));
    for (const it of list) {
      const owned = it.type === 'acc' ? S.own.acc.includes(it.key) : S.own.trail.includes(it.key);
      const c = it.stars ? { star: it.stars } : { gem: it.price };
      const b = document.createElement('button'); b.className = 'card' + (owned ? ' sel' : '');
      b.appendChild(smallCanvas(g => { if (it.type === 'acc') g.drawImage(buildSprite(S.eq.av, { ...S.eq, [it.slot]: it.key }), -2, -4); else { g.drawImage(buildSprite(S.eq.av, S.eq), -2, -4); drawTrailSample(g, it); } }));
      const nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = it.name; b.appendChild(nm);
      const pr = document.createElement('span'); pr.className = 'pr'; pr.textContent = owned ? '가지고 있어요' : costText(c); b.appendChild(pr);
      b.onclick = () => {
        if (owned) return toast('아바타 메뉴에서 입을 수 있어요');
        if (!canPay(c)) return toast('재료가 부족해요');
        pay(c); (it.type === 'acc' ? S.own.acc : S.own.trail).push(it.key);
        if (it.type === 'acc') S.eq[it.slot] = it.key; else S.eq.trail = it.key;
        SFX.buy(); save(); sprite = buildSprite(S.eq.av, S.eq); toast(it.name + ' 장착!'); renderRest();
      };
      grid.appendChild(b);
    }
    body.appendChild(grid);
  }
  document.querySelectorAll('.wGem').forEach(e => e.textContent = S.gems); document.querySelectorAll('.wStar').forEach(e => e.textContent = S.stars);
}
$('rtUp').onclick = () => { rTab = 'up'; renderRest(); };
$('rtShop').onclick = () => { rTab = 'shop'; renderRest(); };
$('rGo').onclick = () => { sprite = buildSprite(S.eq.av, S.eq); show('play'); };
function showWin() { show('menu'); ask('99층 꼭대기에 도착했어요! 별빛 용 아바타가 열렸어요. 메뉴로 돌아갈까요?', () => show('menu')); }

// ------------------------------------------------------------------ input
let touchMode = false;
const KEYS = { KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', Space: 'j', KeyW: 'j', ArrowUp: 'j', KeyS: 'd', ArrowDown: 'd' };
addEventListener('keydown', e => {
  if (e.code === 'Escape' || e.code === 'KeyP') { if (screen === 'play') { pauseGame(); e.preventDefault(); } else if (screen === 'pause') show('play'); return; }
  const k = KEYS[e.code]; if (!k || screen !== 'play') return;
  e.preventDefault(); audio();
  if (k === 'j' && !input.j) input.jp = true;
  input[k] = true;
});
addEventListener('keyup', e => { const k = KEYS[e.code]; if (k) input[k] = false; });
addEventListener('blur', () => { input = { l: false, r: false, j: false, d: false, jp: false }; pauseGame(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); pauseGame(); } });
addEventListener('pagehide', save);
function bindTouch(id, k) {
  const el = $(id);
  const on = e => { e.preventDefault(); audio(); if (k === 'j' && !input.j) input.jp = true; input[k] = true; el.classList.add('down'); };
  const off = e => { e.preventDefault(); input[k] = false; el.classList.remove('down'); };
  el.addEventListener('pointerdown', on); el.addEventListener('pointerup', off); el.addEventListener('pointercancel', off); el.addEventListener('pointerleave', off);
}
bindTouch('tL', 'l'); bindTouch('tR', 'r'); bindTouch('tJ', 'j');
addEventListener('touchstart', () => { if (!touchMode) { touchMode = true; $('touch').classList.toggle('on', screen === 'play'); $('menuHint').textContent = '화면 아래 버튼으로 이동하고 점프해요'; } }, { passive: true });

// ------------------------------------------------------------------ loop
let last = performance.now();
let menuL = null;
const MENU_P = { x: 0, y: 0, w: 12, h: 20, g: 1, face: 1, vx: 0, mode: 'menu', t: 0, sq: 0, shield: 0, hidden: true };
function frame(now) {
  let dt = Math.min(1 / 30, (now - last) / 1000); last = now;
  if (screen === 'play' && L) {
    let left = dt; while (left > 0) { const s = Math.min(1 / 120, left); update(s); input.jp = false; left -= s; }
    stepFade(dt);
    draw(); drawFade();
  } else if (L && (screen === 'pause' || screen === 'rest' || screen === 'modal')) {
    draw(); ctx.fillStyle = 'rgba(10,5,20,.35)'; ctx.fillRect(0, 0, VW, VH);
  } else {
    // menu backdrop: a slow scroll through the saved floor
    if (!menuL || menuL.f !== S.floor) menuL = genFloor(S.floor);
    L = menuL; P = MENU_P; tFloor += dt; wallX = -9999;
    cam.x = (now / 1000 * 30) % Math.max(1, (L.cols - 40) * T); cam.y = R * T - VH - 20; liquidY = R * T - 34;
    draw();
    ctx.fillStyle = 'rgba(10,5,20,.25)'; ctx.fillRect(0, 0, VW, VH);
    if (menuSprite) { const g = $('menuHero').getContext('2d'); g.imageSmoothingEnabled = false; g.clearRect(0, 0, 40, 40); g.drawImage(menuSprite, -OX + 6, -OY + 8 - (Math.floor(now / 300) % 2)); }
  }
  requestAnimationFrame(frame);
}
refreshMenu(); show('menu');
if (location.hash === '#debug') window.__g = { get L() { return L; }, get P() { return P; }, startFloor, genFloor, show, play, get wallX() { return wallX; }, set wallX(v) { wallX = v; }, get liquidY() { return liquidY; }, set liquidY(v) { liquidY = v; }, S };
requestAnimationFrame(frame);
}
