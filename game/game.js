// Escape99 — pixel platform runner (demo)
{
'use strict';
const DATA = window.GAME_DATA;
const cv = document.getElementById('cv');
const ctx = cv.getContext('2d');
ctx.imageSmoothingEnabled = false;
const VW = 640, VH = 360, T = 16, R = 24;
const $ = id => document.getElementById(id);

// ------------------------------------------------------------------ save
const SKEY = 'fil_save_v2';
try { localStorage.removeItem('fil_save_v1'); } catch (e) {}
const FREE_AV = DATA.avatars.filter(a => a.unlock === 'free').map(a => a.key);
function freshSave() {
  return { floor: 1, best: 1, gems: 0, stars: 0, score: 0, scoreAt: 0, bestScore: 0, started: false, cleared: false, deaths: 0,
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
const THEME_X = {
  lava: { brick: false, glow: '#ff6a1a', sun: ['#ff3d00', 38, .78], deco: 'lava' },
  ocean: { glow: '#47b4ff', rays: true, deco: 'ocean' },
  poison: { glow: '#a6ff3d', sun: ['#d4ff8a', 16, .3], deco: 'poison' },
  snow: { glow: '#ffffff', sun: ['#fffbe6', 22, .22], deco: 'snow' },
  desert: { glow: '#ffb347', sun: ['#fff1b0', 34, .3], deco: 'desert' },
  candy: { brick: 'stripe', glow: '#ff8fc7', sun: ['#ffffff', 26, .25], deco: 'candy' },
  factory: { brick: true, glow: '#ffcc33', deco: 'factory' },
  space: { glow: '#c77dff', sun: ['#ff9e6b', 30, .25], ring: true, deco: 'space' },
  shadow: { glow: '#8f6bd6', sun: ['#d9c8ff', 18, .18], deco: 'shadow' },
  rainbow: { glow: '#ffffff', arc: true, deco: 'rainbow' },
  final: { brick: true, glow: '#ffd23f', wish: true, deco: 'final' },
};
THEMES.forEach(t => Object.assign(t, THEME_X[t.key]));
const DECO = {
  lava: [[['.o.', 'oyo'], { o: '#ff6a1a', y: '#ffd23f' }], [['k.k', 'kkk'], { k: '#24100c' }]],
  ocean: [[['.g', 'g.', '.g', 'g.', '.g'], { g: '#3fbf7f' }], [['.p.', 'ppp'], { p: '#ff9ec7' }]],
  poison: [[['ppp', 'pwp', '.w.'], { p: '#a259ff', w: '#f1e3c8' }], [['g.g', '.g.'], { g: '#9be07a' }]],
  snow: [[['.w.', 'www'], { w: '#ffffff' }], [['g.g', 'ggg', '.g.'], { g: '#5a9b6a' }]],
  desert: [[['.g.', 'ggg', '.g.', '.g.'], { g: '#5a9b45' }], [['.r', 'rr'], { r: '#b07040' }]],
  candy: [[['.r.', 'rwr', '.r.', '.k.', '.k.'], { r: '#ff5d8f', w: '#ffffff', k: '#ffe9f2' }], [['y.b', '.g.'], { y: '#ffd23f', b: '#4cc9f0', g: '#8ac926' }]],
  factory: [[['y.y.', '.y.y'], { y: '#ffcc33' }], [['ss', 'ss'], { s: '#9aa5b1' }]],
  space: [[['.c.', 'ccc', 'cwc'], { c: '#b48cff', w: '#ffffff' }], [['.c', 'cc'], { c: '#7cf5ff' }]],
  shadow: [[['.v.', 'vvv'], { v: '#8f6bd6' }], [['v'], { v: '#c8b8ff' }]],
  rainbow: [[['r.y', '.g.', '.g.'], { r: '#ff595e', y: '#ffca3a', g: '#8ac926' }], [['b.p', '.g.'], { b: '#1982c4', p: '#ff8fc7', g: '#8ac926' }]],
  final: [[['.y.', 'yyy'], { y: '#ffd23f' }], [['y'], { y: '#fff3b0' }]],
};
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
function avRows(a, frame) { if (!frame) return a.rows; const d = a.frames[frame - 1]; return a.rows.map((r, y) => d[y] !== undefined ? d[y] : r); }
function buildSprite(avKey, eq, frame = 0) {
  const id = avKey + '|' + frame + '|' + ['head', 'face', 'neck', 'back', 'tail'].map(s => eq[s] || '').join(',');
  if (spriteCache.has(id)) return spriteCache.get(id);
  const c = document.createElement('canvas'); c.width = SW; c.height = SH;
  const g = c.getContext('2d');
  const a = avByKey[avKey];
  avRows(a, frame).forEach((r, y) => { for (let x = 0; x < r.length; x++) { const ch = r[x]; if (ch !== '.') { g.fillStyle = a.pal[CH.indexOf(ch)]; g.fillRect(x + OX, y + OY, 1, 1); } } });
  for (const slot of ['back', 'tail', 'neck', 'face', 'head']) {
    const k = eq[slot]; if (!k || !accByKey[k]) continue;
    const ac = accByKey[k]; const [ax, ay] = a.an[slot];
    for (const [x, y, col] of ac.px) { g.fillStyle = col; g.fillRect(OX + ax + ac.ox + x, OY + ay + ac.oy + y, 1, 1); }
  }
  spriteCache.set(id, c); return c;
}
const spriteSet = () => [0, 1, 2, 3].map(f => buildSprite(S.eq.av, S.eq, f));
const hx = c => { c = c.replace('#', ''); return [0, 2, 4].map(i => parseInt(c.slice(i, i + 2), 16)); };
const mixc = (a, b, t) => { const A = hx(a), B = hx(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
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
const padRows = rows => { const w = Math.max(...rows.map(r => r.length)); return rows.map(r => r.padEnd(w, '.')); };
const WALK = [padRows([
  '...k......k...',
  '..khk....khk..',
  '..kbbkkkkbbk..',
  '.kbhhbbbbbbbk.',
  'kbhhbbbbbbbbbk',
  'kbbwwkbbbwwkbk',
  'kbbwkkbbbwkkbk',
  'kbbbbbbbbbbbdk',
  'kbbbbmmmmbbbdk',
  '.kbbbbbbbbbdk.',
  '..kkdkkkkdkk..',
  '..kk......kk..']), padRows([
  '..............',
  '...k......k...',
  '..khk....khk..',
  '.kbbbkkkkbbbk.',
  'kbhhbbbbbbbbbk',
  'kbhwwkbbbwwkbk',
  'kbbwkkbbbwkkbk',
  'kbbbbbbbbbbbdk',
  'kbbbbmmmmbbbdk',
  '.kbbbbbbbbbdk.',
  '..kkdkkkkdkk..',
  '...kk....kk...'])];
const FLY = [padRows([
  'kk............kk',
  'khk..........khk',
  'khhk..kkkk..khhk',
  '.khhkkbbbbkkhhk.',
  '..kkbhbbbbbbkk..',
  '...kbwwkbwwkbk..',
  '...kbwkkbwkkbk..',
  '...kbbbmmbbbdk..',
  '....kbbbbbbdk...',
  '.....kkddkkk....']), padRows([
  '................',
  '................',
  '......kkkk......',
  '....kkbbbbkk....',
  '..kkbhbbbbbbkk..',
  '.khkbwwkbwwkbkhk',
  'khhkbwkkbwkkbkhhk',
  'khhkbbbmmbbbdkhhk',
  '.kk.kbbbbbbdk.kk',
  '.....kkddkkk....'])];
const FOE_COL = { lava: ['#ff6a1a', '#ffd23f'], ocean: ['#ff7aa8', '#ffd0e0'], poison: ['#a259ff', '#e0b8ff'], snow: ['#4d8dff', '#cfe6ff'], desert: ['#6f9a2a', '#c8e06a'], candy: ['#2fb5e0', '#c8f4ff'], factory: ['#ff4d4d', '#ffb0a0'], space: ['#3fe0d0', '#e0ffff'], shadow: ['#ff4d8f', '#ffb0d0'], rainbow: ['#ff8a00', '#ffe066'], final: ['#ffb000', '#fff3b0'] };
const foeCol = th => FOE_COL[th.key];
const foePal = {};
function getFoePal(th) { if (!foePal[th.key]) { const [b, h] = foeCol(th); foePal[th.key] = { k: '#1a1423', b, h, d: mixc(b, '#000000', .35), w: '#ffffff', m: '#1a1423' }; } return foePal[th.key]; }
function drawFoe(e, cx, cy, th) {
  const pal = getFoePal(th); const x = Math.round(e.x - cx), y = Math.round(e.y - cy);
  if (x < -20 || x > VW + 20) return;
  if (e.dead) { if (e.dt > 1) return; ctx.save(); ctx.globalAlpha = Math.max(0, 1 - e.dt); ctx.translate(x + 7, y + 6); ctx.scale(1.2, -.6); drawMap(e.type === 'walk' ? WALK[0] : FLY[0], pal, -7, -6, false); ctx.restore(); return; }
  if (e.type === 'walk') { ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(x + 2, y + 12, 10, 2); drawMap(WALK[Math.floor(e.t * 6) % 2], pal, x, y, e.vx > 0); }
  else if (e.type === 'chase') { const [c0, c1] = SKIN[th.key]; const cp = { k: '#1a1423', b: c0, h: c1, d: mixc(c0, '#000000', .35), w: '#ffffff', m: '#1a1423' }; ctx.globalAlpha = th.key === 'shadow' ? .75 + .25 * Math.sin(e.t * 5) : 1; drawMap(FLY[Math.floor(e.t * 10) % 2], cp, x, y, e.face > 0); ctx.globalAlpha = 1; if (e.awake) { ctx.fillStyle = '#ff4d4d'; ctx.fillRect(x + 6, y - 5, 2, 3); } }
  else { ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(x + 4, y + 26, 8, 2); drawMap(FLY[Math.floor(e.t * 8) % 2], pal, x, y, false); }
}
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
// tiny chiptune: bass + arpeggio + drums, one mood per theme
const SONGS = [
  { bpm: 150, root: 45, prog: [0, 0, -4, -2], minor: true },   // lava
  { bpm: 120, root: 50, prog: [0, 5, 3, -2], minor: true },    // ocean
  { bpm: 132, root: 47, prog: [0, 1, 0, -1], minor: true },    // poison
  { bpm: 126, root: 52, prog: [0, 5, -3, 7], minor: false },   // snow
  { bpm: 138, root: 49, prog: [0, 1, 0, -2], minor: true },    // desert
  { bpm: 144, root: 53, prog: [0, 5, 9, 7], minor: false },    // candy
  { bpm: 140, root: 43, prog: [0, 0, 3, 5], minor: true },     // factory
  { bpm: 112, root: 48, prog: [0, 8, 5, 7], minor: true },     // space
  { bpm: 104, root: 44, prog: [0, 1, -1, 0], minor: true },    // shadow
  { bpm: 156, root: 55, prog: [0, 7, 9, 5], minor: false },    // rainbow
  { bpm: 160, root: 45, prog: [0, -4, -2, 3], minor: true },   // final
];
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
const music = { on: true, next: 0, step: 0, song: -1, gain: null };
try { music.on = localStorage.getItem('fil_music') !== 'off'; } catch (e) {}
function tone(t, f, d, type, vol) { const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(music.gain); o.start(t); o.stop(t + d + .02); }
let noiseBuf = null;
function noise(t, d, vol, hp) { if (!noiseBuf) { noiseBuf = AC.createBuffer(1, AC.sampleRate * .2, AC.sampleRate); const ch = noiseBuf.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1; } const s = AC.createBufferSource(); s.buffer = noiseBuf; const f = AC.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp; const g = AC.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(f).connect(g).connect(music.gain); s.start(t); s.stop(t + d); }
function musicTick(songIdx) {
  if (!AC || !music.on) return;
  if (!music.gain) { music.gain = AC.createGain(); music.gain.gain.value = .55; music.gain.connect(AC.destination); }
  if (songIdx !== music.song) { music.song = songIdx; music.step = 0; music.next = AC.currentTime + .05; }
  const sg = SONGS[songIdx]; const st = 60 / sg.bpm / 4;
  const scale = sg.minor ? [0, 3, 7, 10, 12, 15] : [0, 4, 7, 11, 12, 16];
  while (music.next < AC.currentTime + .15) {
    const t = music.next, s = music.step % 64, bar = Math.floor(s / 16), b = s % 16;
    const ch = sg.root + sg.prog[bar];
    if (b % 2 === 0) tone(t, mtof(ch - 12 + ([0, 0, 12, 0, 7, 0, 12, 10][b / 2])), st * 1.6, 'triangle', .14);
    tone(t, mtof(ch + 12 + scale[[0, 2, 1, 3, 2, 4, 1, 5, 0, 2, 1, 3, 4, 2, 1, 3][b]]), st * .9, 'square', .022);
    if (b % 4 === 0) { const o = AC.createOscillator(), g = AC.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(40, t + .12); g.gain.setValueAtTime(.22, t); g.gain.exponentialRampToValueAtTime(.0001, t + .14); o.connect(g).connect(music.gain); o.start(t); o.stop(t + .16); }
    if (b % 4 === 2) noise(t, .04, .05, 7000);
    if (b === 4 || b === 12) noise(t, .1, .07, 1800);
    music.step++; music.next += st;
  }
}
function setMusic(on) { music.on = on; try { localStorage.setItem('fil_music', on ? 'on' : 'off'); } catch (e) {} if (music.gain && AC) music.gain.gain.setTargetAtTime(on ? .55 : 0, AC.currentTime, .05); if (on) music.song = -1; document.querySelectorAll('.mute').forEach(b => { b.setAttribute('aria-pressed', String(!on)); b.querySelector('.off').style.display = on ? 'none' : 'block'; }); }
const SFX = {
  jump: () => beep(520, .09, 'square', .035, 260), gem: () => { beep(988, .06, 'square', .03); setTimeout(() => beep(1318, .08, 'square', .03), 50); },
  star: () => [784, 988, 1318, 1568].forEach((f, i) => setTimeout(() => beep(f, .09, 'triangle', .05), i * 60)),
  spring: () => beep(300, .2, 'triangle', .06, 600), boost: () => beep(220, .25, 'sawtooth', .03, 500),
  die: () => beep(400, .45, 'sawtooth', .05, -340), cannon: () => { beep(90, .35, 'sawtooth', .08, -40); beep(160, .15, 'square', .05, -100); },
  door: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, .1, 'triangle', .05), i * 70)),
  stomp: () => { beep(260, .08, 'square', .06, -160); setTimeout(() => beep(620, .09, 'square', .04, 400), 40); },
  geyser: () => { beep(90, .4, 'sawtooth', .05, 200); }, bubble: () => beep(500, .15, 'sine', .05, 300), pop: () => beep(900, .06, 'square', .04, -500),
  grab: () => beep(330, .08, 'square', .05, 120), portal: () => { beep(300, .25, 'sine', .05, 900); }, grind: () => beep(1400, .12, 'triangle', .03, -300), jelly: () => beep(200, .18, 'sine', .07, 500),
  thud: () => { beep(70, .3, 'square', .09, -30); beep(140, .12, 'sawtooth', .05, -100); }, stab: () => beep(1800, .06, 'square', .05, -1200), whoosh: () => beep(900, .2, 'sawtooth', .03, -700),
  flip: () => beep(700, .18, 'sine', .06, -400), crumble: () => beep(120, .12, 'square', .03, -40), shield: () => beep(1200, .2, 'sine', .05, -600), buy: () => beep(880, .12, 'triangle', .05, 300), clang: () => { beep(1480, .22, 'square', .03, -120); beep(2220, .3, 'triangle', .035, -200); setTimeout(() => beep(1760, .18, 'triangle', .025, -100), 90); },
};

// ------------------------------------------------------------------ level generation
// tiles: 0 empty, 1 solid, 2 spike up, 3 spike down, 4 spring, 5 speed, 6 sticky, 7 ice, 8 crumble
const SOLID = [0, 1, 0, 0, 1, 1, 1, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0];
function floorHazard(L) {
  const E = L.E; let sc = 0, cols = 0;
  for (let c = 0; c < L.cols - 40; c++) {
    const zc = E.zones.some(z => c >= z[0] && c <= z[1]); if (!zc) cols++; let any = zc;
    for (let y = 0; y < R; y++) { const v = L.get(c, y); if (v === 2 || v === 3 || v === 17) sc++; else if (v === 18 || v === 19) sc += .4; if (v) any = true; }
    if (!any) sc += .5;
  }
  sc += E.traps.length * 3 + E.foes.length * 2 + E.shooters.length * 3 + E.bars.length * 3 + E.droppers.length * 2 + E.leapers.length * 3 + E.winds.length * 2 + E.vents.length * 1.5 + E.cannons.length;
  sc += E.movers.filter(m => m.kind === 'sink' || m.kind === 'fall').length * 1.5 + E.uniq.length * 3 + E.mimics.length * 3;
  return sc / Math.max(8, cols) * 100;
}
// several candidate layouts per floor; keep the one closest to a steadily rising difficulty curve
const floorCache = new Map();
function genFloor(f) {
  if (floorCache.has(f)) return regen(f, floorCache.get(f));
  const D = Math.min(1, (f - 1) / 98), want = f === 99 ? 72 : 18 + 44 * D ** .8 + 14 * Math.max(0, (D - .5) / .5) ** 1.3;
  let best = 0, bd = 1e9;
  for (let v = 0; v < 14; v++) { const d = Math.abs(floorHazard(genFloorSeed(f, v)) - want); if (d < bd) { bd = d; best = v; } }
  floorCache.set(f, best);
  return regen(f, best);
}
function regen(f, v) { return genFloorSeed(f, v); }
function genFloorSeed(f, variant) {
  const rnd = mulberry(f * 7919 + 13 + variant * 104729);
  const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const th = THEMES[themeIdx(f)];
  const final = f === 99;
  const D = Math.min(1, (f - 1) / 98);
  const late = f >= 90, jj = f - 90;
  const mustN = final ? 46 : late ? (4 + Math.floor(jj / 2)) + (2 + Math.floor(jj / 3)) + 2 + 3 : 0;
  const len = (final ? 210 : Math.min(175, 72 + f * 1.05 + ri(0, 12)) * (f >= 90 ? 1.45 : f >= 50 ? 1.35 + (f - 50) / 40 * .65 : 1)) + mustN * 9; // from 50F floors grow up to about twice as long
  const cols = Math.ceil(len) + 240 + mustN * 8 + (final ? 80 : 0);
  const map = new Uint8Array(cols * R);
  const E = { gems: [], stars: [], cannons: [], planes: [], orbs: [], movers: [], foes: [], traps: [], geysers: [], bubbles: [], vines: [], sleds: [], tornados: [], jets: [], portals: [], levers: [], cranes: [], rails: [], zones: [], shooters: [], bars: [], droppers: [], leapers: [], winds: [], vents: [], bumpers: [], uniq: [], mimics: [], toggles: false };
  const set = (x, y, v) => { if (x >= 0 && x < cols && y >= 0 && y < R) map[y * cols + x] = v; };
  const get = (x, y) => (x >= 0 && x < cols && y >= 0 && y < R) ? map[y * cols + x] : 0;
  let x = 0, h = 17;
  const surf = () => th.ice && rnd() < .35 ? 7 : th.sticky && rnd() < .12 ? 6 : 1;
  const col = (cx, ch, top) => { for (let y = ch; y < R; y++) set(cx, y, 1); if (top) set(cx, ch, top); };
  const gem = (gx, gy) => E.gems.push({ x: gx * T + 4, y: gy * T + 4 });
  const flat = (n, opt = {}) => { const s = opt.surf || 1; for (let i = 0; i < n; i++) { col(x, h, s === 'mix' ? surf() : s); if (opt.gems && i % 2 === 0) gem(x, h - 2); x++; } };
  const gapMax = Math.min(5, 2 + Math.floor(f / 22));
  const SEG = {
    flat() { flat(ri(3, 7), { gems: rnd() < .6, surf: 'mix' }); },
    gap() { flat(2); const w = ri(2, gapMax); for (let i = 0; i < w; i++) { if (i === Math.floor(w / 2)) gem(x, h - 4); x++; } const dh = ri(-1, 1); h = Math.max(9, Math.min(20, h + dh)); flat(3, { surf: 'mix' }); },
    step() { flat(2); const dh = rnd() < .55 ? -ri(1, 3) : ri(1, 3); h = Math.max(9, Math.min(20, h + dh)); flat(ri(3, 5), { gems: true }); },
    spikes() { flat(3); const k = ri(1, Math.min(3, 1 + Math.floor(f / 12))); for (let i = 0; i < k; i++) { col(x, h); set(x, h - 1, 2); x++; } gem(x - Math.ceil(k / 2), h - 4); flat(3); if (rnd() < .8 * LD) { col(x, h); set(x, h - 1, 2); x++; flat(3); } },
    hop() { flat(2); const w = ri(8, 11); let px = x + 2, ph = h; const end = x + w; while (px < end - 1) { ph = Math.max(8, Math.min(20, ph + ri(-3, 1))); const pw = ri(2, 3); for (let i = 0; i < pw; i++) set(px + i, ph, th.ice && rnd() < .4 ? 7 : 1); gem(px + 1, ph - 2); px += pw + ri(2, 3); } x = end; h = Math.max(9, Math.min(20, ph + ri(0, 2))); flat(3); },
    mover() { flat(2); const w = ri(9, 12); const vert = false; E.movers.push({ x: (x + 1) * T, y: (h - (vert ? 4 : 1)) * T, w: 3 * T, ax: vert ? 0 : (w - 5) * T, ay: vert ? 3 * T : 0, spd: 0.9 + f * 0.006, ph: rnd() * 6, dx: 0, dy: 0, x0: (x + 1) * T, y0: (h - (vert ? 4 : 1)) * T }); for (let i = 2; i < w - 1; i += 3) gem(x + i, h - 4); x += w; flat(3); },
    spring() { flat(2); col(x, h, 4); x++; col(x, h, 4); x++; const nh = Math.max(7, h - 6); h = nh; flat(4, { gems: true }); if (rnd() < .35) E.stars.push({ x: (x - 2) * T + 4, y: (h - 4) * T }); },
    speed() { flat(2); col(x, h, 5); x++; col(x, h, 5); x++; const w = ri(7, 8); for (let i = 0; i < w; i++) { if (i % 2) gem(x, h - 3); x++; } flat(4); },
    walker() { flat(2); const x0 = x; const w = ri(8, 11); flat(w, { surf: th.ice ? 1 : 'mix' }); for (let i = 2; i < w - 1; i += 3) gem(x0 + i, h - 5); E.foes.push({ type: 'walk', x: (x0 + w - 3) * T, y: h * T - 12, min: (x0 + 1) * T, max: (x0 + w - 1) * T - 14, vx: -(20 + f * .25), dead: false, dt: 0, t: rnd() * 5 }); if (rnd() < LD) E.foes.push({ type: 'walk', x: (x0 + 2) * T, y: h * T - 12, min: (x0 + 1) * T, max: (x0 + w - 1) * T - 14, vx: 20 + f * .25, dead: false, dt: 0, t: rnd() * 5 }); flat(2); },
    flyer() { flat(2); const x0 = x; const w = ri(7, 9); flat(w); const fx = (x0 + Math.floor(w / 2)) * T; E.foes.push({ type: 'fly', x: fx, y: h * T - 30, x0: fx, y0: h * T - 30, ax: 10 + Math.min(18, f * .2), dead: false, dt: 0, t: rnd() * 6 }); if (rnd() < LD) { const fx2 = fx + 3 * T; E.foes.push({ type: 'fly', x: fx2, y: h * T - 56, x0: fx2, y0: h * T - 56, ax: 14, dead: false, dt: 0, t: rnd() * 6 }); } gem(x0 + Math.floor(w / 2), h - 6); flat(2); },
    geyser() { flat(3); const gx = x; flat(3); E.geysers.push({ x: (gx + 1) * T, y: h * T, w: 2 * T, st: 'idle', t: rnd() * 1.2, hgt: 0 }); for (let k = 0; k < 4; k++) gem(gx + 2, h - 4 - k * 2); E.zones.push([gx - 1, gx + 6]); h = Math.max(6, h - 6); flat(6, { gems: true }); },
    bubble() { flat(4); const bx = x, h0 = h; E.bubbles.push({ hx: (bx - 2) * T + 8, hy: h0 * T - 22, x: (bx - 2) * T + 8, y: h0 * T - 22, st: 'idle', t: 0 }); const w = ri(11, 14); for (let k = 2; k < w - 1; k += 3) gem(bx + k, h0 - 3 - (k % 2) * 2); x += w; h = Math.max(7, h - ri(1, 3)); E.zones.push([bx - 4, x + 1]); flat(5, { gems: true }); },
    vine() { flat(3); const vx0 = x; const w = ri(10, 13); const n = w >= 12 ? 2 : 1; const ay = Math.max(2, h - 8); for (let k = 0; k < n; k++) { const ac = vx0 + 2 + k * 6; set(ac, ay - 1, 1); E.vines.push({ ax: ac * T + 8, ay: ay * T, len: (h - 3 - ay) * T, cd: 0, th: 0, w: 0 }); gem(ac + 3, h - 6); } x += w; E.zones.push([vx0 - 2, x + 1]); flat(5, { gems: true }); },
    sled() {
      flat(4); const sx = x; const s = { x: (sx - 3) * T + 2, y: h * T, st: 'idle' }; E.sleds.push(s);
      const end = x + ri(44, 52) + Math.round(12 * D); let last = '';
      const spk = n => { for (let k = 0; k < n; k++) { col(x, h); set(x, h - 1, 2); x++; } };
      const fly = (cx, up) => E.foes.push({ type: 'fly', x: cx * T, y: h * T - up, x0: cx * T, y0: h * T - up, ax: 6, dead: false, dt: 0, t: rnd() * 6 });
      while (x < end) {
        const q = rnd(); let k = q < .2 ? 'gap' : q < .38 ? 'spikes' : q < .52 ? 'wall' : q < .68 ? 'lowfly' : q < .82 ? 'combo' : q < .92 ? 'rocks' : 'double'; if (D < .35 && (k === 'combo' || k === 'double')) k = 'spikes';
        if (k === last) k = 'spikes'; last = k;
        if (k === 'gap') { flat(ri(2, 3)); x += ri(3, 5); gem(x - 2, h - 4); }
        else if (k === 'spikes') { flat(ri(2, 3)); spk(D < .35 ? ri(1, 2) : ri(2, 3)); gem(x - 1, h - 4); }
        else if (k === 'wall') { flat(2); h = Math.max(8, h - 2); flat(ri(3, 4), { gems: true }); if (rnd() < .6) { x += 2; h = Math.min(20, h + 2); } }
        else if (k === 'lowfly') { flat(2); spk(1); flat(2); fly(x + 1, 60); flat(3); }
        else if (k === 'combo') { flat(2); spk(1); flat(3); x += ri(3, 4); flat(3); spk(2); }
        else if (k === 'rocks') { flat(2); h = Math.max(8, h - 1); flat(2); h = Math.max(8, h - 1); flat(2, { gems: true }); x += 3; h = Math.min(20, h + 2); }
        else { flat(2); spk(1); flat(5); spk(1); flat(5); spk(2); }
        flat(ri(6, 8) - Math.round(D * 2));
      }
      flat(2); s.end = x * T; E.zones.push([sx - 4, x + 1]); flat(5);
    },
    tornado() { flat(3); const tx0 = x; flat(4); E.tornados.push({ x: (tx0 + 2) * T, w: 2 * T, y0: Math.max(0, h - 11) * T, y1: h * T }); for (let k = 0; k < 4; k++) gem(tx0 + 3, h - 3 - k * 2); E.zones.push([tx0 - 1, tx0 + 6]); h = Math.max(5, h - 7); flat(6, { gems: true }); },
    jelly() { flat(3); const jx = x; x += 2; for (let k = 0; k < 3; k++) { col(x, Math.min(R - 2, h + 3), 10); x++; } x += 1; gem(jx + 4, h - 3); gem(jx + 5, h - 5); E.zones.push([jx - 1, x + 2]); h = Math.max(6, h - 4); flat(5, { gems: true }); },
    clouds() { flat(3); const c0 = x; const w = ri(11, 14); let cx2 = x + 1, ch = h - 1; while (cx2 < c0 + w - 2) { for (let k = 0; k < 2; k++) set(cx2 + k, ch, 11); gem(cx2, ch - 2); cx2 += 4; ch = Math.max(5, Math.min(h + 1, ch + ri(-2, 1))); } x += w; E.zones.push([c0 - 1, x + 1]); flat(4); },
    conveyor() { flat(1); const back = rnd() < .35; const w = back ? ri(4, 6) : ri(8, 12); for (let k = 0; k < w; k++) { col(x, h, back ? 13 : 12); if (k % 2) gem(x, h - 2); x++; } if (!back && rnd() < .6) x += ri(2, 3); flat(3); },
    crane() { flat(5); const c0 = x - 2; const h0 = h; const pit = ri(11, 14); const pf = Math.min(R - 2, h + 3); for (let k = 0; k < pit; k++) { col(x, pf); set(x, pf - 1, 2); x++; } h = h0; flat(7, { gems: true }); E.cranes.push({ x0: c0 * T + 8, x1: (x - 5) * T + 8, cx: c0 * T + 8, cy: h0 * T - 36, st: 'wait', t: 0 }); for (let k = 2; k < pit; k += 3) gem(c0 + 2 + k, h0 - 2); E.zones.push([c0 - 2, x + 1]); },
    jet() { flat(4); E.jets.push({ x: (x - 2) * T + 3, y: (h - 2) * T, taken: false }); const j0 = x; const w = ri(14, 18); for (let k = 2; k < w - 1; k += 2) gem(j0 + k, h - 4 - Math.round(3 * Math.sin(k / w * Math.PI))); x += w; h = Math.max(6, h - ri(1, 4)); E.zones.push([j0 - 4, x + 1]); flat(5, { gems: true }); },
    portal() { flat(5); const pA = x - 2; for (let k = 0; k < 2; k++) { for (let y = 0; y < R; y++) set(x, y, 1); x++; } flat(3); const pB = x - 2; flat(4, { gems: true }); E.portals.push({ ax: pA * T + 8, ay: h * T - 14, bx: pB * T + 8, by: h * T - 14 }); E.zones.push([pA - 3, x + 1]); },
    lever() { flat(4); E.levers.push({ x: (x - 2) * T + 8, y: h * T, on: false }); const l0 = x; const w = ri(11, 14); let gx = x + 1, gh = h - 1; while (gx < l0 + w - 2) { const pw = ri(2, 3); for (let k = 0; k < pw; k++) set(gx + k, gh, 14); gem(gx, gh - 2); gx += pw + 2; gh = Math.max(5, Math.min(h, gh + ri(-2, 1))); } x += w; E.zones.push([l0 - 4, x + 1]); flat(4); },
    rail() { flat(4); const r0 = x; const pts = [[r0 * T, h * T - 2], [(r0 + 7) * T, (h - 5) * T], [(r0 + 14) * T, (h - 5) * T], [(r0 + 19) * T, (h - 3) * T - 2]]; E.rails.push({ pts, s: 0 }); for (let k = 2; k < 19; k += 3) { const q = [r0 * T + k * T, 0]; const yy = k < 7 ? h * T - 2 - (k / 7) * 5 * T : k < 14 ? (h - 5) * T : (h - 5) * T + (k - 14) / 5 * 2 * T; E.gems.push({ x: q[0], y: yy - 26 }); } x += 19; h = Math.max(6, h - 3); E.zones.push([r0 - 1, x + 1]); flat(5); },
    shooter(intro) { flat(3); const a = x; flat(intro ? 6 : 8, { gems: true }); const sx = x; col(x, h - 2); x++; E.shooters.push({ x: sx * T, y: (h - 2) * T, my: h * T - 10, per: (intro ? 2.8 : 2.4) - .9 * D, spd: (intro ? 95 : 115) + 55 * D, t: rnd(), bul: [], flash: 0 }); E.zones.push([a, x + 1]); flat(4); },
    bar(intro) { flat(3); const a = x; flat(8); const n = intro || D < .45 ? 3 : 4; const pc = a + 4, pr = n === 3 ? h - 3 : h - 4; set(pc, pr, 1); E.bars.push({ px: pc * T + 8, py: pr * T + 8, n, w: (rnd() < .5 ? 1 : -1) * (1.3 + 1.1 * D) * (intro ? .85 : 1), a: rnd() * 6 }); E.zones.push([a, x]); flat(2); },
    dropper(intro) { flat(2); const a = x; flat(intro ? 8 : 11, { gems: true }); const cs = intro ? [a + 4] : D < .35 ? [a + 3, a + 8] : [a + 3, a + 6, a + 9]; cs.forEach((c, i) => E.droppers.push({ x: c * T + 2, gy: h * T, top: Math.max(0, h - 16) * T, per: (intro ? 1.7 : 1.5) - .35 * D, t: i * .45, rocks: [] })); E.zones.push([a, x]); flat(2); },
    leaper(intro) { flat(3); const a = x; const w = intro ? 3 : 4; x += w; E.leapers.push({ x: (a + w / 2) * T, apex: (h - 6) * T, per: (intro ? 2.3 : 2.0) - .6 * D, t: rnd(), y: null, vy: 0 }); gem(a + 1, h - 5); E.zones.push([a - 1, x + 1]); flat(3); },
    sinker(intro) { flat(3); const a = x; const n = intro ? 2 : 3; for (let k = 0; k < n; k++) { const px = (x + 1 + k * 5) * T; E.movers.push({ kind: 'sink', x: px, y: h * T, w: 3 * T, x0: px, y0: h * T, ax: 0, ay: 0, dx: 0, dy: 0 }); gem(x + 2 + k * 5, h - 3); } x += n * 5 + 1; E.zones.push([a - 1, x + 1]); flat(3); },
    fallplat(intro) { flat(3); const a = x; const n = intro ? 3 : 4; for (let k = 0; k < n; k++) { const px = (x + 1 + k * 4) * T; E.movers.push({ kind: 'fall', st: 'idle', t: 0, vy: 0, x: px, y: h * T, w: 2 * T, x0: px, y0: h * T, ax: 0, ay: 0, dx: 0, dy: 0 }); gem(x + 1 + k * 4, h - 3); } x += n * 4 + 1; E.zones.push([a - 1, x + 1]); flat(3); },
    vmover(intro) { flat(3); const a = x; const y0 = h * T; E.movers.push({ kind: 'lift', x: a * T, y: y0, w: 3 * T, x0: a * T, y0, ax: 0, ay: 6 * T, ph: rnd() * 5, dx: 0, dy: 0 }); x += 3; for (let k = 0; k < 3; k++) gem(a + 1, h - 2 - k * 2); h = Math.max(6, h - 6); E.zones.push([a - 1, x + 2]); flat(5, { gems: true }); },
    wind(intro) { flat(2); const a = x; flat(3); const n = intro ? 2 : 3; for (let k = 0; k < n; k++) { x += 2; flat(3, { gems: true }); } E.winds.push({ x0: a * T, x1: x * T, y0: Math.max(0, h - 10) * T, y1: h * T, spd: (intro ? 32 : 42) + 22 * D }); E.zones.push([a, x]); flat(2); },
    vent(intro) { flat(3); const a = x; flat(intro ? 6 : 10, { gems: true }); const cs = intro ? [a + 3] : D < .4 ? [a + 3, a + 7] : [a + 2, a + 5, a + 8]; cs.forEach((c, i) => E.vents.push({ x: c * T, gy: h * T, ph: i * .8, st: 0 })); E.zones.push([a, x]); flat(2); },
    toggle(intro) { flat(3); const a = x; const n = intro ? 4 : 6; for (let k = 0; k < n; k++) { const v = k % 2 ? 19 : 18; set(x, h, v); set(x + 1, h, v); gem(x, h - 2); x += 2; if (k < n - 1) x += 2; } E.toggles = true; E.zones.push([a - 1, x + 1]); flat(3); },
    bumper(intro) { flat(3); const a = x; const pf = Math.max(h + 1, Math.min(21, h + 3)); for (let k = 0; k < 7; k++) col(x++, pf); E.bumpers.push({ x: (a + 3.5) * T, y: pf * T - 11, sq: 0 }); for (let k = 0; k < 3; k++) gem(a + 2 + k * 2, h - 5 - k); h = Math.max(7, h - 3); E.zones.push([a - 1, x + 1]); flat(4, { gems: true }); },
    chaser(intro) { flat(2); const a = x; flat(intro ? 8 : 11, { gems: true }); E.foes.push({ type: 'chase', x: (a + 7) * T, y: (h - 6) * T, y0: (h - 6) * T, spd: (intro ? 32 : 40) + 40 * D, dead: false, dt: 0, t: rnd() * 5, face: -1 }); flat(2); },
    mimic() { flat(3); const a = x; flat(9, { gems: true }); E.mimics.push({ x: (a + 4) * T, y: h * T, gy: h * T, st: 'door', t: 0, vx: 0, vy: 0, ground: true, cd: 0, face: -1, sq: 0 }); E.zones.push([a, x]); flat(2); },
    troll() { const k = ['hammer', 'trapdoor', 'popspike', 'arrow', 'crusher', 'axe'][Math.floor(rnd() * (f > 4 ? 6 : 3))]; SEG[k](); },
    hammer() { flat(2); const a = x; flat(11, { gems: true }); E.traps.push({ k: 'hammer', tx: (a - 1) * T, lo: (a + 2) * T, hi: (a + 8) * T, gy: h * T, st: 'wait' }); E.zones.push([a, x]); },
    trapdoor() { flat(4); const a = x; const w = ri(2, 3); for (let k = 0; k < w; k++) { for (let y = h; y < R; y++) set(x, y, 16); x++; } E.traps.push({ k: 'trapdoor', x: a * T, w, row: h, st: 'wait' }); flat(4); },
    popspike() { flat(5); const a = x - 2; set(a, h - 1, 17); E.traps.push({ k: 'popspike', x: a * T, w: 1, row: h - 1, st: 'wait' }); flat(3); },
    arrow() { flat(3); const a = x; flat(9, { gems: true }); E.traps.push({ k: 'arrow', tx: (a + 1) * T, st: 'wait' }); },
    crusher() { flat(4); const a = x; flat(6); E.traps.push({ k: 'crusher', x: (a + 2) * T, gy: h * T, top: Math.max(0, h - 9) * T, ph: rnd() * 2.6, st: 'run' }); E.zones.push([a, x]); flat(2); },
    axe() { flat(3); const a = x; flat(7); E.traps.push({ k: 'axe', px: (a + 3) * T + 8, py: Math.max(1, h - 8) * T, len: Math.min(100, h * T - 28 - Math.max(1, h - 8) * T), ph: rnd() * 6, st: 'run' }); E.zones.push([a, x]); flat(2); },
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
  if (f === 1) order = ['flat', 'walker', 'geyser', 'gap', 'step', 'trapdoor', 'spring', 'spikes', 'flyer', 'geyser', 'cannon', 'popspike', 'gap', 'hop'];
  else if (f === 2) order = ['flat', 'walker', 'geyser', 'speed', 'step', 'plane', 'spikes', 'flyer', 'geyser', 'gap', 'crumble'];
  else if (f === 3) order = ['flat', 'flyer', 'geyser', 'ceiling', 'gap', 'walker', 'mover', 'geyser', 'spikes', 'spring', 'hop'];
  else order = null;
  const SYS = [['geyser'], ['bubble'], ['vine'], ['sled'], ['tornado'], ['jelly', 'clouds'], ['conveyor', 'crane'], ['jet'], ['portal', 'lever'], ['rail'], []];
  const ALL = SYS.flat(); const ti = themeIdx(f);
  const sig = late ? ALL : SYS[ti];
  const older = ALL.filter(s => !sig.includes(s) && SYS.findIndex(a => a.includes(s)) < ti);
  const kIdx = ti === 0 ? f - 1 : f - ti * 10;
  const tl = ELIST[ti] || [];
  const isEng = e => ENGINES.includes(e);
  const engPool = late ? ENGINES.slice() : [...new Set(ELIST.slice(0, ti).flat().filter(isEng).concat(tl.slice(1, kIdx + 1).filter(isEng)))];
  const newest = !final && kIdx >= 1 && isEng(tl[kIdx]) ? tl[kIdx] : null;
  if (order && newest) order.splice(Math.floor(order.length / 2), 0, newest);
  if (newest) { flat(3); SEG[newest](true); }
  // this theme's own obstacles: floors 2..6 of a theme bring in one each, then they keep coming back mixed together
  const G = { get x() { return x; }, set x(v) { x = v; }, get h() { return h; }, flat, col, set, gem, rnd, E, D };
  const TU = THEME_U[ti] || [], nU = late || final ? 0 : Math.min(5, Math.max(0, kIdx));
  const newU = !final && kIdx >= 1 && kIdx <= 5 ? TU[kIdx - 1] : null;
  const uPool = late ? ALLU : TU.slice(0, nU), olderU = late ? [] : THEME_U.slice(0, ti).flat();
  const uExtra = newU ? [newU, newU] : [];
  if (order && newU) { order.splice(1, 0, 'u:' + newU); order.splice(5, 0, 'u:' + newU); }
  if (newU) { flat(3); uniqSeg(newU, true, G); }
  const endX = len + x - 8; // intros don't eat into the floor's own length
  // difficulty budget: hazard density per 100 columns rises steadily from floor 1 to 99
  const target = 10 + 34 * D;
  const x0 = x;
  const hazard = () => {
    let sc = 0;
    const inZone = c => E.zones.some(z => c >= z[0] && c <= z[1]);
    let cols = 0;
    for (let c = x0; c < x; c++) { const zc = inZone(c); if (!zc) cols++; let any = zc; for (let y = 0; y < R; y++) { const v = get(c, y); if (v === 2 || v === 3 || v === 17) sc++; else if (v === 18 || v === 19) sc += .4; if (v) any = true; } if (!any) sc += .5; }
    sc += E.traps.length * 3 + E.foes.length * 2 + E.shooters.length * 3 + E.bars.length * 3 + E.droppers.length * 2 + E.leapers.length * 3 + E.winds.length * 2 + E.vents.length * 1.5 + E.cannons.length;
    sc += E.movers.filter(m => m.kind === 'sink' || m.kind === 'fall').length * 1.5;
    return sc / Math.max(8, cols) * 100;
  };
  const wpick = list => { const tot = list.reduce((s, p) => s + p[1], 0); let r = rnd() * tot; for (const p of list) { r -= p[1]; if (r <= 0) return p[0]; } return list[0][0]; };
  const LD = Math.max(0, (f - 50) / 49); // back half: extra obstacle pressure
  const HZ = [['troll', f > 1 ? 3 + 5 * D + 6 * LD : 0], ['engine', engPool.length ? 3 + 6 * D + 5 * LD : 0], ['gap', 4], ['spikes', 4], ['hop', 3], ['walker', 3], ['flyer', f > 2 ? 3 : 0], ['crumble', f > 3 ? 2 : 0], ['mover', f > 4 ? (th.movers ? 4 : 2) : 0], ['ceiling', f > 4 ? 1.5 : 0], ['plane', f > 4 ? 1 : 0], ['mimic', f >= 20 ? 1 + 2.5 * D : 0], ['ice', th.ice ? 3 : 0], ['sticky', th.sticky ? 2 : 0]];
  const CALM = [['flat', 3], ['step', 4], ['spring', 2], ['speed', 2], ['cannon', 1.5]];
  // last ten floors: a rotating guaranteed mix; floor 99 holds every element, gadget and trap
  let must = [];
  if (late) {
    const TRAPS = ['hammer', 'trapdoor', 'popspike', 'arrow', 'crusher', 'axe'];
    const rot = (a, k, n) => Array.from({ length: Math.min(n, a.length) }, (_, j) => a[(k + j) % a.length]);
    if (final) must = ENGINES.concat(ALL, TRAPS, ['cannon', 'plane', 'ceiling'], THEME_U.slice(0, 10).map((a, k) => 'u:' + a[k % 5]));
    else { const j = f - 90; must = rot(ENGINES, j * 4, 4 + Math.floor(j / 2)).concat(rot(ALL, j * 3, 2 + Math.floor(j / 3)), rot(TRAPS, j * 2, 2), rot(ALLU, j * 7, 3).map(u => 'u:' + u)); }
    for (let k = must.length - 1; k > 0; k--) { const r = Math.floor(rnd() * (k + 1)); [must[k], must[r]] = [must[r], must[k]]; }
  }
  let i = 0, bigCount = 0, acc = .5;
  const pH = .6 + .6 * D + .45 * LD;
  while ((x < endX || must.length) && x < cols - 150) {
    let s;
    if (must.length && (final || i % 2 === 0)) s = must.shift();
    else if (order) { s = order[i]; if (i >= order.length) { order = null; s = 'flat'; } }
    else if (((uExtra.length && i % 2 === 1) || i % 4 === 3 || (i % 4 === 2 && rnd() < .45 + .45 * D) || (i % 4 === 0 && i > 0 && rnd() < .35 * D)) && (uExtra.length || uPool.length || olderU.length)) { s = 'u:' + (uExtra.length ? uExtra.shift() : uPool.length && (!olderU.length || rnd() < .75) ? uPool[Math.floor(rnd() * uPool.length)] : olderU[Math.floor(rnd() * olderU.length)]); }
    else if (i % 4 === 1 && sig.length) { const own = SYS[ti].length ? SYS[ti] : sig; s = i === 1 ? own[Math.floor(rnd() * own.length)] : (older.length && rnd() < .3) ? older[Math.floor(rnd() * older.length)] : sig[Math.floor(rnd() * sig.length)]; }
    else if ((acc += pH) >= 1) { acc -= 1; s = wpick(HZ); if (s === 'engine') s = newest && rnd() < .4 ? newest : engPool[Math.floor(rnd() * engPool.length)]; }
    else s = wpick(CALM);
    i++;
    if (['plane', 'cannon', 'ceiling'].includes(s)) { if (bigCount >= (late ? 5 : 2)) s = 'gap'; else bigCount++; }
    if (s.startsWith('u:')) uniqSeg(s.slice(2), false, G); else SEG[s]();
    // later floors: obstacles come in packs, not one at a time
    if (!order && !final && (s.startsWith('u:') || HZ.some(h => h[0] === s) || engPool.includes(s))) {
      const reps = (rnd() < .12 + D * 1.1 ? 1 : 0) + (rnd() < .05 + D * D * 1.2 ? 1 : 0) + (rnd() < .7 * LD ? 1 : 0);
      for (let r = 0; r < reps && x < cols - 150; r++) {
        if ((uPool.length || olderU.length) && rnd() < .35) { const pool = uPool.length ? uPool : olderU; uniqSeg(pool[Math.floor(rnd() * pool.length)], false, G); continue; }
        let e = wpick(HZ); if (e === 'engine') e = engPool.length ? engPool[Math.floor(rnd() * engPool.length)] : 'spikes'; if (['plane', 'cannon', 'ceiling'].includes(e)) e = 'walker';
        SEG[e]();
      }
    }
    if (!order && HZ.some(h => h[0] === s || s === newest || engPool.includes(s)) && rnd() < .35 + .65 * D) { const e = wpick([['flyer', 2], ['popspike', 1], ['spikes', 2], ['walker', 1.5]]); SEG[e](); }
  }
  // back half: pack extra spikes and flyers into long plain runs (in place, so the floor gets denser, not longer)
  if (LD > 0) {
    const busy = new Uint8Array(cols);
    E.zones.forEach(z => { for (let c = Math.max(0, z[0] - 2); c <= z[1] + 2 && c < cols; c++) busy[c] = 1; });
    const mark = (px, a, b) => { const c0 = Math.floor(px / T); for (let c = c0 - a; c <= c0 + b; c++) if (c >= 0 && c < cols) busy[c] = 1; };
    E.cannons.forEach(o => mark(o.x, 2, 26)); E.planes.forEach(o => mark(o.x, 2, 48)); E.foes.forEach(o => mark(o.x, 5, 5)); E.movers.forEach(o => mark(o.x, 3, 6)); E.traps.forEach(o => mark(o.x != null ? o.x : o.tx != null ? o.tx : o.px, 3, 10));
    const top = c => { for (let y = 1; y < R; y++) { const v = get(c, y); if (v) return v === 1 || v === 6 || v === 7 ? y : -1; } return -1; };
    let c = 14;
    while (c < x - 6) {
      const g = top(c);
      if (g < 0 || busy[c] || get(c - 1, g) === 4 || get(c - 1, g) === 5) { c++; continue; }
      let e = c; while (e + 1 < x && !busy[e + 1] && top(e + 1) === g) e++;
      const n = e - c + 1;
      if (n >= 7) {
        for (let k = c + 3; k <= e - 3; k += 4) {
          if (rnd() < .6 + .35 * LD) { let clear = true; for (let y = g - 4; y < g; y++) if (get(k, y)) clear = false; if (clear) { set(k, g - 1, 2); if (LD > .5 && rnd() < .4 && k + 1 <= e - 3) set(k + 1, g - 1, 2); } }
          else if (rnd() < .5 + .5 * LD) { const fx = k * T; E.foes.push({ type: 'fly', x: fx, y: g * T - 30, x0: fx, y0: g * T - 30, ax: 10 + Math.min(18, f * .2), dead: false, dt: 0, t: rnd() * 6 }); }
        }
      }
      c = e + 1;
    }
  }
  if (final) {
    // boss arena: open sky, flat floor, the plane waits at the left edge
    flat(4); h = 19; flat(3); const a0 = x; flat(46);
    const pl = { x: (a0 + 1) * T, y: h * T - 10, home: (a0 + 1) * T, state: 'idle', vy: 0, x0: (a0 + 1) * T, y0: h * T - 10, end: (x - 3) * T }; E.planes.push(pl);
    E.boss = { x0: a0 * T, x1: x * T, gy: h * T, w: 56, h: 96, x: (a0 + 34) * T, min: (a0 + 22) * T, max: (x - 5) * T - 56, y: 0, vy: 0, vx: -40, hp: 3, st: 'walk', t: 0, n: 0, inv: 0, need: 'plane', respawn: 0, shots: [], waves: [], star: null, plane: pl, active: false, dead: false, deadT: 0 };
    E.zones.push([a0 - 2, x + 2]);
  }
  // checkpoint flags on long floors (50F+): one at the middle, two from 75F
  E.flags = [];
  if (f >= 50 && !final) {
    const fr = f >= 90 ? [1 / 4, 2 / 4, 3 / 4] : f >= 75 ? [1 / 3, 2 / 3] : [1 / 2];
    for (const q of fr) {
      const c0 = Math.floor(x * q);
      for (let i = 0; i < x; i++) { const c = c0 + (i % 2 ? -(i + 1) / 2 : i / 2); if (c < Math.max(20, c0 * .6) || c > x - 10) continue;
        if (E.zones.some(z => c >= z[0] - 2 && c <= z[1] + 2)) continue;
        let gy = -1; for (let y = 2; y < R; y++) { const v = get(c, y); if (v) { gy = v === 1 || v === 7 || v === 6 ? y : -1; break; } }
        if (gy < 0 || !SOLID[get(c - 1, gy)] || !SOLID[get(c + 1, gy)] || get(c, gy - 1) || get(c, gy - 2)) continue;
        E.flags.push({ x: c * T, y: gy * T, on: false }); break;
      }
    }
  }
  // a fake door waiting just before the real one
  if (f >= 25 && !final && rnd() < .35 + .4 * D) SEG.mimic();
  flat(4);
  const door = { x: (x + 1) * T, y: (h - 3) * T };
  flat(10);
  // fill rest with a wall
  for (let cx = x; cx < cols; cx++) for (let y = 0; y < R; y++) set(cx, y, 1);
  // ledges: one-way platforms stacked above open ground
  {
    const doorCol = Math.floor(door.x / T);
    const ground = cx => { for (let y = 0; y < R; y++) { const v = get(cx, y); if (v) return SOLID[v] || v === 2 ? y : -1; } return R; };
    const banned = new Set();
    for (const c of E.cannons) for (let k = -2; k < 4; k++) banned.add(Math.floor(c.x / T) + k);
    for (const pl of E.planes) for (let k = Math.floor(pl.x / T) - 2; k <= Math.floor(pl.end / T) + 2; k++) banned.add(k);
    for (const o of E.orbs) for (let k = -3; k < 4; k++) banned.add(Math.floor(o.x / T) + k);
    for (const [a, b] of E.zones) for (let k = a; k <= b; k++) banned.add(k);
    let lx = 12;
    while (lx < doorCol - 6) {
      if (rnd() > .55) { lx += ri(2, 4); continue; }
      const w = ri(3, 5); let ok = true, ref = R;
      for (let k = -1; k <= w; k++) { const c = lx + k; const gh = ground(c); if (banned.has(c) || gh < 0) { ok = false; break; } if (gh < R) ref = Math.min(ref, gh); }
      if (!ok || ref >= R) { lx += 2; continue; }
      const row = ref - 3;
      if (row < 4) { lx += 2; continue; }
      for (let k = 0; k < w; k++) set(lx + k, row, 9);
      for (let k = 0; k < w; k += 2) gem(lx + k, row - 2);
      if (rnd() < .45 && row - 3 >= 3) { const o = ri(1, 3); const w2 = ri(2, 4); let free = true; for (let k = -1; k <= w2; k++) if (get(lx + o + k, row - 3)) free = false; if (free) { for (let k = 0; k < w2; k++) set(lx + o + k, row - 3, 9); if (rnd() < .3) E.stars.push({ x: (lx + o + 1) * T + 4, y: (row - 5) * T + 4 }); else gem(lx + o + 1, row - 5); } }
      lx += w + ri(3, 6);
    }
    // gems that ended up inside a ledge move up
    for (const g of E.gems) { const gx = Math.floor((g.x + 3) / T), gy = Math.floor((g.y + 3) / T); if (get(gx, gy) === 9) g.y -= T; }
    // light props standing on open ground
    E.props = []; let last = -99;
    for (let c = 5; c < doorCol - 2; c++) {
      const gh = ground(c); if (gh <= 2 || gh >= R || get(c, gh) !== 1) continue;
      if (c - last < 8 || rnd() > .22) continue;
      if (get(c, gh - 1) || get(c, gh - 2)) continue;
      E.props.push({ x: c * T + 8, y: gh * T }); last = c;
    }
  }
  // skyline for parallax
  const sky = [0, 1].map(l => Array.from({ length: 80 }, () => rnd()));
  return { f, th, cols, map, get, set, E, door, sky, startY: 0, newest };
}

// ------------------------------------------------------------------ fake door (mimic): looks like the exit, wakes up and hops at you; stomp its head
function mimicUpdate(dt) {
  const E = L.E; if (!E.mimics) return; const run = P.mode === 'run', D = dif();
  for (const m of E.mimics) {
    if (m.st === 'dead') { m.t += dt; continue; }
    m.t += dt;
    if (m.st === 'door') {
      if (run && P.x + P.w > m.x - 64 && P.x < m.x + 48 && Math.abs(P.y + P.h - m.gy) < 70) { m.st = 'wake'; m.t = 0; beep(140, .25, 'sawtooth', .05, -60); shake = Math.max(shake, .12); }
      continue;
    }
    if (m.st === 'wake') { if (m.t > .55) { m.st = 'hunt'; m.t = 0; m.cd = .2; texts.push({ x: m.x + 16, y: m.y - 52, s: '가짜 문!', t: 0, big: true }); } }
    // hunt: hop toward the player
    if (m.st === 'hunt') {
    m.cd -= dt;
    if (m.ground && m.cd <= 0) { const dir = P.x + 6 > m.x + 16 ? 1 : -1; m.face = dir; m.vx = dir * (95 + 50 * D); m.vy = -(260 + 60 * D); m.ground = false; m.cd = .75 - .25 * D; beep(220, .06, 'square', .03, 120); }
    m.vy += 900 * dt;
    let nx = m.x + m.vx * dt;
    if (solidAt(nx + (m.vx > 0 ? 31 : 1), m.y - 10) || solidAt(nx + (m.vx > 0 ? 31 : 1), m.y - 40)) { m.vx = -m.vx * .5; nx = m.x; }
    m.x = nx;
    let ny = m.y + m.vy * dt;
    if (m.vy > 0 && (solidAt(m.x + 4, ny) || solidAt(m.x + 28, ny))) { ny = Math.floor(ny / T) * T; m.vy = 0; m.vx = 0; if (!m.ground) { m.ground = true; m.sq = .15; burst(m.x + 16, ny - 2, ['#ffffff', '#c9b8a0'], 5, 50, 1); } }
    else if (m.vy !== 0) m.ground = false;
    m.y = ny; if (m.sq > 0) m.sq -= dt;
    if (m.y > R * T + 60) { m.st = 'dead'; continue; }
    }
    // contact: stomp the head, or get bitten
    if (run && overlapP(m.x + 3, m.y - 46, 26, 46)) {
      if (P.vy > 30 && P.y + P.h - (m.y - 46) < 12) {
        m.st = 'dead'; m.t = 0; P.vy = -360; P.bounced = true; P.ground = false; hitstop = .06; shake = Math.max(shake, .2);
        texts.push({ x: m.x + 16, y: m.y - 56, s: '깡!', t: 0, big: true }); beep(1200, .05, 'square', .06, -400); setTimeout(() => beep(600, .12, 'triangle', .05, -200), 40);
        burst(m.x + 16, m.y - 46, ['#ffd23f', '#ffffff', '#7a4f36'], 18, 140, 2); S.score += 150;
        for (let k = 0; k < 3; k++) E.gems.push({ x: m.x + 4 + k * 10, y: m.y - 30 - (k % 2) * 8 });
      } else die('enemy');
    }
  }
}
function drawMimics(cx, cy, lights) {
  const E = L.E; if (!E.mimics) return; const K = '#1a1423', th = L.th, t = tFloor;
  const R_ = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
  for (const m of E.mimics) {
    const x = Math.round(m.x - cx), y = Math.round(m.y - cy) - 48; if (x < -60 || x > VW + 60) continue;
    if (m.st === 'door') { drawDoor(x, y, th); continue; }
    if (m.st === 'dead') {
      if (m.t > 1.2) continue; ctx.save(); ctx.globalAlpha = Math.max(0, 1 - m.t / 1.2); ctx.translate(x + 16, y + 48); ctx.rotate(Math.min(1.4, m.t * 4) * (m.face || 1)); ctx.translate(-16, -48);
      drawDoor(0, 0, th); R_(6, 14, 6, 2, K); R_(20, 14, 6, 2, K); R_(7, 11, 4, 2, K); R_(21, 17, 4, 2, K); ctx.restore(); continue;
    }
    const shakeX = m.st === 'wake' ? Math.round(Math.sin(t * 60) * 2) : 0, sq = m.sq > 0 ? m.sq * 1.4 : 0;
    ctx.save(); ctx.translate(x + 16 + shakeX, y + 48); ctx.scale(1 + sq * .6, 1 - sq); ctx.translate(-16, -48);
    // body = the door, mouth splits it open
    R_(-2, -2, 36, 50, K); R_(0, 0, 32, 48, th.tile[2]); R_(4, 6, 24, 42, '#5b3a29');
    const open = m.st === 'wake' ? Math.min(1, m.t / .5) * 6 : 8 + Math.round(Math.sin(t * 10) * 2);
    R_(4, 22, 24, open, '#2a0d14'); for (let k = 0; k < 6; k++) { R_(5 + k * 4, 22, 2, 3, '#ffffff'); R_(7 + k * 4, 22 + open - 3, 2, 3, '#ffffff'); }
    if (m.st === 'hunt') { R_(10, 22 + open - 4, 8, 3, '#ff5f7a'); R_(16, 22 + open - 2, 6, 3, '#ff5f7a'); }
    R_(6, 8, 7, 7, '#ffffff'); R_(19, 8, 7, 7, '#ffffff'); const lk = P.x + 6 > m.x + 16 ? 3 : 1; R_(6 + lk, 10, 3, 3, K); R_(19 + lk, 10, 3, 3, K); R_(5, 6, 9, 2, K); R_(18, 6, 9, 2, K);
    R_(23, 34, 3, 3, '#ffd23f');
    ctx.restore();
    lights.push({ x: x + 16, y: y + 24, r: 40, i: .5, c: '#ff5f7a', a: .25 });
  }
}

// ------------------------------------------------------------------ floor 99 boss: the Lava King
// hit 1: ride the plane onto his head · hit 2: eat the giant star, grow, stomp his head · hit 3: the plane again
let bossCP = 0, cpX = 0, cpF = 0;
const bossLock = () => L && L.E.boss && L.E.boss.active && !L.E.boss.dead;
function flagsUpdate() {
  for (const fl of L.E.flags || []) if (!fl.on && P.mode === 'run' && P.x > fl.x) { fl.on = true; cpX = fl.x; cpF = L.f; toast('중간 지점! 여기서 다시 시작해요'); SFX.door(); burst(fl.x + 4, fl.y - 30, ['#ffd23f', '#ffffff'], 14, 100, 2); }
}
function drawFlags(cx, cy, lights) {
  for (const fl of L.E.flags || []) {
    const x = Math.round(fl.x - cx), y = Math.round(fl.y - cy); if (x < -30 || x > VW + 30) continue;
    ctx.fillStyle = '#1a1423'; ctx.fillRect(x - 1, y - 40, 4, 40); ctx.fillStyle = '#c9d1da'; ctx.fillRect(x, y - 39, 2, 39);
    const w = Math.round(Math.sin(tFloor * 6) * 2), c = fl.on ? '#ffd23f' : '#e63946';
    ctx.fillStyle = '#1a1423'; ctx.fillRect(x + 2, y - 40, 16, 11); ctx.fillStyle = c; ctx.fillRect(x + 2, y - 39, 15 + w, 9); ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 6, y - 36, 4, 3);
    if (fl.on) lights.push({ x: x + 8, y: y - 34, r: 40, i: .7, c: '#ffd23f', a: .3 });
  }
}
function bossUpdate(dt) {
  flagsUpdate();
  const B = L.E.boss; if (!B) return;
  const run = P.mode === 'run', pl = B.plane;
  if (!B.active && P.x > B.x0 - T) {
    B.active = true; bossCP = B.x0 - 2 * T; wallX = Math.min(wallX, B.x0 - 9 * T); liquidY = Math.max(liquidY, B.gy + 3 * T);
    toast('용암 대왕 등장! 비행기를 타고 머리를 밟아요!'); shake = .3; beep(110, .5, 'sawtooth', .05, -40);
  }
  if (!B.active) return;
  if (B.dead) {
    B.deadT += dt;
    if (B.deadT < 1.6 && Math.random() < .5) burst(B.x + Math.random() * B.w, B.gy - Math.random() * B.h, ['#ffd23f', '#ff6a1a', '#ffffff'], 6, 120, 2);
    return;
  }
  B.t += dt; if (B.inv > 0) B.inv -= dt;
  const angry = 3 - B.hp;
  // walk on the right half of the arena
  if (B.st === 'walk') {
    B.x += B.vx * (1 + .35 * angry) * dt;
    if (B.x < B.min) { B.x = B.min; B.vx = Math.abs(B.vx); } if (B.x > B.max) { B.x = B.max; B.vx = -Math.abs(B.vx); }
    if (B.t > 2.3 - .45 * angry) {
      B.t = 0; B.n++;
      if (B.n % 3 === 0) { B.st = 'jump'; B.vy = -420; B.y = 0; beep(160, .2, 'square', .04, 200); }
      else { const low = B.n % 2; B.shots.push(low ? { x: B.x + 6, y: B.gy - 10, vx: -170 - 30 * angry, vy: 0, g: 0, life: 4 } : { x: B.x + 6, y: B.gy - 74, vx: -(110 + 40 * Math.random()), vy: -160, g: 420, life: 4 }); beep(260, .12, 'sawtooth', .04, -120); }
    }
  } else if (B.st === 'jump') {
    B.vy += 1100 * dt; B.y += B.vy * dt;
    if (B.y >= 0) { B.y = 0; B.st = 'walk'; B.t = .4; shake = .3; SFX.crumble(); burst(B.x + B.w / 2, B.gy - 2, ['#ff6a1a', '#ffd23f'], 16, 140, 3); B.waves.push({ x: B.x - 2, d: -1 }, { x: B.x + B.w + 2, d: 1 }); }
  }
  for (const s of B.shots) { s.vy += s.g * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; if (s.y > B.gy - 6 && s.g) { s.life = 0; burst(s.x, B.gy - 4, ['#ff6a1a', '#ffd23f'], 6, 70, 2); } if (s.life > 0 && hitCircle(s.x, s.y, 6)) { s.life = 0; bossHurtP(); } }
  B.shots = B.shots.filter(s => s.life > 0 && s.x > B.x0 - 20);
  for (const w of B.waves) { w.x += w.d * (190 + 30 * angry) * dt; if (hitP(w.x - 6, B.gy - 12, 12, 12)) bossHurtP(); }
  B.waves = B.waves.filter(w => w.x > B.x0 && w.x < B.x1);
  const top = B.gy - B.h + B.y, bx = B.x;
  // the tool for the next hit: plane or giant star
  if (B.need === 'plane') {
    if ((pl.state === 'gone' || pl.state === 'crash') && P.mode !== 'plane') { B.respawn += dt; if (B.respawn > 1.2) { Object.assign(pl, { state: 'idle', x: pl.x0, y: pl.y0, vy: 0 }); B.respawn = 0; burst(pl.x0 + 12, pl.y0, ['#ffffff', '#9ad1ff'], 10, 80, 2); } }
  } else if (B.need === 'star') {
    if (!B.star && !(P.big > 0)) { B.respawn += dt; if (B.respawn > .8) { B.star = { x: B.x0 + 7 * T, y: B.gy - 46 }; B.respawn = 0; } }
    if (B.star && run && overlapP(B.star.x - 9, B.star.y - 9, 18, 18)) { B.star = null; growBig(); }
  }
  // plane onto his head
  if (P.mode === 'plane' && P.held === pl) {
    const px0 = pl.x + 2, px1 = pl.x + 21, pb = pl.y + 8;
    if (px1 > bx - 2 && px0 < bx + B.w + 2) {
      if (B.inv <= 0 && B.need === 'plane' && pb > top - 14 && pb < top + 20 && pl.vy > -60) { bossHit(); pl.vy = -150; pl.y = top - 22; }
      else if (pb > top + 20 && pl.y < B.gy && px1 > bx + 8 && px0 < bx + B.w - 8) { pl.state = 'crash'; P.mode = 'run'; die('crash'); return; }
    }
  }
  // stomp from above (big only hurts him)
  if (run && overlapP(bx + 6, top, B.w - 12, B.h)) {
    const feet = P.y + P.h;
    if (P.vy > 0 && feet - top < 14) {
      P.vy = -380; P.bounced = true; P.ground = false;
      if (P.big > 0 && B.need === 'star' && B.inv <= 0) bossHit(); else { beep(180, .08, 'square', .04); toast(P.big > 0 ? '조금만 기다려요!' : '너무 단단해요! 커져야 해요'); }
    } else bossHurtP();
  }
}
function bossHurtP() {
  if (P.inv > 0) return;
  if (P.big > 0) { shrink(); P.inv = 1.4; SFX.shield(); return; }
  die('enemy');
}
function bossHit() {
  const B = L.E.boss; B.hp--; B.inv = 1.5; shake = .45; flash = .2; hitstop = .08;
  SFX.stomp(); burst(B.x + B.w / 2, B.gy - B.h + B.y, ['#ffd23f', '#ffffff', '#ff6a1a'], 26, 180, 3); S.score += 500;
  if (B.hp <= 0) { B.dead = true; B.deadT = 0; B.shots = []; B.waves = []; if (P.big > 0) shrink(); toast('용암 대왕을 물리쳤어요! 문이 열렸어요'); [392, 523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, .16, 'triangle', .05), i * 110)); return; }
  B.need = B.hp === 2 ? 'star' : 'plane'; B.respawn = 0;
  if (B.need === 'star') { B.plane.state = 'gone'; toast('큰 별을 먹고 커져서 머리를 밟아요!'); }
  else { if (P.big > 0) shrink(); toast('마지막! 다시 비행기로 머리를 밟아요!'); }
}
function growBig() { P.big = 9; P.y -= 20; P.x -= 6; P.w = 24; P.h = 40; P.inv = 0; SFX.door(); flash = .15; toast('커졌어요! 머리를 밟아요!'); }
function shrink() { if (!(P.big > 0) && P.h === 20) return; P.big = 0; P.x += 6; P.y += 20; P.w = 12; P.h = 20; beep(400, .2, 'square', .03, -300); }
function bigTick(dt) { if (P.big > 0) { P.big -= dt; if (P.big <= 0) shrink(); } }
function drawBoss(cx, cy, lights) {
  drawFlags(cx, cy, lights);
  const B = L.E.boss; if (!B) return;
  const K = '#1a1423', t = tFloor, R_ = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
  // locked gate bars on the door
  if (!B.dead) { const dx = Math.round(L.door.x - cx), dy = Math.round(L.door.y - cy); for (let k = 0; k < 4; k++) R_(dx + 2 + k * 8, dy - 2, 4, 50, '#6b6080'); R_(dx - 2, dy + 18, 36, 4, '#6b6080'); }
  if (B.star) { const x = Math.round(B.star.x - cx), y = Math.round(B.star.y - cy + Math.sin(t * 4) * 3); ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 3) * .3); const st = (r1, r2, c) => { ctx.fillStyle = c; ctx.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? r2 : r1, an = k * .628 - Math.PI / 2; ctx.lineTo(Math.cos(an) * r, Math.sin(an) * r); } ctx.fill(); }; st(13, 6, K); st(11, 5, '#ffd23f'); st(6, 3, '#fff3a8'); R_(-4, -2, 2, 3, K); R_(2, -2, 2, 3, K); ctx.restore(); lights.push({ x, y, r: 60, i: 1, c: '#ffd23f', a: .45 }); }
  for (const s of B.shots) { const x = Math.round(s.x - cx), y = Math.round(s.y - cy); for (let k = 1; k < 4; k++) R_(x + k * 4, y - 2, 4, 4 - (k > 2 ? 1 : 0), k < 2 ? '#ffd23f' : '#ff6a1a'); R_(x - 6, y - 6, 12, 12, K); R_(x - 5, y - 5, 10, 10, '#ff6a1a'); R_(x - 3, y - 3, 5, 5, '#ffd23f'); lights.push({ x, y, r: 30, i: .8, c: '#ff6a1a', a: .35 }); }
  for (const w of B.waves) { const x = Math.round(w.x - cx), gy = Math.round(B.gy - cy); for (let k = 0; k < 4; k++) R_(x - 6 + k * 3, gy - 4 - [4, 10, 7, 3][k], 3, [4, 10, 7, 3][k], k % 2 ? '#ffd23f' : '#ff6a1a'); lights.push({ x, y: gy - 6, r: 26, i: .7, c: '#ff6a1a', a: .3 }); }
  if (B.dead && B.deadT > 1.6) return;
  const x = Math.round(B.x - cx), gy = Math.round(B.gy - cy + B.y), w = B.w, h = B.h, top = gy - h;
  if (x < -120 || x > VW + 120) return;
  const hurt = B.inv > 0 && Math.floor(B.inv * 16) % 2, body = hurt ? '#ffffff' : '#4a2a22', dark = hurt ? '#ffd0c0' : '#2e1612', lava = '#ff6a1a', hot = '#ffd23f';
  ctx.save(); if (B.dead) { ctx.globalAlpha = Math.max(0, 1 - B.deadT / 1.6); ctx.translate(Math.sin(t * 60) * 2, 0); }
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(x - 4, Math.round(B.gy - cy) - 3, w + 8, 3);
  const step = B.st === 'walk' ? Math.floor(t * 6) % 2 : 0;
  // legs
  R_(x + 6, gy - 22, 16, 22 - step * 2, K); R_(x + w - 22, gy - 22, 16, 22 - (1 - step) * 2, K); R_(x + 8, gy - 20, 12, 18 - step * 2, dark); R_(x + w - 20, gy - 20, 12, 18 - (1 - step) * 2, dark);
  // body
  R_(x, top + 26, w, h - 46, K); R_(x + 2, top + 28, w - 4, h - 50, body);
  for (let k = 0; k < 5; k++) R_(x + 6 + ((k * 13) % (w - 14)), top + 34 + k * 7, 8 - k % 3 * 2, 2, lava);
  R_(x + w / 2 - 7, top + 44, 14, 12, K); R_(x + w / 2 - 6, top + 45, 12, 10, Math.floor(t * 8) % 2 ? hot : lava);
  // arms
  const sw = Math.sin(t * 4) * 3; R_(x - 10, top + 30 + sw, 12, 30, K); R_(x - 8, top + 32 + sw, 8, 26, body); R_(x + w - 2, top + 30 - sw, 12, 30, K); R_(x + w, top + 32 - sw, 8, 26, body);
  R_(x - 11, top + 56 + sw, 14, 10, K); R_(x - 9, top + 58 + sw, 10, 6, dark); R_(x + w - 3, top + 56 - sw, 14, 10, K); R_(x + w - 1, top + 58 - sw, 10, 6, dark);
  // head
  R_(x + 6, top + 4, w - 12, 26, K); R_(x + 8, top + 6, w - 16, 22, body); R_(x + 8, top + 6, w - 16, 3, hurt ? '#ffffff' : '#6a3a2e');
  const ey = top + 14; R_(x + 14, ey, 8, 5, K); R_(x + w - 22, ey, 8, 5, K); R_(x + 15, ey + 1, 6, 3, B.hp === 1 ? '#ff2e4d' : hot); R_(x + w - 21, ey + 1, 6, 3, B.hp === 1 ? '#ff2e4d' : hot);
  R_(x + 16, ey + 9, w - 32, 4, K); for (let k = 0; k < 4; k++) R_(x + 18 + k * 6, ey + 9, 3, 2, '#ffffff');
  // crown
  R_(x + 10, top - 6, w - 20, 10, K); R_(x + 12, top - 4, w - 24, 7, '#ffd23f'); for (let k = 0; k < 4; k++) { R_(x + 12 + k * ((w - 28) / 3), top - 11, 4, 7, K); R_(x + 13 + k * ((w - 28) / 3), top - 10, 2, 6, '#ffd23f'); } R_(x + w / 2 - 2, top - 2, 4, 3, '#e63946');
  ctx.restore();
  lights.push({ x: x + w / 2, y: top + 20, r: 90, i: .7, c: '#ff6a1a', a: .3 });
  // health bar
  if (!B.dead) { const bw = 160, bx = VW / 2 - bw / 2, by = 44; R_(bx - 2, by - 2, bw + 4, 12, K); R_(bx, by, bw, 8, '#3a1814'); R_(bx, by, Math.round(bw * B.hp / 3), 8, '#ff4d2e'); R_(bx, by, Math.round(bw * B.hp / 3), 2, '#ffb39e'); ctx.fillStyle = '#ffffff'; ctx.font = '10px Jua, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('용암 대왕', VW / 2, by - 4); ctx.textAlign = 'left'; }
}

// ------------------------------------------------------------------ theme-only obstacles
// every theme owns five obstacles of its own (own look and own behaviour); floors 2..6 of a theme introduce one each
const UDEF = {
  boulder: { a: 'roll', n: '굴러오는 바위', r: 8, spd: 72 }, fireArc: { a: 'arc', n: '튀어 오르는 불덩이' }, lavaFall: { a: 'pillar', n: '용암 폭포', w: 20 }, magmaPop: { a: 'popup', n: '갈라지는 마그마' }, volcBomb: { a: 'meteor', n: '화산탄' },
  crab: { a: 'walk', sp: 'hop', n: '뛰는 꽃게' }, shark: { a: 'arc', n: '상어' }, clam: { a: 'popup', n: '식인 조개' }, whirl: { a: 'pull', n: '소용돌이' }, eel: { a: 'beam', n: '전기뱀장어' },
  snapPlant: { a: 'popup', n: '식충 식물' }, spider: { a: 'drop', n: '독거미' }, acidFall: { a: 'pillar', n: '산성 폭포', w: 18 }, thornBall: { a: 'roll', n: '가시 덩굴공', r: 7, spd: 66, bounce: 140 }, bog: { a: 'pull', n: '늪 거품' },
  snowball: { a: 'roll', n: '커지는 눈덩이', r: 4, spd: 64, grow: 1 }, iceSpike: { a: 'popup', n: '솟는 얼음 가시' }, avalanche: { a: 'drop', n: '눈사태 덩어리' }, penguin: { a: 'roll', n: '배로 미끄러지는 펭귄', r: 7, spd: 150 }, yeti: { a: 'walk', sp: 'lunge', n: '예티' },
  scorpion: { a: 'walk', sp: 'lunge', n: '전갈' }, tumble: { a: 'roll', n: '회전초', r: 7, spd: 95, bounce: 210 }, sandworm: { a: 'arc', n: '모래 벌레' }, sandSaw: { a: 'saw', n: '모래 칼날' }, sunBeam: { a: 'pillar', n: '뜨거운 햇빛 기둥', w: 30 },
  gumball: { a: 'roll', n: '통통 껌볼', r: 6, spd: 80, bounce: 270 }, cane: { a: 'swing', n: '지팡이 사탕 진자' }, syrup: { a: 'pillar', n: '시럽 폭포', w: 22 }, cookieSaw: { a: 'saw', n: '쿠키 톱날' }, candyRain: { a: 'meteor', n: '사탕 비' },
  laser: { a: 'beam', n: '레이저 빔' }, buzz: { a: 'saw', n: '회전 톱' }, robot: { a: 'walk', sp: 'shoot', n: '경비 로봇' }, press: { a: 'drop', n: '유압 프레스' }, magnet: { a: 'pull', n: '전자석' },
  meteor: { a: 'meteor', n: '유성우' }, alien: { a: 'walk', sp: 'hop', n: '통통 외계인' }, hole: { a: 'pull', n: '블랙홀' }, ufo: { a: 'pillar', n: 'UFO 납치 광선', w: 26 }, alienLaser: { a: 'beam', n: '외계인 레이저' },
  skeleton: { a: 'walk', sp: 'throw', n: '뼈 던지는 해골' }, scythe: { a: 'swing', n: '사신의 낫' }, ghostHand: { a: 'popup', n: '땅속 유령 손' }, curse: { a: 'pillar', n: '저주의 기둥', w: 20 }, bats: { a: 'meteor', n: '급강하 박쥐' },
  prism: { a: 'beam', n: '프리즘 광선' }, starRain: { a: 'meteor', n: '별똥별 비' }, unicorn: { a: 'roll', n: '돌진 유니콘', r: 8, spd: 150 }, starSwing: { a: 'swing', n: '별 진자' }, starPop: { a: 'popup', n: '튀어나오는 별' },
};
const THEME_U = [
  ['boulder', 'fireArc', 'lavaFall', 'magmaPop', 'volcBomb'],
  ['crab', 'shark', 'clam', 'whirl', 'eel'],
  ['snapPlant', 'spider', 'acidFall', 'thornBall', 'bog'],
  ['snowball', 'iceSpike', 'avalanche', 'penguin', 'yeti'],
  ['scorpion', 'tumble', 'sandworm', 'sandSaw', 'sunBeam'],
  ['gumball', 'cane', 'syrup', 'cookieSaw', 'candyRain'],
  ['laser', 'buzz', 'robot', 'press', 'magnet'],
  ['meteor', 'alien', 'hole', 'ufo', 'alienLaser'],
  ['skeleton', 'scythe', 'ghostHand', 'curse', 'bats'],
  ['prism', 'starRain', 'unicorn', 'starSwing', 'starPop'],
  [],
];
const ALLU = THEME_U.flat();
// floor-generation side: lays out one obstacle's ground and pushes its state
function uniqSeg(id, intro, g) {
  const { flat, col, set, gem, rnd, E, D } = g; const d = UDEF[id], U = { id, a: d.a, t: rnd() * 3 };
  const at = () => g.x, gy = () => g.h * T;
  if (d.a === 'roll') { flat(3); const a0 = at(); flat(intro ? 13 : 16, { gems: true }); Object.assign(U, { x0: a0 * T, x1: at() * T, gy: gy(), per: (intro ? 2.8 : 2.3) - .7 * D, list: [], t: 1.2 }); E.zones.push([a0, at()]); flat(3); }
  else if (d.a === 'arc') { flat(3); const a0 = at(); g.x += 2; flat(7, { gems: true }); g.x += 2; Object.assign(U, { ax: (a0 + 1) * T, bx: (a0 + 10) * T, gy: gy(), dir: 1, st: 'wait', t: rnd(), per: (intro ? 1.5 : 1.1) - .4 * D, fly: 1.35 - .25 * D }); E.zones.push([a0 - 1, at() + 1]); flat(3); }
  else if (d.a === 'pillar') { flat(3); const a0 = at(); flat(9, { gems: true }); Object.assign(U, { x: (a0 + 4) * T + 8 - d.w / 2, w: d.w, gy: gy(), top: Math.max(0, g.h - 12) * T, per: 3.0 - .6 * D, ph: rnd() * 2 }); E.zones.push([a0, at()]); flat(2); }
  else if (d.a === 'beam') { flat(3); const a0 = at(); flat(8, { gems: true }); const high = !intro && rnd() < .45; Object.assign(U, { x0: a0 * T + 4, x1: (a0 + 7) * T + 12, y: gy() - (high ? 31 : 7), high, per: 2.8 - .2 * D, ph: rnd() * 2 }); E.zones.push([a0 - 1, at()]); flat(2); }
  else if (d.a === 'popup') { flat(3); const a0 = at(); flat(intro ? 9 : 13, { gems: true }); const n = intro ? 2 : 3; U.spots = Array.from({ length: n }, (_, k) => (a0 + 2 + k * 4) * T + 1); Object.assign(U, { gy: gy(), per: 2.7 - .5 * D, ph: rnd() * 2 }); E.zones.push([a0, at()]); flat(2); }
  else if (d.a === 'pull') { flat(3); const a0 = at(); flat(5); col(at(), g.h); set(at(), g.h - 1, 2); g.x++; flat(6, { gems: true }); Object.assign(U, { cx: (a0 + 2) * T + 8, cy: gy() - 104, rad: 110, pow: 95 + 55 * D }); E.zones.push([a0, at()]); flat(2); }
  else if (d.a === 'drop') { flat(3); const a0 = at(); flat(intro ? 8 : 12, { gems: true }); U.list = (intro ? [a0 + 5] : [a0 + 4, a0 + 9]).map(c => ({ x: c * T, y0: gy() - 9 * T, y: gy() - 9 * T, vy: 0, st: 'idle', t: 0 })); U.gy = gy(); E.zones.push([a0, at()]); flat(2); }
  else if (d.a === 'walk') { flat(2); const a0 = at(); flat(intro ? 9 : 11); Object.assign(U, { x: (a0 + 7) * T, y: gy(), vy: 0, min: (a0 + 1) * T, max: (at() - 1) * T - 14, vx: -(28 + 22 * D), gy: gy(), cd: 1 + rnd(), dash: 0, dead: false, bul: [] }); E.zones.push([a0, at()]); flat(2); }
  else if (d.a === 'swing') { flat(3); const a0 = at(); flat(10, { gems: true }); Object.assign(U, { px: (a0 + 5) * T + 8, py: gy() - 8.5 * T, len: 7 * T, amp: 1.0 + .2 * D, w: 1.9 + .6 * D }); set(a0 + 5, g.h - 9, 1); E.zones.push([a0, at()]); flat(2); }
  else if (d.a === 'saw') { flat(3); const a0 = at(); flat(11, { gems: true }); Object.assign(U, { x0: (a0 + 1) * T, x1: (a0 + 10) * T, x: (a0 + 5) * T, gy: gy(), vx: (rnd() < .5 ? 1 : -1) * (55 + 45 * D) }); E.zones.push([a0, at()]); flat(2); }
  else if (d.a === 'meteor') { flat(3); const a0 = at(); flat(intro ? 11 : 14, { gems: true }); Object.assign(U, { x0: (a0 + 1) * T, x1: (at() - 1) * T, gy: gy(), per: (intro ? 1.2 : .95) - .3 * D, list: [] }); E.zones.push([a0, at()]); flat(2); }
  E.uniq.push(U);
}
function uniqUpdate(dt) {
  const E = L.E, run = P.mode === 'run', near = x => x > cam.x - 120 && x < cam.x + VW + 120, D = dif();
  for (const U of E.uniq) {
    const d = UDEF[U.id]; U.t += dt;
    if (U.a === 'roll') {
      if (near(U.x1) && P.x < U.x1 - 24 && U.t > U.per) { U.t = 0; U.list.push({ x: U.x1, r: d.r, y: 0, vy: 0, rot: 0 }); }
      for (const o of U.list) {
        o.x -= d.spd * (1 + .25 * D) * dt; o.rot -= d.spd * dt / Math.max(4, o.r);
        if (d.grow) o.r = Math.min(11, o.r + 3 * dt);
        if (d.bounce) { o.vy += 900 * dt; o.y += o.vy * dt; if (o.y > 0) { o.y = 0; o.vy = -d.bounce; } }
        if (hitCircle(o.x, U.gy - o.r + o.y, o.r - 1)) die('trap');
        if (o.x < U.x0 - 8) { o.dead = true; if (near(o.x)) burst(o.x, U.gy - o.r, [sk()[0], sk()[1]], 6, 60, 2); }
      }
      U.list = U.list.filter(o => !o.dead);
    } else if (U.a === 'arc') {
      if (U.st === 'wait') { if (U.t > U.per) { U.st = 'fly'; U.t = 0; U.x = U.dir > 0 ? U.ax : U.bx; U.y = U.gy + 26; if (near(U.ax)) beep(380, .1, 'sine', .02, 300); } }
      else { const k = U.t / U.fly; if (k >= 1) { U.st = 'wait'; U.t = 0; U.dir *= -1; burst(U.dir > 0 ? U.ax : U.bx, U.gy + 4, [sk()[0], sk()[1]], 6, 60, 2); } else { const s = U.dir > 0 ? k : 1 - k; U.x = U.ax + (U.bx - U.ax) * s; U.y = U.gy + 26 - 4 * (82) * k * (1 - k); if (hitCircle(U.x, U.y, 8)) die('trap'); } }
    } else if (U.a === 'pillar') {
      const c = (U.t + U.ph) % U.per; U.st = c < U.per - 1.45 ? 0 : c < U.per - .95 ? 1 : 2;
      if (U.st === 2 && hitP(U.x + 2, U.top, U.w - 4, U.gy - U.top)) die('trap');
      if (U.st === 1 && Math.random() < .5 && near(U.x)) parts.push({ x: U.x + Math.random() * U.w, y: U.top + 6, vx: 0, vy: 160, life: .5, max: .5, col: sk()[1], size: 2, g: 0 });
    } else if (U.a === 'beam') {
      const c = (U.t + U.ph) % U.per; U.st = c < U.per - 1.25 ? 0 : c < U.per - .9 ? 1 : 2;
      if (U.st === 2 && hitP(U.x0, U.y - 2, U.x1 - U.x0, 4)) die('trap');
    } else if (U.a === 'popup') {
      U.st = U.spots.map((_, i) => { const c = (U.t + U.ph + i * .55) % U.per; return c < U.per - 1.25 ? 0 : c < U.per - .8 ? 1 : 2; });
      U.spots.forEach((sx, i) => { if (U.st[i] === 2 && hitP(sx, U.gy - 17, 14, 17)) die('trap'); });
    } else if (U.a === 'pull') {
      if (run) {
        const dx = U.cx - (P.x + 6), dy = U.cy - (P.y + 10), dd = Math.hypot(dx, dy);
        if (dd < U.rad) { const k = (1 - dd / U.rad) * U.pow * dt; const nx = P.x + Math.sign(dx) * k; if (!boxHit(nx, P.y, P.w, P.h)) P.x = nx; if (dd < 70 && dy < 0) P.vy -= k * 2; }
        if (hitCircle(U.cx, U.cy, 9)) die('trap');
      }
      if (near(U.cx) && Math.random() < .5) { const an = Math.random() * 6.28, rr = 40 + Math.random() * 50; parts.push({ x: U.cx + Math.cos(an) * rr, y: U.cy + Math.sin(an) * rr, vx: -Math.cos(an) * rr * 1.6, vy: -Math.sin(an) * rr * 1.6, life: .55, max: .55, col: sk()[Math.random() < .5 ? 0 : 1], size: 1, g: 0 }); }
    } else if (U.a === 'drop') {
      for (const o of U.list) {
        if (o.st === 'idle') { o.y = o.y0; if (run && P.x + P.w > o.x - 70 && P.x < o.x + 14) { o.st = 'fall'; o.vy = 0; if (U.id === 'press') o.vy = 120; } }
        else if (o.st === 'fall') { o.vy += (U.id === 'spider' ? 700 : 1000) * dt; o.y += o.vy * dt; const floorY = U.id === 'spider' ? U.gy - 30 : U.gy - 16; if (o.y >= floorY) { o.y = floorY; o.st = 'rest'; o.t = 0; if (U.id !== 'spider') { shake = Math.max(shake, .12); burst(o.x + 8, U.gy - 2, [sk()[0], sk()[1]], 8, 80, 2); } } }
        else if (o.st === 'rest') { o.t += dt; if (o.t > (U.id === 'avalanche' ? .25 : .7)) { o.st = U.id === 'avalanche' ? 'gone' : 'up'; o.t = 0; } }
        else if (o.st === 'up') { o.y -= 60 * dt; if (o.y <= o.y0) { o.y = o.y0; o.st = 'cool'; o.t = 0; } }
        else if (o.st === 'gone' || o.st === 'cool') { o.t += dt; if (o.t > 2.2) { o.st = 'idle'; } }
        if (o.st !== 'gone' && hitP(o.x + 1, o.y, 14, 15)) die('trap');
      }
    } else if (U.a === 'walk') {
      if (U.dead) { U.dt = (U.dt || 0) + dt; continue; }
      let sp = U.vx;
      if (d.sp === 'lunge') { const ahead = (P.x - U.x) * Math.sign(U.vx); if (U.dash <= 0 && U.cd <= 0 && ahead > 0 && ahead < 90 && Math.abs(P.y + 20 - U.gy) < 30) { U.dash = .45; U.cd = 1.6; } if (U.dash > 0) { U.dash -= dt; sp *= 3.4; } }
      U.cd -= dt;
      U.x += sp * dt; if (U.x < U.min) { U.x = U.min; U.vx = Math.abs(U.vx); } if (U.x > U.max) { U.x = U.max; U.vx = -Math.abs(U.vx); }
      if (d.sp === 'hop') { if (U.y >= U.gy && U.cd <= 0) { U.vy = -300; U.cd = 1.3; } U.vy += 900 * dt; U.y = Math.min(U.gy, U.y + U.vy * dt); }
      if ((d.sp === 'shoot' || d.sp === 'throw') && U.cd <= 0 && near(U.x) && P.x < U.x + 40) { U.cd = 2.1 - .5 * D; U.vx = -Math.abs(U.vx); U.bul.push(d.sp === 'shoot' ? { x: U.x - 2, y: U.gy - 10, vx: -150 - 50 * D, vy: 0, g: 0, life: 2.5 } : { x: U.x, y: U.gy - 20, vx: -120 - 40 * D, vy: -260, g: 700, life: 2.5, rot: 0 }); beep(d.sp === 'shoot' ? 880 : 300, .06, 'square', .02, -200); }
      for (const b of U.bul) { b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; if (b.rot != null) b.rot += dt * 14; if (solidAt(b.x, b.y)) b.life = 0; if (b.life > 0 && hitCircle(b.x, b.y, 4)) { b.life = 0; die('trap'); } }
      U.bul = U.bul.filter(b => b.life > 0);
      if (run && overlapP(U.x, U.y - 16, 14, 16)) {
        if (P.vy > 40 && P.y + P.h - (U.y - 16) < 9) { U.dead = true; U.dt = 0; P.vy = -300; P.bounced = true; SFX.stomp ? SFX.stomp() : beep(200, .1, 'square', .03); burst(U.x + 7, U.y - 8, [sk()[0], '#ffffff'], 10, 90, 2); S.score += 50; }
        else die('enemy');
      }
    } else if (U.a === 'swing') {
      U.ang = Math.sin(U.t * U.w) * U.amp; const bx = U.px + Math.sin(U.ang) * U.len, by = U.py + Math.cos(U.ang) * U.len; U.bx = bx; U.by = by;
      if (hitCircle(bx, by, 9)) die('trap');
    } else if (U.a === 'saw') {
      U.x += U.vx * dt; if (U.x < U.x0) { U.x = U.x0; U.vx = Math.abs(U.vx); } if (U.x > U.x1) { U.x = U.x1; U.vx = -Math.abs(U.vx); }
      if (hitCircle(U.x, U.gy - 2, 9)) die('trap');
      if (near(U.x) && Math.random() < .4) parts.push({ x: U.x - Math.sign(U.vx) * 8, y: U.gy - 2, vx: -U.vx * .5 + (Math.random() - .5) * 40, vy: -60 - Math.random() * 60, life: .35, max: .35, col: sk()[1], size: 1, g: 400 });
    } else if (U.a === 'meteor') {
      if (near(U.x0) && P.x > U.x0 - 200 && P.x < U.x1 + 40 && U.t > U.per) { U.t = 0; const tx = U.x0 + Math.random() * (U.x1 - U.x0); U.list.push({ tx, x: tx + 110, y: U.gy - 230, k: 0 }); }
      for (const o of U.list) { o.k += dt / .85; o.x = o.tx + 110 * (1 - o.k); o.y = U.gy - 230 * (1 - o.k) - 6; if (hitCircle(o.x, o.y, 7)) die('trap'); if (o.k >= 1) { o.dead = true; burst(o.tx, U.gy - 2, [sk()[0], sk()[1], '#ffffff'], 9, 90, 2); if (Math.abs(o.tx - P.x) < VW) beep(140, .08, 'square', .02, -60); } }
      U.list = U.list.filter(o => !o.dead);
    }
  }
}
// --- drawing (each obstacle has its own sprite)
function drawUniq(cx, cy, lights) {
  const K = '#1a1423', t = tFloor; const R_ = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
  const circ = (x, y, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(Math.round(x), Math.round(y), r, 0, 7); ctx.fill(); };
  const glow = (x, y, r, c, i = .6) => { if (Number.isFinite(x) && Number.isFinite(y)) lights.push({ x, y, r, i, c, a: .3 }); };
  for (const U of L.E.uniq) {
    const id = U.id;
    if (U.a === 'roll') {
      const sx = U.x1 - cx, gy = U.gy - cy; if (sx < -300 || U.x0 - cx > VW + 60) continue;
      // spawner
      if (id === 'boulder') { R_(sx - 4, gy - 30, 22, 30, K); R_(sx - 2, gy - 28, 18, 28, '#2a1210'); R_(sx, gy - 6, 14, 2, '#ff6a1a'); glow(sx + 7, gy - 8, 20, '#ff6a1a'); }
      else if (id === 'penguin') { circ(sx + 10, gy, 18, K); circ(sx + 10, gy, 16, '#eef8ff'); R_(sx + 4, gy - 10, 12, 10, '#3d5a82'); R_(sx - 4, gy - 9, 30, 1, '#b6dcf5'); }
      else if (id === 'unicorn') { circ(sx + 6, gy - 10, 12, '#ffffff'); circ(sx + 16, gy - 8, 10, '#ffffff'); circ(sx - 4, gy - 6, 8, '#ffffff'); }
      else if (id === 'gumball') { R_(sx - 2, gy - 34, 20, 34, K); circ(sx + 8, gy - 26, 10, K); circ(sx + 8, gy - 26, 8, '#bfe8ff'); R_(sx, gy - 16, 16, 16, '#e63946'); R_(sx + 6, gy - 8, 4, 4, K); }
      else { R_(sx - 2, gy - 22, 18, 22, K); R_(sx, gy - 20, 14, 20, mixc(sk()[2], '#000000', .3)); }
      for (const o of U.list) {
        const x = Math.round(o.x - cx), y = Math.round(U.gy - o.r + o.y - cy), r = Math.round(o.r);
        ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(x - r, gy - 2, r * 2, 2);
        if (id === 'penguin') { ctx.save(); ctx.translate(x, y + 2); R_(-10, -5, 20, 11, K); R_(-9, -4, 18, 9, '#1c2433'); R_(-7, -1, 14, 5, '#ffffff'); R_(-12, -3, 3, 3, '#ff9a1c'); R_(-8, -3, 2, 2, '#ffffff'); R_(-7, -2, 1, 1, K); R_(8, 2, 4, 3, '#ff9a1c'); ctx.restore(); continue; }
        if (id === 'unicorn') { ctx.save(); ctx.translate(x, y); R_(-9, -5, 20, 12, K); R_(-8, -4, 18, 10, '#ffffff'); R_(-12, -10, 8, 9, K); R_(-11, -9, 6, 7, '#ffffff'); R_(-14, -15, 2, 6, '#ffd23f'); const l = Math.floor(t * 12) % 2; R_(-6, 6, 3, 4 + l, '#ffffff'); R_(6, 6, 3, 5 - l, '#ffffff'); RAINBOW.forEach((c, i) => R_(-4 + i * 3, -7, 3, 3, c)); R_(10, -3, 4, 2, '#ff8fc7'); R_(-10, -7, 2, 2, K); ctx.restore(); glow(x, y, 30, '#ffffff'); continue; }
        ctx.save(); ctx.translate(x, y); ctx.rotate(o.rot);
        if (id === 'boulder') { circ(0, 0, r + 1, K); circ(0, 0, r, '#5a3a30'); R_(-r + 2, -1, r * 2 - 4, 2, '#ff8a1e'); R_(-1, -r + 2, 2, r - 2, '#ff8a1e'); R_(-3, -r + 2, 4, 2, '#8a6a58'); }
        else if (id === 'thornBall') { for (let k = 0; k < 8; k++) { const an = k * .785; R_(Math.cos(an) * (r + 2) - 1, Math.sin(an) * (r + 2) - 1, 3, 3, '#e4ff9e'); } circ(0, 0, r, K); circ(0, 0, r - 1, '#4d7a1f'); R_(-3, -3, 6, 2, '#8fd64a'); }
        else if (id === 'snowball') { circ(0, 0, r + 1, K); circ(0, 0, r, '#ffffff'); R_(-r / 2, -r / 2, Math.max(2, r / 2), 2, '#bfe0ff'); R_(1, 2, 2, 2, '#bfe0ff'); }
        else if (id === 'tumble') { ctx.strokeStyle = '#7a4a24'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.stroke(); ctx.strokeStyle = '#c98d4a'; ctx.beginPath(); ctx.moveTo(-r, 0); ctx.lineTo(r, 0); ctx.moveTo(0, -r); ctx.lineTo(0, r); ctx.moveTo(-4, -4); ctx.lineTo(4, 4); ctx.stroke(); }
        else if (id === 'gumball') { circ(0, 0, r + 1, K); circ(0, 0, r, RAINBOW[(Math.floor(o.x / 40)) % 5]); R_(-3, -4, 3, 2, '#ffffff'); }
        ctx.restore();
      }
    } else if (U.a === 'arc') {
      const ax = U.ax - cx; if (ax < -60 || ax > VW + 200) continue;
      if (U.st !== 'fly') { const px = (U.dir > 0 ? U.ax : U.bx) - cx, gy = U.gy - cy; if (U.t > U.per - .4) { R_(px - 6, gy - 2, 12, 2, sk()[1]); } continue; }
      const x = Math.round(U.x - cx), y = Math.round(U.y - cy), f = U.dir * (U.t / U.fly < .5 ? 1 : 1);
      ctx.save(); ctx.translate(x, y); if (f < 0) ctx.scale(-1, 1);
      if (id === 'fireArc') { for (let k = 1; k < 5; k++) R_(-4 - k * 4, -3 + k, 5, 6 - k, k < 3 ? '#ffd23f' : '#ff6a1a'); circ(0, 0, 8, K); circ(0, 0, 7, '#ff6a1a'); circ(1, -1, 4, '#ffd23f'); R_(2, -3, 2, 2, K); glow(x, y, 34, '#ff6a1a', .8); }
      else if (id === 'shark') { R_(-12, -5, 24, 10, K); R_(-11, -4, 22, 8, '#6d8aa8'); R_(-11, 1, 20, 3, '#dfeaf2'); R_(-3, -10, 6, 6, K); R_(-2, -9, 4, 5, '#6d8aa8'); R_(-15, -6, 4, 12, '#6d8aa8'); R_(5, -2, 2, 2, K); for (let k = 0; k < 3; k++) R_(6 + k * 2, 2, 1, 2, '#ffffff'); }
      else { for (let k = 3; k >= 0; k--) { circ(-k * 6, k * 2, 6 - k * .5, K); circ(-k * 6, k * 2, 5 - k * .5, k % 2 ? '#c98d4a' : '#e0a860'); } R_(3, -4, 4, 8, K); R_(4, -2, 3, 1, '#ffffff'); R_(4, 1, 3, 1, '#ffffff'); }
      ctx.restore();
    } else if (U.a === 'pillar') {
      const x = Math.round(U.x - cx), gy = Math.round(U.gy - cy), top = Math.round(U.top - cy); if (x < -60 || x > VW + 60) continue;
      const col = { lavaFall: ['#ff6a1a', '#ffd23f'], acidFall: ['#8fd64a', '#e4ff9e'], sunBeam: ['#ffe066', '#fffbe0'], syrup: ['#ff5fa8', '#ffc2e0'], ufo: ['#7dffb0', '#e0fff0'], curse: ['#8f6bd6', '#e0d0ff'] }[id];
      if (id === 'ufo') { const ux = x + U.w / 2; R_(ux - 18, top + 2, 36, 7, K); R_(ux - 17, top + 3, 34, 5, '#9aa3b5'); R_(ux - 8, top - 4, 16, 7, K); R_(ux - 7, top - 3, 14, 6, '#7dffb0'); for (let k = 0; k < 4; k++) R_(ux - 14 + k * 9, top + 5, 3, 2, Math.floor(t * 6 + k) % 2 ? '#ffd23f' : '#ff595e'); }
      else if (id === 'sunBeam') { R_(x - 4, top, U.w + 8, 6, mixc(sk()[2], '#000000', .2)); R_(x, top + 2, U.w, 3, '#ffe066'); }
      else { R_(x - 3, top, U.w + 6, 8, K); R_(x - 2, top + 1, U.w + 4, 6, mixc(sk()[2], '#000000', .1)); R_(x + 2, top + 6, U.w - 4, 2, col[0]); }
      if (U.st === 1) { ctx.globalAlpha = .35 + .25 * Math.sin(t * 30); R_(x + U.w / 2 - 1, top + 8, 2, gy - top - 8, col[1]); ctx.globalAlpha = 1; R_(x, gy - 2, U.w, 2, col[0]); }
      if (U.st === 2) {
        if (id === 'ufo' || id === 'sunBeam') { ctx.globalAlpha = .55; ctx.fillStyle = col[0]; ctx.beginPath(); ctx.moveTo(x + U.w / 2 - 4, top + 8); ctx.lineTo(x + U.w / 2 + 4, top + 8); ctx.lineTo(x + U.w + 4, gy); ctx.lineTo(x - 4, gy); ctx.fill(); ctx.globalAlpha = .8; R_(x + U.w / 2 - 2, top + 8, 4, gy - top - 8, col[1]); ctx.globalAlpha = 1; }
        else { R_(x, top + 8, U.w, gy - top - 8, col[0]); for (let yy = top + 8; yy < gy; yy += 6) R_(x + 2 + ((yy / 6 + Math.floor(t * 12)) % 3) * 4, yy, 3, 4, col[1]); R_(x - 3, gy - 4, U.w + 6, 4, col[1]); if (id === 'curse') for (let yy = top + 20; yy < gy - 10; yy += 26) { R_(x + U.w / 2 - 3, yy, 6, 5, '#ffffff'); R_(x + U.w / 2 - 2, yy + 1, 1, 2, K); R_(x + U.w / 2 + 1, yy + 1, 1, 2, K); } }
        glow(x + U.w / 2, (top + gy) / 2, 70, col[0], .7);
      }
    } else if (U.a === 'beam') {
      const x0 = Math.round(U.x0 - cx), x1 = Math.round(U.x1 - cx), y = Math.round(U.y - cy), gy = y + (U.high ? 31 : 7); if (x1 < -20 || x0 > VW + 20) continue;
      const col = { eel: ['#ffe066', '#ffffff'], laser: ['#ff2e4d', '#ffd0d8'], alienLaser: ['#7dff6b', '#e8ffe0'], prism: [RAINBOW[Math.floor(t * 8) % 5], '#ffffff'] }[id];
      for (const px of [x0, x1]) {
        if (id === 'eel') { R_(px - 5, y - 6, 10, gy - y + 6, K); R_(px - 4, y - 5, 8, gy - y + 5, '#2e6b5a'); R_(px - 4, y - 5, 8, 3, '#4ca88a'); R_(px + (px === x0 ? 1 : -3), y - 3, 2, 2, '#ffe066'); }
        else { R_(px - 4, y - 5, 8, gy - y + 5, K); R_(px - 3, y - 4, 6, gy - y + 4, '#5a6070'); R_(px - 2, y - 2, 4, 4, U.st ? col[0] : '#2a2e38'); }
      }
      if (U.st === 1) { for (let xx = x0 + 6; xx < x1 - 4; xx += 6) R_(xx, y, 2, 1, col[0]); }
      if (U.st === 2) { if (id === 'eel') { ctx.strokeStyle = col[0]; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x0 + 4, y); for (let xx = x0 + 4; xx < x1 - 4; xx += 6) ctx.lineTo(xx + 3, y + (Math.random() < .5 ? -3 : 3)); ctx.lineTo(x1 - 4, y); ctx.stroke(); } else if (id === 'prism') { RAINBOW.forEach((c, i) => R_(x0 + 4, y - 2 + i, x1 - x0 - 8, 1, c)); } else { R_(x0 + 4, y - 2, x1 - x0 - 8, 4, col[0]); R_(x0 + 4, y - 1, x1 - x0 - 8, 2, col[1]); } glow((x0 + x1) / 2, y, 60, col[0], .7); }
    } else if (U.a === 'popup') {
      U.spots.forEach((sx0, i) => {
        const x = Math.round(sx0 - cx), gy = Math.round(U.gy - cy), st = U.st ? U.st[i] : 0; if (x < -20 || x > VW + 20) return;
        const up = st === 2 ? 1 : st === 1 ? .25 : 0, hh = Math.round(17 * up), sh = st === 1 ? Math.round(Math.sin(t * 50)) : 0;
        if (id === 'magmaPop') { R_(x + 2, gy - 1, 10, 1, st ? '#ff6a1a' : '#3a1814'); if (hh) { for (let k = 0; k < hh; k += 2) R_(x + 3 + (k % 4 ? 1 : 0) + sh, gy - k - 2, 8 - Math.floor(k / 3), 2, k < hh / 2 ? '#ff6a1a' : '#ffd23f'); glow(x + 7, gy - 10, 30, '#ff6a1a'); } }
        else if (id === 'clam') { const o = st === 2 ? 6 : st === 1 ? 2 : 0; R_(x - 1, gy - 7 - o, 16, 6, K); R_(x, gy - 6 - o, 14, 4, '#c97fbf'); R_(x - 1, gy - 5, 16, 5, K); R_(x, gy - 4, 14, 4, '#a35b9a'); if (o) { for (let k = 0; k < 4; k++) R_(x + 1 + k * 3, gy - 5 - o + 4, 2, 2, '#ffffff'); R_(x + 5, gy - 4 - o / 2, 4, 3, '#ffd0f0'); } }
        else if (id === 'snapPlant') { if (hh || st === 1) { const top = gy - 4 - hh; R_(x + 6, top + 6, 2, gy - top - 6, '#2e5a12'); R_(x + 1 + sh, top - 4, 12, 10, K); R_(x + 2 + sh, top - 3, 10, 8, '#c0392b'); R_(x + 2 + sh, top + 1, 10, 1, '#ffffff'); R_(x + 4 + sh, top - 2, 2, 2, '#ffffff'); R_(x + 9 + sh, top - 1, 2, 2, '#ffffff'); } R_(x + 1, gy - 3, 12, 3, '#4d7a1f'); }
        else if (id === 'iceSpike') { if (st === 1) R_(x + 2, gy - 1, 10, 1, '#dff3ff'); if (hh) { ctx.fillStyle = K; ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x + 7, gy - hh - 1); ctx.lineTo(x + 14, gy); ctx.fill(); ctx.fillStyle = '#bfe8ff'; ctx.beginPath(); ctx.moveTo(x + 2, gy); ctx.lineTo(x + 7, gy - hh + 1); ctx.lineTo(x + 12, gy); ctx.fill(); R_(x + 6, gy - hh + 4, 1, hh - 6, '#ffffff'); } }
        else if (id === 'ghostHand') { if (hh || st === 1) { const top = gy - Math.max(3, hh); R_(x + 3 + sh, top, 8, gy - top, '#cbb8ff'); for (let k = 0; k < 4; k++) R_(x + 2 + k * 3 + sh, top - 4 - (k % 2), 2, 5, '#cbb8ff'); R_(x + 3, gy - 2, 8, 2, '#8f6bd6'); glow(x + 7, top, 24, '#8f6bd6'); } else R_(x + 3, gy - 1, 8, 1, '#4a3b6e'); }
        else { if (hh) { ctx.save(); ctx.translate(x + 7, gy - hh + 4); ctx.rotate(t * 6); ctx.fillStyle = K; ctx.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 3 : 8, an = k * .628; ctx.lineTo(Math.cos(an) * r, Math.sin(an) * r); } ctx.fill(); ctx.fillStyle = RAINBOW[i % 5]; ctx.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 2 : 6, an = k * .628; ctx.lineTo(Math.cos(an) * r, Math.sin(an) * r); } ctx.fill(); ctx.restore(); glow(x + 7, gy - hh, 26, '#ffd23f'); } else R_(x + 3, gy - 1, 8, 1, st ? '#ffd23f' : '#7b6cff'); }
      });
    } else if (U.a === 'pull') {
      const x = Math.round(U.cx - cx), y = Math.round(U.cy - cy); if (x < -120 || x > VW + 120) continue;
      if (id === 'hole') { for (let k = 0; k < 3; k++) { ctx.strokeStyle = ['#c77dff', '#7b4bd6', '#3a1a6a'][k]; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y, 20 - k * 4, 7 - k * 2, t * (1 + k), 0, 7); ctx.stroke(); } circ(x, y, 9, '#000000'); glow(x, y, 50, '#c77dff'); }
      else if (id === 'magnet') { R_(x - 12, y - 10, 24, 20, K); R_(x - 11, y - 9, 8, 18, '#e63946'); R_(x + 3, y - 9, 8, 18, '#3a7bd5'); R_(x - 3, y - 9, 6, 8, '#c9d1da'); R_(x - 11, y + 5, 8, 4, '#ffffff'); R_(x + 3, y + 5, 8, 4, '#ffffff'); if (Math.floor(t * 10) % 2) R_(x - 6, y + 11, 12, 1, '#ffe066'); glow(x, y, 40, '#ffe066'); }
      else if (id === 'bog') { for (let k = 0; k < 5; k++) { const an = t * 2 + k * 1.26; circ(x + Math.cos(an) * 11, y + Math.sin(an) * 11, 4, '#4d7a1f'); } circ(x, y, 9, K); circ(x, y, 8, '#8fd64a'); R_(x - 3, y - 4, 3, 2, '#e4ff9e'); glow(x, y, 40, '#8fd64a'); }
      else { for (let k = 0; k < 4; k++) { ctx.strokeStyle = k % 2 ? '#bfe8ff' : '#47b4ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 6 + k * 5, t * 4 + k, t * 4 + k + 4.2); ctx.stroke(); } circ(x, y, 6, '#0b3a6e'); glow(x, y, 46, '#47b4ff'); }
    } else if (U.a === 'drop') {
      for (const o of U.list) {
        const x = Math.round(o.x - cx), y = Math.round(o.y - cy), y0 = Math.round(o.y0 - cy); if (x < -30 || x > VW + 30) continue;
        if (id === 'spider') { R_(x + 7, y0 - 4, 1, y - y0 + 4, '#dfe6e9'); if (o.st === 'gone') continue; R_(x + 2, y + 2, 12, 10, K); R_(x + 3, y + 3, 10, 8, '#22142a'); R_(x + 6, y + 5, 4, 3, '#e63946'); for (let k = 0; k < 3; k++) { R_(x - 1, y + 3 + k * 3, 3, 1, K); R_(x + 14, y + 3 + k * 3, 3, 1, K); } R_(x + 4, y + 9, 2, 2, '#ffffff'); R_(x + 10, y + 9, 2, 2, '#ffffff'); }
        else if (id === 'press') { R_(x - 4, y0 - 6, 24, 6, K); R_(x - 3, y0 - 5, 22, 4, '#6b7280'); R_(x + 5, y0, 6, y - y0, '#c9d1da'); R_(x + 6, y0, 2, y - y0, '#ffffff'); R_(x - 2, y, 20, 16, K); R_(x - 1, y + 1, 18, 14, '#4b525e'); for (let k = 0; k < 4; k++) R_(x + k * 5, y + 12, 3, 3, '#ffcc33'); }
        else { R_(x - 6, y0 - 4, 28, 5, '#ffffff'); R_(x - 6, y0 + 1, 28, 1, '#b6dcf5'); if (o.st === 'gone') continue; if (o.st === 'idle' && Math.random() < .03) parts.push({ x: o.x + Math.random() * 16, y: o.y0 + 14, vx: 0, vy: 40, life: .6, max: .6, col: '#ffffff', size: 1, g: 200 }); R_(x, y, 16, 15, K); R_(x + 1, y + 1, 14, 13, '#ffffff'); R_(x + 1, y + 9, 14, 5, '#dff3ff'); R_(x + 3, y + 3, 4, 2, '#eef8ff'); }
        if (o.st === 'idle' && P.x + P.w > o.x - 120 && P.x < o.x) { const gy = Math.round(U.gy - cy); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(x + 2, gy - 2, 12, 2); }
      }
    } else if (U.a === 'walk') {
      const x = Math.round(U.x - cx), y = Math.round(U.y - cy); if (x < -40 || x > VW + 40) continue;
      for (const b of U.bul) { const bx = Math.round(b.x - cx), by = Math.round(b.y - cy); if (b.rot != null) { ctx.save(); ctx.translate(bx, by); ctx.rotate(b.rot); R_(-5, -1, 10, 3, K); R_(-4, 0, 8, 1, '#ffffff'); R_(-6, -2, 3, 5, '#ffffff'); R_(3, -2, 3, 5, '#ffffff'); ctx.restore(); } else { R_(bx - 5, by - 1, 10, 3, '#ff2e4d'); R_(bx - 4, by, 8, 1, '#ffffff'); glow(bx, by, 18, '#ff2e4d'); } }
      if (U.dead) { if (U.dt < .4) { ctx.globalAlpha = 1 - U.dt / .4; R_(x, y - 5, 14, 5, sk()[0]); ctx.globalAlpha = 1; } continue; }
      const fl = U.vx > 0 ? -1 : 1, lg = Math.floor(t * 10) % 2;
      ctx.save(); ctx.translate(x + 7, y); ctx.scale(fl, 1);
      if (id === 'crab') { R_(-8, -9, 16, 8, K); R_(-7, -8, 14, 6, '#e63946'); R_(-11, -12, 5, 5, K); R_(-10, -11, 3, 3, '#ff7a6b'); R_(6, -12, 5, 5, K); R_(7, -11, 3, 3, '#ff7a6b'); R_(-4, -12, 2, 4, K); R_(2, -12, 2, 4, K); R_(-4, -13, 2, 2, '#ffffff'); R_(2, -13, 2, 2, '#ffffff'); for (let k = 0; k < 3; k++) R_(-7 + k * 5, -2, 2, 2 + (k + lg) % 2, K); }
      else if (id === 'yeti') { R_(-8, -20, 16, 20, K); R_(-7, -19, 14, 18, '#f4f8ff'); R_(-5, -16, 8, 6, '#7fa6c9'); R_(-4, -15, 2, 2, K); R_(0, -15, 2, 2, K); R_(-4, -11, 6, 1, '#ffffff'); R_(-10, -12, 3, 7, '#f4f8ff'); R_(-6, -1 + lg, 4, 1, K); R_(2, -1 - lg + 1, 4, 1, K); if (U.dash > 0) R_(6, -18, 4, 2, '#bfe8ff'); }
      else if (id === 'scorpion') { R_(-8, -6, 16, 6, K); R_(-7, -5, 14, 4, '#8a5a2a'); R_(-12, -7, 5, 4, '#8a5a2a'); R_(4, -14, 3, 9, K); R_(5, -13, 1, 7, '#b07a3a'); R_(1, -16, 6, 3, U.dash > 0 ? '#ff4d2e' : '#b07a3a'); R_(-6, -4, 2, 1, K); for (let k = 0; k < 3; k++) R_(-6 + k * 5, -1, 1, 1 + (k + lg) % 2, K); }
      else if (id === 'robot') { R_(-7, -18, 14, 16, K); R_(-6, -17, 12, 14, '#9aa3b5'); R_(-6, -13, 12, 4, '#2a2e38'); R_(-5, -12, 4, 2, '#ff2e4d'); R_(0, -22, 1, 4, K); R_(-1, -23, 3, 2, '#ff2e4d'); R_(-5, -2, 4, 2 + lg, K); R_(1, -2, 4, 3 - lg, K); R_(-9, -10, 3, 3, '#6b7280'); }
      else if (id === 'alien') { R_(-6, -14, 12, 14, K); R_(-5, -13, 10, 12, '#7dff6b'); R_(-3, -11, 6, 4, '#ffffff'); R_(-1, -10, 2, 2, K); R_(-4, -18, 1, 4, K); R_(3, -18, 1, 4, K); R_(-5, -19, 2, 2, '#ffd23f'); R_(3, -19, 2, 2, '#ffd23f'); R_(-2, -5, 4, 1, '#2a7a1e'); }
      else { R_(-5, -20, 10, 8, K); R_(-4, -19, 8, 6, '#f2efe4'); R_(-3, -17, 2, 2, K); R_(1, -17, 2, 2, K); R_(-1, -12, 2, 8, '#f2efe4'); for (let k = 0; k < 3; k++) R_(-4, -11 + k * 2, 8, 1, '#f2efe4'); R_(-4, -4, 2, 4 - lg, '#f2efe4'); R_(2, -4, 2, 3 + lg, '#f2efe4'); R_(-7, -11, 3, 1, '#f2efe4'); }
      ctx.restore();
    } else if (U.a === 'swing') {
      const px = Math.round(U.px - cx), py = Math.round(U.py - cy); if (px < -140 || px > VW + 140) continue;
      const bx = Math.round(U.bx - cx), by = Math.round(U.by - cy);
      const seg = 14; for (let k = 0; k <= seg; k++) { const lx = px + (bx - px) * k / seg, ly = py + (by - py) * k / seg; R_(lx - 1, ly - 1, 3, 3, id === 'cane' ? (k % 2 ? '#ffffff' : '#e63946') : id === 'starSwing' ? RAINBOW[k % 5] : '#6b6080'); }
      ctx.save(); ctx.translate(bx, by); ctx.rotate(-U.ang);
      if (id === 'cane') { circ(0, 0, 10, K); circ(0, 0, 9, '#ff5fa8'); for (let k = 0; k < 3; k++) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 3 + k * 3, t * 4 + k, t * 4 + k + 2); ctx.stroke(); } }
      else if (id === 'scythe') { ctx.fillStyle = K; ctx.beginPath(); ctx.arc(0, 2, 12, Math.PI, 0); ctx.lineTo(8, 2); ctx.arc(0, 4, 8, 0, Math.PI, true); ctx.fill(); ctx.fillStyle = '#c9d1da'; ctx.beginPath(); ctx.arc(0, 2, 11, Math.PI, 0); ctx.lineTo(8, 2); ctx.arc(0, 4, 9, 0, Math.PI, true); ctx.fill(); R_(-1, -4, 2, 8, '#3a2a20'); }
      else { ctx.rotate(t * 3); ctx.fillStyle = K; ctx.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 5 : 11, an = k * .628; ctx.lineTo(Math.cos(an) * r, Math.sin(an) * r); } ctx.fill(); ctx.fillStyle = '#ffd23f'; ctx.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 4 : 9, an = k * .628; ctx.lineTo(Math.cos(an) * r, Math.sin(an) * r); } ctx.fill(); }
      ctx.restore(); glow(bx, by, 30, sk()[0]);
      R_(px - 3, py - 3, 6, 6, K); R_(px - 2, py - 2, 4, 4, '#c9d1da');
    } else if (U.a === 'saw') {
      const x = Math.round(U.x - cx), gy = Math.round(U.gy - cy), x0 = Math.round(U.x0 - cx), x1 = Math.round(U.x1 - cx); if (x1 < -30 || x0 > VW + 30) continue;
      R_(x0 - 4, gy - 1, x1 - x0 + 8, 2, K);
      ctx.save(); ctx.beginPath(); ctx.rect(x - 14, gy - 16, 28, 15); ctx.clip(); ctx.translate(x, gy - 2); ctx.rotate(U.x / 6);
      if (id === 'cookieSaw') { circ(0, 0, 11, K); circ(0, 0, 10, '#c98d4a'); for (let k = 0; k < 5; k++) R_(Math.cos(k * 1.3) * 5 - 1, Math.sin(k * 1.3) * 5 - 1, 3, 3, '#4a2a14'); for (let k = 0; k < 12; k++) { const an = k * .52; R_(Math.cos(an) * 11 - 1, Math.sin(an) * 11 - 1, 2, 2, '#ffe0a0'); } }
      else if (id === 'sandSaw') { ctx.fillStyle = K; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 12, k * 2.09, k * 2.09 + 1.2); ctx.fill(); } ctx.fillStyle = '#ffe0a0'; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 10, k * 2.09 + .1, k * 2.09 + 1.1); ctx.fill(); } circ(0, 0, 3, '#6e4422'); }
      else { ctx.fillStyle = K; ctx.beginPath(); for (let k = 0; k < 16; k++) { const r = k % 2 ? 9 : 12, an = k * .393; ctx.lineTo(Math.cos(an) * r, Math.sin(an) * r); } ctx.fill(); ctx.fillStyle = '#c9d1da'; ctx.beginPath(); for (let k = 0; k < 16; k++) { const r = k % 2 ? 8 : 11, an = k * .393; ctx.lineTo(Math.cos(an) * r, Math.sin(an) * r); } ctx.fill(); circ(0, 0, 3, '#4b525e'); }
      ctx.restore();
    } else if (U.a === 'meteor') {
      for (const o of U.list) {
        const tx = Math.round(o.tx - cx), gy = Math.round(U.gy - cy), x = Math.round(o.x - cx), y = Math.round(o.y - cy);
        const w = 6 + Math.round(8 * o.k); R_(tx - w / 2, gy - 2, w, 2, Math.floor(t * 12) % 2 ? '#ff4d2e' : 'rgba(0,0,0,.35)');
        if (id === 'bats') { const fl = Math.floor(t * 14) % 2; R_(x - 3, y - 3, 6, 6, K); R_(x - 9, y - 3 - fl * 2, 6, 3, K); R_(x + 3, y - 3 - fl * 2, 6, 3, K); R_(x - 2, y - 1, 1, 1, '#ff4d2e'); R_(x + 1, y - 1, 1, 1, '#ff4d2e'); continue; }
        const col = { volcBomb: ['#3a2a20', '#ff6a1a'], candyRain: [RAINBOW[Math.floor(o.tx) % 5], '#ffffff'], meteor: ['#8a8fa8', '#9ad1ff'], starRain: ['#ffd23f', '#ffffff'] }[id];
        for (let k = 1; k < 6; k++) R_(x + k * 4 - 2, y - k * 8 - 2, 4, 4, col[1]);
        if (id === 'candyRain') { R_(x - 6, y - 2, 3, 4, col[1]); R_(x + 4, y - 2, 3, 4, col[1]); circ(x, y, 5, K); circ(x, y, 4, col[0]); }
        else if (id === 'starRain') { ctx.save(); ctx.translate(x, y); ctx.rotate(t * 8); ctx.fillStyle = col[0]; ctx.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 3 : 7, an = k * .628; ctx.lineTo(Math.cos(an) * r, Math.sin(an) * r); } ctx.fill(); ctx.restore(); }
        else { circ(x, y, 7, K); circ(x, y, 6, col[0]); R_(x - 3, y - 3, 3, 2, col[1]); }
        glow(x, y, 30, col[1]);
      }
    }
  }
}

// ------------------------------------------------------------------ per-floor theme elements
// each theme unlocks one new element per floor; index 0 is the theme's signature gadget
const ELIST = [
  ['geyser', 'shooter', 'bar', 'leaper', 'sinker', 'vent', 'dropper', 'chaser', 'vmover'],
  ['bubble', 'leaper', 'sinker', 'wind', 'bar', 'shooter', 'chaser', 'bumper', 'vent', 'vmover'],
  ['vine', 'leaper', 'sinker', 'vent', 'dropper', 'shooter', 'chaser', 'bar', 'fallplat', 'wind'],
  ['sled', 'dropper', 'sinker', 'wind', 'fallplat', 'shooter', 'chaser', 'bar', 'bumper', 'vent'],
  ['tornado', 'wind', 'fallplat', 'leaper', 'shooter', 'dropper', 'chaser', 'sinker', 'bar', 'vent'],
  ['jelly', 'bumper', 'shooter', 'bar', 'fallplat', 'leaper', 'dropper', 'toggle', 'wind', 'chaser'],
  ['conveyor', 'vent', 'shooter', 'bar', 'toggle', 'vmover', 'chaser', 'dropper', 'wind', 'fallplat'],
  ['jet', 'toggle', 'dropper', 'shooter', 'bar', 'chaser', 'wind', 'bumper', 'vmover', 'leaper'],
  ['portal', 'chaser', 'toggle', 'fallplat', 'shooter', 'bar', 'dropper', 'leaper', 'wind', 'sinker'],
  ['rail', 'bumper', 'toggle', 'wind', 'shooter', 'bar', 'leaper', 'dropper', 'chaser'],
  [],
];
const ENGINES = ['shooter', 'bar', 'dropper', 'leaper', 'sinker', 'fallplat', 'vmover', 'wind', 'vent', 'toggle', 'bumper', 'chaser'];
const ENAME = {
  lava: { shooter: '불꽃 석상', bar: '회전 불막대', leaper: '용암 방울', sinker: '가라앉는 바위', vent: '불기둥 구멍', dropper: '떨어지는 바위', chaser: '불박쥐', vmover: '돌 승강기' },
  ocean: { leaper: '뛰어오르는 물고기', sinker: '가라앉는 나무판', wind: '거센 물살', bar: '성게 사슬', shooter: '복어 대포', chaser: '해파리', bumper: '말미잘 범퍼', vent: '뜨거운 물기둥', vmover: '거품 승강기' },
  poison: { leaper: '독개구리', sinker: '가라앉는 연잎', vent: '독가스 구멍', dropper: '떨어지는 독방울', shooter: '포자 버섯', chaser: '독벌', bar: '가시 덩굴 막대', fallplat: '썩은 통나무', wind: '늪 바람' },
  snow: { dropper: '고드름', sinker: '떠다니는 얼음판', wind: '눈보라', fallplat: '부서지는 얼음 블록', shooter: '눈덩이 눈사람', chaser: '눈 정령', bar: '회전 고드름', bumper: '눈더미 범퍼', vent: '서리 분수' },
  desert: { wind: '모래바람', fallplat: '무너지는 모래 블록', leaper: '모래 벌레', shooter: '가시 선인장', dropper: '떨어지는 돌덩이', chaser: '독수리', sinker: '모래 늪 발판', bar: '회전 칼날', vent: '모래 분수' },
  candy: { bumper: '젤리빈 범퍼', shooter: '껌볼 대포', bar: '막대사탕 회전봉', fallplat: '부서지는 쿠키', leaper: '초콜릿 방울', dropper: '떨어지는 사탕', toggle: '깜빡 설탕 블록', wind: '솜사탕 바람', chaser: '사탕 벌' },
  factory: { vent: '증기 구멍', shooter: '레이저 포탑', bar: '회전 톱날', toggle: '온오프 블록', vmover: '화물 승강기', chaser: '감시 드론', dropper: '떨어지는 상자', wind: '대형 환풍기', fallplat: '떨어지는 철판' },
  space: { toggle: '깜빡 에너지 블록', dropper: '운석', shooter: '플라즈마 포탑', bar: '공전 소행성', chaser: '꼬마 UFO', wind: '태양풍', bumper: '별 범퍼', vmover: '부유 발판', leaper: '플라즈마 방울' },
  shadow: { chaser: '유령', toggle: '빛과 어둠 블록', fallplat: '사라지는 그림자 발판', shooter: '도깨비불 등잔', bar: '해골 사슬', dropper: '떨어지는 샹들리에', leaper: '그림자 손', wind: '저주 바람', sinker: '가라앉는 관' },
  rainbow: { bumper: '별 범퍼', toggle: '무지개 블록', wind: '산들바람', shooter: '프리즘 레이저', bar: '별 고리', leaper: '무지개 물고기', dropper: '별똥별', chaser: '구름 요정' },
  final: {},
};
const SKIN = {
  lava: ['#ff6a1a', '#ffd23f', '#8a1d0e'], ocean: ['#47b4ff', '#bfe8ff', '#0b3a6e'], poison: ['#8fd64a', '#e4ff9e', '#2e5a12'],
  snow: ['#9ad1ff', '#ffffff', '#3d5a82'], desert: ['#d9772b', '#ffe0a0', '#6e4422'], candy: ['#ff5fa8', '#fff0f8', '#a3306a'],
  factory: ['#ffcc33', '#fff3b0', '#4b525e'], space: ['#c77dff', '#f0d8ff', '#3a1a6a'], shadow: ['#8f6bd6', '#d9c8ff', '#25123d'],
  rainbow: ['#ff595e', '#ffffff', '#3b2fa0'], final: ['#ffd23f', '#fff3b0', '#6b4a0a'],
};
const sk = () => SKIN[L.th.key];
const dif = () => Math.min(1, (L.f - 1) / 98);
const togPer = () => 2.0 - .5 * dif();
const RAINBOW = ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93'];
function elemName(th, k) { return (ENAME[th.key] && ENAME[th.key][k]) || ENAME.lava[k] || ENAME.factory[k] || ENAME.space[k] || k; }
let togState = 0, togT = 0;
function hitP(x, y, w, h) { return P.mode === 'run' && overlapP(x, y, w, h); }
function hitCircle(cx, cy, r) { const nx = Math.max(P.x + 1, Math.min(cx, P.x + P.w - 1)), ny = Math.max(P.y + 2, Math.min(cy, P.y + P.h - 1)); return P.mode === 'run' && (nx - cx) ** 2 + (ny - cy) ** 2 < r * r; }
function elemsUpdate(dt) {
  const E = L.E, run = P.mode === 'run', onScreen = x => x > cam.x - 80 && x < cam.x + VW + 80;
  // shooters fire toward the player side (left)
  for (const s of E.shooters) {
    s.t += dt;
    if (onScreen(s.x) && s.t > s.per) { s.t = 0; s.bul.push({ x: s.x - 4, y: s.my, life: 3 }); s.flash = .15; if (Math.abs(s.x - P.x) < VW) beep(320, .08, 'square', .025, -120); }
    if (s.flash > 0) s.flash -= dt;
    for (const b of s.bul) { b.x -= s.spd * dt; b.life -= dt; if (solidAt(b.x, b.y)) b.life = 0; if (b.life > 0 && hitCircle(b.x, b.y, 5)) { b.life = 0; die('trap'); } }
    s.bul = s.bul.filter(b => b.life > 0);
  }
  // rotating bars
  for (const b of E.bars) { b.a += b.w * dt; for (let i = 1; i <= b.n; i++) { const r = i * 11 + 2; if (hitCircle(b.px + Math.cos(b.a) * r, b.py + Math.sin(b.a) * r, 5)) die('trap'); } }
  // droppers
  for (const d of E.droppers) {
    d.t += dt;
    if (onScreen(d.x) && d.t > d.per) { d.t = 0; d.rocks.push({ y: d.top, vy: 0 }); }
    for (const r of d.rocks) { r.vy += 900 * dt; r.y += r.vy * dt; if (hitP(d.x, r.y, 12, 12)) die('trap'); if (r.y + 12 >= d.gy) { r.dead = true; burst(d.x + 6, d.gy - 2, [sk()[0], sk()[1]], 6, 60, 2); } }
    d.rocks = d.rocks.filter(r => !r.dead);
  }
  // leapers jump from the liquid
  for (const l of E.leapers) {
    l.t += dt;
    if (l.y == null && l.t > l.per) { l.t = 0; l.y = liquidY + 8; l.vy = -Math.sqrt(2 * 700 * Math.max(40, liquidY + 8 - l.apex)); if (onScreen(l.x)) beep(500, .1, 'sine', .02, 300); }
    if (l.y != null) { l.vy += 700 * dt; l.y += l.vy * dt; if (hitCircle(l.x, l.y, 7)) die('trap'); if (l.vy > 0 && l.y > liquidY + 10) { l.y = null; burst(l.x, liquidY, [L.th.liquid[1], L.th.liquid[2]], 6, 50, 2); } }
  }
  // wind zones push back
  for (const w of E.winds) {
    if (run && P.x + P.w > w.x0 && P.x < w.x1) { const nx = P.x - w.spd * dt; if (!boxHit(nx, P.y, P.w, P.h)) P.x = nx; }
    if (onScreen(w.x0) || onScreen(w.x1)) if (Math.random() < dt * 30) parts.push({ x: Math.min(w.x1, cam.x + VW), y: w.y0 + Math.random() * (w.y1 - w.y0), vx: -w.spd * 5 - Math.random() * 80, vy: (Math.random() - .5) * 10, life: .8, max: .8, col: Math.random() < .5 ? sk()[1] : sk()[0], size: 1, g: 0, streak: 1 });
  }
  // vents
  for (const v of E.vents) {
    const vp = 2.4 - .5 * dif(), c = (tFloor + v.ph) % vp; v.st = c < vp - 1.3 ? 0 : c < vp - .9 ? 1 : 2;
    if (v.st === 2 && hitP(v.x + 2, v.gy - 56, 12, 56)) die('trap');
    if (v.st === 1 && Math.random() < .4) parts.push({ x: v.x + 4 + Math.random() * 8, y: v.gy - 2, vx: 0, vy: -40, life: .3, max: .3, col: sk()[1], size: 1, g: 0 });
  }
  // toggle blocks swap every 1.6s (never closing on the player)
  togT += dt;
  if (E.toggles && togT > togPer()) {
    const nextSolid = togState ? 18 : 19;
    let blocked = false;
    const x0 = Math.floor(P.x / T), x1 = Math.floor((P.x + P.w) / T), y0 = Math.floor(P.y / T), y1 = Math.floor((P.y + P.h) / T);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (L.get(tx, ty) === nextSolid) blocked = true;
    if (!blocked) { togT = 0; togState ^= 1; SOLID[18] = togState ? 0 : 1; SOLID[19] = togState ? 1 : 0; if (E.toggles) beep(togState ? 660 : 520, .05, 'square', .015); }
  }
  // bumpers
  for (const b of E.bumpers) { if (b.sq > 0) b.sq -= dt; if (b.cd > 0) b.cd -= dt; if (run && !(b.cd > 0) && hitCircle(b.x, b.y, 11)) { b.cd = .3; P.vy = -500; P.vx = Math.max(P.vx, 150); P.ground = false; P.bounced = true; P.launched = false; b.sq = .25; SFX.jelly(); burst(b.x, b.y - 8, [sk()[0], sk()[1]], 8, 80, 2); } }
}
// special movers: sinkers and falling platforms
function elemMover(m, dt, on) {
  let nx = m.x, ny = m.y;
  if (m.kind === 'sink') { ny = on ? m.y + (24 + 20 * dif()) * dt : Math.max(m.y0, m.y - 18 * dt); }
  else if (m.kind === 'lift') { m.t = ((m.t ?? m.ph) + dt) % 5.6; const c = m.t; const k = c < 1.4 ? 0 : c < 2.8 ? (1 - Math.cos((c - 1.4) / 1.4 * Math.PI)) / 2 : c < 4.2 ? 1 : (1 + Math.cos((c - 4.2) / 1.4 * Math.PI)) / 2; ny = m.y0 - k * m.ay; }
  else if (m.kind === 'fall') {
    if (m.st === 'idle' && on) { m.st = 'shake'; m.t = 0; SFX.crumble(); }
    else if (m.st === 'shake') { m.t += dt; nx = m.x0 + (Math.random() - .5) * 2; if (m.t > .5 - .25 * dif()) { m.st = 'fall'; m.vy = 0; nx = m.x0; } }
    else if (m.st === 'fall') { m.vy += 900 * dt; ny = m.y + m.vy * dt; if (ny > R * T + 40) { m.st = 'gone'; m.t = 0; } }
    else if (m.st === 'gone') { m.t += dt; ny = R * T + 60; if (m.t > 2.6) { m.st = 'idle'; ny = m.y0; } }
  }
  m.dx = nx - m.x; m.dy = ny - m.y; m.x = nx; m.y = ny;
}
function chaseUpdate(e, dt) {
  const dx = P.x - e.x, dy = P.y - 4 - e.y, d = Math.hypot(dx, dy);
  if (!e.awake && d < 230) e.awake = true;
  if (e.awake && P.mode !== 'dead') { e.x += dx / (d || 1) * e.spd * dt; e.y += dy / (d || 1) * e.spd * dt + Math.sin(e.t * 4) * 12 * dt; e.face = dx > 0 ? 1 : -1; }
  else e.y = e.y0 + Math.sin(e.t * 2) * 6;
}
// --- drawing
function drawElems(cx, cy, lights) {
  const E = L.E, [c0, c1, c2] = sk(), K = '#1a1423', t = tFloor, key = L.th.key;
  const rc = i => key === 'rainbow' ? RAINBOW[(i + Math.floor(t * 4)) % 5] : c0;
  for (const s of E.shooters) {
    const x = Math.round(s.x - cx), y = Math.round(s.y - cy);
    if (x < -40 || x > VW + 40) continue;
    const st = mixc(c2, '#ffffff', .35), my = s.my - s.y + y;
    ctx.fillStyle = K; ctx.fillRect(x - 2, y - 3, 20, 36); ctx.fillRect(x - 5, my - 5, 8, 10);
    ctx.fillStyle = st; ctx.fillRect(x - 1, y - 2, 18, 34); ctx.fillStyle = mixc(st, '#ffffff', .35); ctx.fillRect(x - 1, y - 2, 18, 3); ctx.fillRect(x - 1, y - 2, 2, 34);
    ctx.fillStyle = mixc(st, '#000000', .35); ctx.fillRect(x + 15, y - 2, 2, 34); ctx.fillRect(x - 1, y + 14, 18, 2);
    ctx.fillStyle = K; ctx.fillRect(x + 2, y + 4, 5, 5); ctx.fillRect(x + 10, y + 4, 5, 5);
    ctx.fillStyle = s.flash > 0 ? '#ffffff' : c0; ctx.fillRect(x + 3, y + 5, 3, 3); ctx.fillRect(x + 11, y + 5, 3, 3);
    ctx.fillStyle = mixc(st, '#000000', .2); ctx.fillRect(x - 4, my - 4, 6, 8); ctx.fillStyle = s.flash > 0 ? c1 : c0; ctx.fillRect(x - 4, my - 2, 3, 4);
    lights.push({ x: x + 8, y: y + 7, r: 22, i: .6, c: c0, a: .3 }); lights.push({ x: x - 3, y: my, r: s.flash > 0 ? 40 : 22, i: .7, c: c0, a: .35 });
    if (key === 'snow') { ctx.fillStyle = '#ff7a1c'; ctx.fillRect(x + 7, y + 12, 3, 2); }
    for (const b of s.bul) {
      const bx = Math.round(b.x - cx), by = Math.round(b.y - cy);
      if (key === 'factory' || key === 'rainbow') { ctx.fillStyle = rc(0); ctx.fillRect(bx - 6, by - 1, 12, 3); ctx.fillStyle = '#ffffff'; ctx.fillRect(bx - 5, by, 10, 1); }
      else { ctx.fillStyle = K; ctx.fillRect(bx - 4, by - 4, 9, 9); ctx.fillStyle = c0; ctx.fillRect(bx - 3, by - 3, 7, 7); ctx.fillStyle = c1; ctx.fillRect(bx - 2, by - 2, 3, 3); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(bx + 4, by - 1, 8, 2); }
      lights.push({ x: bx, y: by, r: 26, i: .6, c: c0, a: .3 });
    }
  }
  for (const b of E.bars) {
    const px = Math.round(b.px - cx), py = Math.round(b.py - cy);
    if (px < -80 || px > VW + 80) continue;
    ctx.fillStyle = K; ctx.fillRect(px - 6, py - 6, 12, 12); ctx.fillStyle = mixc(c2, '#ffffff', .3); ctx.fillRect(px - 5, py - 5, 10, 10); ctx.fillStyle = c1; ctx.fillRect(px - 2, py - 2, 4, 4); lights.push({ x: px, y: py, r: 60, i: .55, c: c0, a: .25 });
    for (let i = 1; i <= b.n; i++) {
      const r = i * 11 + 2, bx = Math.round(px + Math.cos(b.a) * r), by = Math.round(py + Math.sin(b.a) * r);
      if (key === 'factory' || key === 'desert') { ctx.save(); ctx.translate(bx, by); ctx.rotate(t * 12); ctx.fillStyle = K; ctx.fillRect(-6, -2, 12, 4); ctx.fillRect(-2, -6, 4, 12); ctx.fillStyle = '#c9d1da'; ctx.fillRect(-5, -1, 10, 2); ctx.fillRect(-1, -5, 2, 10); ctx.restore(); }
      else { ctx.fillStyle = K; ctx.fillRect(bx - 5, by - 5, 10, 10); ctx.fillStyle = rc(i); ctx.fillRect(bx - 4, by - 4, 8, 8); ctx.fillStyle = c1; ctx.fillRect(bx - 2, by - 3, 3, 2); if (key === 'ocean' || key === 'poison') { ctx.fillStyle = K; ctx.fillRect(bx - 7, by, 2, 1); ctx.fillRect(bx + 5, by, 2, 1); ctx.fillRect(bx, by - 7, 1, 2); ctx.fillRect(bx, by + 5, 1, 2); } }
      lights.push({ x: bx, y: by, r: 16, i: .6, c: c0, a: .25 });
    }
  }
  for (const d of E.droppers) {
    const x = Math.round(d.x - cx); if (x < -30 || x > VW + 30) continue;
    for (const r of d.rocks) {
      const y = Math.round(r.y - cy);
      const k = Math.max(0, Math.min(1, 1 - (d.gy - r.y) / 260)); ctx.fillStyle = `rgba(0,0,0,${(.15 + .35 * k).toFixed(2)})`; const sw = 4 + Math.round(8 * k); ctx.fillRect(x + 6 - sw / 2, Math.round(d.gy - cy) - 2, sw, 2);
      if (key === 'snow' || key === 'shadow') { ctx.fillStyle = K; ctx.beginPath(); ctx.moveTo(x - 1, y - 1); ctx.lineTo(x + 13, y - 1); ctx.lineTo(x + 6, y + 14); ctx.fill(); ctx.fillStyle = key === 'snow' ? '#dff3ff' : c1; ctx.beginPath(); ctx.moveTo(x + 1, y); ctx.lineTo(x + 11, y); ctx.lineTo(x + 6, y + 11); ctx.fill(); }
      else if (key === 'factory') { ctx.fillStyle = K; ctx.fillRect(x - 1, y - 1, 14, 14); ctx.fillStyle = '#a0683a'; ctx.fillRect(x, y, 12, 12); ctx.fillStyle = '#7a4a24'; ctx.fillRect(x, y + 5, 12, 2); ctx.fillRect(x + 5, y, 2, 12); }
      else if (key === 'space' || key === 'rainbow') { ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fillRect(x + 4, y - 18, 4, 16); ctx.fillStyle = K; ctx.fillRect(x - 1, y - 1, 14, 14); ctx.fillStyle = rc(0); ctx.fillRect(x, y, 12, 12); ctx.fillStyle = c1; ctx.fillRect(x + 2, y + 2, 4, 4); lights.push({ x: x + 6, y: y + 6, r: 24, i: .5, c: c0, a: .3 }); }
      else { ctx.fillStyle = K; ctx.fillRect(x - 1, y + 1, 14, 11); ctx.fillRect(x + 1, y - 1, 10, 14); ctx.fillStyle = mixc(c2, '#ffffff', .3); ctx.fillRect(x, y + 2, 12, 9); ctx.fillRect(x + 2, y, 8, 12); ctx.fillStyle = mixc(c2, '#ffffff', .6); ctx.fillRect(x + 2, y + 1, 4, 3); ctx.fillStyle = c0; ctx.fillRect(x + 7, y + 7, 3, 2); }
    }
  }
  for (const l of E.leapers) {
    if (l.y == null) continue; const x = Math.round(l.x - cx), y = Math.round(l.y - cy);
    ctx.save(); ctx.translate(x, y); if (l.vy > 0) ctx.scale(1, -1);
    ctx.fillStyle = K; ctx.fillRect(-7, -6, 14, 13); ctx.fillRect(-5, -8, 10, 2);
    ctx.fillStyle = rc(0); ctx.fillRect(-6, -5, 12, 11); ctx.fillRect(-4, -7, 8, 2);
    ctx.fillStyle = c1; ctx.fillRect(-4, -5, 3, 2);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(-4, -1, 3, 3); ctx.fillRect(1, -1, 3, 3); ctx.fillStyle = K; ctx.fillRect(-3, 0, 2, 2); ctx.fillRect(2, 0, 2, 2);
    ctx.restore(); lights.push({ x, y, r: 26, i: .5, c: c0, a: .3 });
  }
  for (const v of E.vents) {
    const x = Math.round(v.x - cx), gy = Math.round(v.gy - cy); if (x < -30 || x > VW + 30) continue;
    ctx.fillStyle = K; ctx.fillRect(x, gy - 4, 16, 5); ctx.fillStyle = v.st === 1 ? c1 : mixc(c0, '#000000', .3); ctx.fillRect(x + 1, gy - 3, 14, 3); ctx.fillStyle = K; for (let k = 3; k < 14; k += 3) ctx.fillRect(x + k, gy - 3, 1, 3); lights.push({ x: x + 8, y: gy - 4, r: v.st === 1 ? 30 : 16, i: .6, c: c0, a: .3 });
    if (v.st === 2) {
      for (let yy = 0; yy < 56; yy += 2) { const w = 10 + Math.round(Math.sin(t * 20 + yy * .4) * 2) - Math.floor(yy / 14); ctx.fillStyle = yy < 14 ? c1 : yy < 36 ? c0 : mixc(c0, '#000000', .2); ctx.fillRect(x + 8 - w / 2, gy - 3 - yy, w, 2); }
      lights.push({ x: x + 8, y: gy - 28, r: 50, i: .8, c: c0, a: .4 });
    }
  }
  for (const w of E.winds) {
    const x = Math.round(w.x1 - cx), y = Math.round(w.y1 - cy); if (x < -30 || x > VW + 60) continue;
    if (key === 'factory') { ctx.fillStyle = K; ctx.fillRect(x - 2, y - 34, 18, 34); ctx.fillStyle = '#4b525e'; ctx.fillRect(x - 1, y - 33, 16, 32); ctx.save(); ctx.translate(x + 7, y - 17); ctx.rotate(t * 18); ctx.fillStyle = '#c9d1da'; ctx.fillRect(-6, -1, 12, 3); ctx.fillRect(-1, -6, 3, 12); ctx.restore(); }
    else { ctx.fillStyle = K; ctx.fillRect(x, y - 30, 2, 30); const fl = Math.round(Math.sin(t * 14) * 1.5); ctx.fillStyle = c0; ctx.fillRect(x - 12, y - 29 + fl, 12, 6); ctx.fillStyle = c1; ctx.fillRect(x - 12, y - 29 + fl, 12, 2); }
  }
  for (const b of E.bumpers) {
    const x = Math.round(b.x - cx), y = Math.round(b.y - cy); const s = b.sq > 0 ? 1 + b.sq : 1;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, 1 / s);
    ctx.fillStyle = K; ctx.beginPath(); ctx.arc(0, 0, 12, 0, 7); ctx.fill(); ctx.fillStyle = rc(0); ctx.beginPath(); ctx.arc(0, 0, 10, 0, 7); ctx.fill(); ctx.fillStyle = c1; ctx.beginPath(); ctx.arc(0, 0, 5, 0, 7); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.fillRect(-6, -7, 3, 2);
    ctx.restore(); lights.push({ x, y, r: 30, i: .5, c: c0, a: .3 });
  }
}
function drawElemMover(m, mx, my, th) {
  const [c0, c1, c2] = sk(), K = '#1a1423';
  if (m.kind === 'sink') { ctx.fillStyle = K; ctx.fillRect(mx - 1, my - 1, m.w + 2, 10); ctx.fillStyle = c2; ctx.fillRect(mx, my, m.w, 8); ctx.fillStyle = mixc(c2, '#ffffff', .3); ctx.fillRect(mx, my, m.w, 2); ctx.fillStyle = K; for (let i = 6; i < m.w; i += 10) ctx.fillRect(mx + i, my + 4, 3, 1); if (m.y > m.y0 + 1) { ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fillRect(mx + 2, my + 9, 2, 3); ctx.fillRect(mx + m.w - 5, my + 9, 2, 3); } return; }
  if (m.kind === 'fall') { if (m.st === 'gone') return; ctx.fillStyle = K; ctx.fillRect(mx - 1, my - 1, m.w + 2, 12); ctx.fillStyle = c0; ctx.fillRect(mx, my, m.w, 10); ctx.fillStyle = c1; ctx.fillRect(mx, my, m.w, 2); ctx.fillStyle = mixc(c0, '#000000', .3); ctx.fillRect(mx, my + 8, m.w, 2); if (m.st !== 'idle') { ctx.fillStyle = K; ctx.fillRect(mx + 8, my + 2, 1, 6); ctx.fillRect(mx + 20, my + 3, 1, 5); } return; }
  if (m.kind === 'lift') { ctx.fillStyle = K; ctx.fillRect(mx - 1, my - 1, m.w + 2, 10); ctx.fillStyle = c2; ctx.fillRect(mx, my, m.w, 8); ctx.fillStyle = c0; ctx.fillRect(mx, my, m.w, 2); ctx.fillStyle = c1; ctx.fillRect(mx + m.w / 2 - 3, my + 3, 6, 3); return; }
}
function drawToggle(v, x, y) {
  const on = SOLID[v] && !(togT > togPer() - .4 && Math.floor(togT * 12) % 2), [c0, c1] = sk(); const col = v === 18 ? (L.th.key === 'rainbow' ? '#ff595e' : c0) : (L.th.key === 'rainbow' ? '#1982c4' : mixc(c0, '#4cc9f0', .6));
  if (on) { ctx.fillStyle = '#1a1423'; ctx.fillRect(x, y, T, T); ctx.fillStyle = col; ctx.fillRect(x + 1, y + 1, T - 2, T - 2); ctx.fillStyle = mixc(col, '#ffffff', .5); ctx.fillRect(x + 1, y + 1, T - 2, 2); ctx.fillStyle = mixc(col, '#000000', .3); ctx.fillRect(x + 1, y + T - 3, T - 2, 2); ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 6, y + 6, 4, 4); }
  else { ctx.fillStyle = col; for (let k = 0; k < T; k += 4) { ctx.fillRect(x + k, y, 2, 1); ctx.fillRect(x + k, y + T - 1, 2, 1); ctx.fillRect(x, y + k, 1, 2); ctx.fillRect(x + T - 1, y + k, 1, 2); } }
}

// ------------------------------------------------------------------ gadgets (theme systems)
// tiles: 10 jelly, 11 cotton cloud (one-way, vanishes), 12 conveyor right, 13 conveyor left, 14 ghost block (solid while revealed)
let reveal = 0; const cloudT = new Map();
const isLedge = v => v === 9 || v === 11;
function overlapP(x, y, w, h) { return P.x + P.w > x && P.x < x + w && P.y + P.h > y && P.y < y + h; }
function gadgets(dt) {
  const E = L.E; const run = P.mode === 'run';
  // ghost blocks
  if (reveal > 0) { reveal -= dt; if (reveal <= 0) { SOLID[14] = 0; SFX.flip(); } }
  // clouds
  for (const [k, c] of cloudT) {
    c.t += dt; const [tx, ty] = k.split(',').map(Number);
    if (!c.gone && c.t > .55) { c.gone = true; c.t = 0; L.set(tx, ty, 0); burst(tx * T + 8, ty * T + 4, ['#ffffff', '#ffd6ea'], 6, 40, 2); }
    else if (c.gone && c.t > 2.6) { L.set(tx, ty, 11); cloudT.delete(k); }
  }
  // geysers
  for (const g of E.geysers) {
    g.t += dt;
    const on = run && P.ground && P.x + P.w > g.x && P.x < g.x + g.w && Math.abs(P.y + P.h - g.y) < 3;
    if (g.st === 'idle' && (g.t > 1.3 || (on && g.t > .15))) { g.st = 'warn'; g.t = 0; }
    else if (g.st === 'warn' && g.t > .45) { g.st = 'erupt'; g.t = 0; SFX.geyser(); shake = Math.max(shake, .06); }
    else if (g.st === 'erupt' && g.t > 1.0) { g.st = 'idle'; g.t = 0; }
    g.hgt = g.st === 'erupt' ? Math.min(150, g.t * 900) * (g.t > .8 ? (1 - (g.t - .8) * 5) : 1) : g.st === 'warn' ? 6 : 0;
    if (run && g.st === 'erupt' && overlapP(g.x + 2, g.y - g.hgt, g.w - 4, g.hgt)) { P.vy = Math.min(P.vy, -560); P.ground = false; P.bounced = true; P.launched = false; }
    if (g.st === 'erupt' && Math.random() < .7) parts.push({ x: g.x + 4 + Math.random() * (g.w - 8), y: g.y - g.hgt, vx: (Math.random() - .5) * 80, vy: -60 - Math.random() * 80, life: .6, max: .6, col: Math.random() < .5 ? '#ffb000' : '#ff5a00', size: 2, g: 500 });
    if (g.st === 'warn' && Math.random() < .5) parts.push({ x: g.x + 4 + Math.random() * (g.w - 8), y: g.y - 2, vx: 0, vy: -40, life: .3, max: .3, col: '#ffe066', size: 1, g: 0 });
  }
  // tornados
  for (const tw of E.tornados) { tw.t = (tw.t || 0) + dt; if (run && overlapP(tw.x, tw.y0, tw.w, tw.y1 - tw.y0)) { P.vy = Math.max(P.vy - 2500 * dt, -300); P.ground = false; P.bounced = true; } if (Math.random() < .5) parts.push({ x: tw.x + tw.w / 2 + (Math.random() - .5) * 30, y: tw.y1 - Math.random() * (tw.y1 - tw.y0), vx: (Math.random() - .5) * 60, vy: -90, life: .5, max: .5, col: Math.random() < .5 ? '#ffe0a0' : '#d9a54a', size: 1, g: 0 }); }
  // bubbles
  for (const b of E.bubbles) {
    b.t += dt;
    if (b.st === 'gone' && b.t > 1.5) { b.st = 'idle'; b.x = b.hx; b.y = b.hy; b.t = 0; }
    if (b.st === 'idle') { b.y = b.hy + Math.sin(b.t * 2.5) * 3; if (run && Math.hypot(P.x + 6 - b.x, P.y + 10 - b.y) < 16) { b.st = 'ride'; b.t = 0; b.vx = Math.max(0, P.vx * .5); b.vy = -30; P.mode = 'bubble'; P.held = b; SFX.bubble(); } }
  }
  // vines
  for (const v of E.vines) { if (v.cd > 0) v.cd -= dt; if (run && v.cd <= 0 && !P.ground) { const ex = v.ax + Math.sin(v.th || 0) * v.len, ey = v.ay + Math.cos(v.th || 0) * v.len; const mx = v.ax + (ex - v.ax) * .45, my = v.ay + (ey - v.ay) * .45; const qx = P.x + 6, qy = P.y + 10; const sx_ = ex - mx, sy_ = ey - my; const k_ = Math.max(0, Math.min(1, ((qx - mx) * sx_ + (qy - my) * sy_) / (sx_ * sx_ + sy_ * sy_))); if (Math.hypot(qx - mx - sx_ * k_, qy - my - sy_ * k_) < 14) { const th0 = Math.atan2(P.x + 6 - v.ax, P.y + 4 - v.ay); v.th = th0; v.w = (P.vx * Math.cos(th0) - P.vy * Math.sin(th0)) / v.len + .6; P.mode = 'swing'; P.held = v; SFX.grab(); } } if (P.held !== v) { v.w = (v.w || 0) * .98 - (v.th || 0) * 6 * dt; v.th = (v.th || 0) + v.w * dt; } }
  // sleds
  for (const s of E.sleds) if (s.st === 'idle' && run && P.ground && overlapP(s.x - 2, s.y - 8, 20, 10)) { s.st = 'ride'; P.sled = s; SFX.boost(); toast('썰매 출발!'); }
  // jetpack pickups
  for (const j of E.jets) if (!j.taken && run && overlapP(j.x - 2, j.y - 4, 14, 16)) { j.taken = true; P.jet = 3.2; P.jetMax = 3.2; SFX.star(); toast('로켓 배낭! 공중에서 점프 키를 누르고 있어요'); }
  // portals
  if (P.portCd > 0) P.portCd -= dt;
  for (const pt of E.portals) if (run && !(P.portCd > 0) && Math.hypot(P.x + 6 - pt.ax, P.y + 10 - pt.ay) < 13) { burst(pt.ax, pt.ay, ['#c77dff', '#7cf5ff'], 14, 100, 2); P.x = pt.bx - 6; P.y = pt.by - 10; P.portCd = .5; SFX.portal(); burst(pt.bx, pt.by, ['#c77dff', '#7cf5ff'], 14, 100, 2); }
  // levers
  for (const lv of E.levers) if (run && overlapP(lv.x - 6, lv.y - 14, 12, 14) && reveal < 5.5) { reveal = 6.5; SOLID[14] = 1; SFX.door(); lv.on = true; toast('숨은 발판이 나타났어요!'); }
  for (const lv of E.levers) if (reveal <= 0) lv.on = false;
  // cranes
  for (const c of E.cranes) {
    if (c.st === 'wait' && run && overlapP(c.cx - 9, c.cy - 4, 18, 18)) { c.st = 'carry'; c.t = 0; P.mode = 'crane'; P.held = c; SFX.grab(); }
    else if (c.st === 'back') { c.cx -= 220 * dt; if (c.cx <= c.x0) { c.cx = c.x0; c.st = 'wait'; } }
  }
  // rails
  if (run && P.vy >= 0 && !(P.railCd > 0)) for (const r of E.rails) { const q = railAt(r, P.x + 6); if (q && P.y + P.h >= q.y - 6 && P.y + P.h <= q.y + 10) { P.mode = 'rail'; P.held = r; r.s = q.s; SFX.grind(); break; } }
  if (P.railCd > 0) P.railCd -= dt;
}
function railAt(r, px) { let s = 0; for (let i = 0; i < r.pts.length - 1; i++) { const [x0, y0] = r.pts[i], [x1, y1] = r.pts[i + 1]; const len = Math.hypot(x1 - x0, y1 - y0); if (px >= x0 && px <= x1) { const k = (px - x0) / (x1 - x0); return { y: y0 + (y1 - y0) * k, s: s + len * k }; } s += len; } return null; }
function railPos(r, s) { for (let i = 0; i < r.pts.length - 1; i++) { const [x0, y0] = r.pts[i], [x1, y1] = r.pts[i + 1]; const len = Math.hypot(x1 - x0, y1 - y0); if (s <= len) { const k = s / len; return { x: x0 + (x1 - x0) * k, y: y0 + (y1 - y0) * k, dx: (x1 - x0) / len, dy: (y1 - y0) / len, end: false }; } s -= len; } const n = r.pts.length; const [x0, y0] = r.pts[n - 2], [x1, y1] = r.pts[n - 1]; const len = Math.hypot(x1 - x0, y1 - y0); return { x: x1, y: y1, dx: (x1 - x0) / len, dy: (y1 - y0) / len, end: true }; }
function bubbleUpdate(dt) {
  const b = P.held; b.t += dt;
  const dir = (input.r ? 1 : 0) - (input.l ? 1 : 0);
  b.vx += dir * 320 * dt; b.vy += (input.j ? -340 : input.d ? 260 : -15) * dt;
  b.vx *= 1 - 1.2 * dt; b.vy *= 1 - 1.2 * dt;
  b.vx = Math.max(-120, Math.min(130, b.vx)); b.vy = Math.max(-110, Math.min(110, b.vy));
  b.x += b.vx * dt; b.y += b.vy * dt;
  P.x = b.x - 6; P.y = b.y - 10; P.vx = b.vx; P.vy = b.vy; if (dir) P.face = dir;
  if (b.t > 5 || boxHit(b.x - 9, b.y - 11, 18, 22) || spikeHit(b.x - 9, b.y - 11, 18, 22) || b.y < 8) popBubble(b);
}
function popBubble(b) { b.st = 'gone'; b.t = 0; P.mode = 'run'; P.held = null; P.vy = -150; P.bounced = true; SFX.pop(); burst(b.x, b.y, ['#bfe8ff', '#ffffff'], 14, 90, 2); if (boxHit(P.x, P.y, P.w, P.h)) { P.y -= 4; } }
function swingUpdate(dt) {
  const v = P.held; const dir = (input.r ? 1 : 0) - (input.l ? 1 : 0);
  v.w += (-(950 / v.len) * Math.sin(v.th) + dir * 7) * dt; v.w *= 1 - .15 * dt;
  v.th += v.w * dt; v.th = Math.max(-1.45, Math.min(1.45, v.th));
  const px = v.ax + Math.sin(v.th) * v.len, py = v.ay + Math.cos(v.th) * v.len;
  P.x = px - 6; P.y = py - 4; P.face = v.w >= 0 ? 1 : -1;
  if (input.jp) { P.mode = 'run'; P.held = null; P.vx = v.len * v.w * Math.cos(v.th); P.vy = -v.len * v.w * Math.sin(v.th) - 170; P.bounced = true; P.launched = Math.abs(P.vx) > 150; v.cd = .4; SFX.jump(); P.ground = false; }
}
function craneUpdate(dt) {
  const c = P.held; c.t += dt; c.cx += 125 * dt;
  P.x = c.cx - 6; P.y = c.cy + 8; P.vx = 125; P.vy = 0; P.face = 1;
  if (c.cx >= c.x1 || (input.jp && c.t > .25)) { c.st = 'back'; P.mode = 'run'; P.held = null; P.vx = 110; P.vy = 0; P.ground = false; beep(400, .1, 'square', .04, -200); }
}
function railUpdate(dt) {
  const r = P.held; r.s += 240 * dt; const q = railPos(r, r.s);
  P.x = q.x - 6; P.y = q.y - P.h; P.vx = q.dx * 240; P.vy = q.dy * 240; P.face = 1;
  if (Math.random() < .6) parts.push({ x: q.x, y: q.y, vx: -40 - Math.random() * 40, vy: -Math.random() * 60, life: .3, max: .3, col: ['#ff595e', '#ffca3a', '#8ac926', '#1982c4'][Math.random() * 4 | 0], size: 1, g: 300 });
  if (input.jp) { P.mode = 'run'; P.held = null; P.vx = 200; P.vy = -380; P.bounced = true; P.railCd = .3; SFX.jump(); P.ground = false; }
  else if (q.end) { P.mode = 'run'; P.held = null; P.vx = Math.max(120, q.dx * 240); P.vy = q.dy * 240; P.railCd = .3; P.ground = false; }
}
// --- drawing
function drawGadgets(cx, cy, th, lights) {
  const E = L.E; const t = tFloor;
  for (const g of E.geysers) {
    const x = Math.round(g.x - cx), y = Math.round(g.y - cy); if (x < -40 || x > VW + 40) continue;
    ctx.fillStyle = '#1a1423'; ctx.fillRect(x - 2, y - 5, g.w + 4, 5); ctx.fillStyle = '#4a2a22'; ctx.fillRect(x - 1, y - 4, g.w + 2, 4); ctx.fillStyle = '#6e3a2a'; ctx.fillRect(x - 1, y - 4, g.w + 2, 1);
    ctx.fillStyle = g.st === 'idle' ? '#5a1a0a' : '#ffb000'; ctx.fillRect(x + 6, y - 3, g.w - 12, 2);
    if (g.hgt > 0) {
      const H = Math.round(g.hgt); const wob = Math.round(Math.sin(t * 30) * 1);
      ctx.fillStyle = '#ff5a00'; ctx.fillRect(x + 3 + wob, y - 3 - H, g.w - 6, H);
      ctx.fillStyle = '#ffb000'; ctx.fillRect(x + 7 - wob, y - 3 - H, g.w - 14, H);
      ctx.fillStyle = '#fff3b0'; ctx.fillRect(x + 13, y - 3 - H, 4, H);
      for (let k = 0; k < 4; k++) { ctx.fillStyle = k % 2 ? '#ffb000' : '#ff5a00'; ctx.fillRect(x + (k * 9 + Math.floor(t * 40)) % (g.w), y - 6 - H - (k % 3) * 2, 4, 4); }
      lights.push({ x: x + g.w / 2, y: y - H / 2, r: 60 + H * .3, i: 1, c: '#ff9a3d', a: .45 });
    } else lights.push({ x: x + g.w / 2, y: y - 4, r: 22, i: .6, c: '#ff6a1a', a: .3 });
  }
  for (const tw of E.tornados) {
    const x = Math.round(tw.x - cx + tw.w / 2), y0 = Math.round(tw.y0 - cy), y1 = Math.round(tw.y1 - cy); if (x < -60 || x > VW + 60) continue;
    for (let y = y1; y > y0; y -= 3) { const k = (y1 - y) / (y1 - y0); const w = 8 + k * 36; const off = Math.sin(y * .08 - t * 7) * (4 + k * 6); ctx.globalAlpha = .28; ctx.fillStyle = '#5a3a1a'; ctx.fillRect(Math.round(x - w / 2 + off), y, Math.round(w), 3); ctx.globalAlpha = .85; ctx.fillStyle = (y >> 2) % 2 ? '#8a5a2a' : '#b07a3a'; const ph = (t * 90 + y * 3) % w; ctx.fillRect(Math.round(x - w / 2 + off), y, Math.round(ph), 2); ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(x - w / 2 + off + ph), y, 3, 1); }
    ctx.globalAlpha = 1;
  }
  for (const v of E.vines) {
    const ax = Math.round(v.ax - cx), ay = Math.round(v.ay - cy); if (ax < -120 || ax > VW + 120) continue;
    const ex = ax + Math.sin(v.th || 0) * v.len, ey = ay + Math.cos(v.th || 0) * v.len;
    for (let k = 0; k <= 24; k++) { const px = ax + (ex - ax) * k / 24, py = ay + (ey - ay) * k / 24; ctx.fillStyle = '#2e4a14'; ctx.fillRect(Math.round(px) - 1, Math.round(py), 3, 4); ctx.fillStyle = '#6aa02a'; ctx.fillRect(Math.round(px), Math.round(py), 1, 4); if (k % 5 === 2) { ctx.fillStyle = '#9be07a'; ctx.fillRect(Math.round(px) + (k % 10 ? 2 : -4), Math.round(py), 3, 2); } }
    if (P.held !== v) { ctx.fillStyle = '#1a1423'; ctx.fillRect(Math.round(ex) - 4, Math.round(ey), 9, 6); ctx.fillStyle = '#9be07a'; ctx.fillRect(Math.round(ex) - 3, Math.round(ey) + 1, 7, 4); ctx.fillStyle = '#1a1423'; ctx.fillRect(Math.round(ex) - 1, Math.round(ey) + 2, 3, 2); }
  }
  for (const s of E.sleds) {
    if (s.st === 'ride') continue;
    const x = Math.round((s.st === 'done' ? s.end : s.x) - cx), y = Math.round(s.y - cy);
    drawSled(x, y);
    if (s.st === 'idle') { ctx.fillStyle = '#1a1423'; ctx.fillRect(Math.round(s.end - cx), y - 26, 2, 26); ctx.fillStyle = '#ff595e'; ctx.fillRect(Math.round(s.end - cx) + 2, y - 26, 10, 7); ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(s.end - cx) + 4, y - 24, 3, 3); }
  }
  for (const j of E.jets) if (!j.taken) { const x = Math.round(j.x - cx), y = Math.round(j.y - cy + Math.sin(t * 4) * 2); drawJet(x, y, false); lights.push({ x: x + 5, y: y + 6, r: 26, i: .8, c: '#7cf5ff', a: .35 }); }
  for (const pt of E.portals) for (const [px, py, col] of [[pt.ax, pt.ay, '#c77dff'], [pt.bx, pt.by, '#7cf5ff']]) {
    const x = Math.round(px - cx), y = Math.round(py - cy); if (x < -30 || x > VW + 30) continue;
    for (let k = 3; k >= 0; k--) { ctx.fillStyle = k === 0 ? '#0b0712' : k % 2 ? col : mixc(col, '#ffffff', .4); const rx = 7 + k * 2 + (k === 3 ? Math.round(Math.sin(t * 6)) : 0), ry = 12 + k * 2; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#0b0712'; ctx.beginPath(); ctx.ellipse(x, y, 6, 11, 0, 0, 7); ctx.fill();
    for (let k = 0; k < 5; k++) { const a = t * 3 + k * 1.25; ctx.fillStyle = col; ctx.fillRect(Math.round(x + Math.cos(a) * 4), Math.round(y + Math.sin(a) * 8), 1, 1); }
    lights.push({ x, y, r: 46, i: 1, c: col, a: .4 });
  }
  for (const lv of E.levers) {
    const x = Math.round(lv.x - cx), y = Math.round(lv.y - cy);
    ctx.fillStyle = '#1a1423'; ctx.fillRect(x - 6, y - 5, 12, 5); ctx.fillStyle = '#6b5a8a'; ctx.fillRect(x - 5, y - 4, 10, 3);
    const tilt = lv.on ? 1 : -1; for (let k = 0; k < 9; k++) { ctx.fillStyle = '#c8c8d8'; ctx.fillRect(x + Math.round(tilt * k * .5), y - 5 - k, 2, 1); } ctx.fillStyle = lv.on ? '#7cf5ff' : '#ff4d8f'; ctx.fillRect(x + tilt * 4 - 2, y - 17, 5, 4);
    lights.push({ x, y: y - 14, r: lv.on ? 50 : 26, i: 1, c: lv.on ? '#7cf5ff' : '#ff4d8f', a: .4 });
  }
  for (const c of E.cranes) {
    const x0 = Math.round(c.x0 - cx) - 14, x1 = Math.round(c.x1 - cx) + 14, ry = Math.round(c.cy - 40 - cy);
    if (x1 < -20 || x0 > VW + 20) continue;
    ctx.fillStyle = '#1a1d22'; ctx.fillRect(x0, ry - 2, x1 - x0, 7); ctx.fillStyle = '#6b7280'; ctx.fillRect(x0, ry - 1, x1 - x0, 4); ctx.fillStyle = '#ffcc33'; for (let k = x0; k < x1; k += 10) ctx.fillRect(k, ry, 5, 2);
    for (const px of [x0 + 2, x1 - 6]) { ctx.fillStyle = '#1a1d22'; ctx.fillRect(px, -10, 4, ry + 10); ctx.fillStyle = '#4b525e'; ctx.fillRect(px + 1, -10, 2, ry + 10); }
    const kx = Math.round(c.cx - cx), ky = Math.round(c.cy - cy);
    ctx.fillStyle = '#1a1d22'; ctx.fillRect(kx - 6, ry - 4, 12, 8); ctx.fillStyle = '#ffcc33'; ctx.fillRect(kx - 5, ry - 3, 10, 3);
    ctx.fillStyle = '#c9d1da'; ctx.fillRect(kx, ry + 4, 1, ky - ry - 4);
    const open = c.st === 'carry' ? 0 : 2;
    ctx.fillStyle = '#1a1d22'; ctx.fillRect(kx - 5, ky - 2, 11, 4); ctx.fillRect(kx - 6 - open, ky, 3, 10); ctx.fillRect(kx + 4 + open, ky, 3, 10); ctx.fillRect(kx - 5 - open, ky + 9, 3, 2); ctx.fillRect(kx + 3 + open, ky + 9, 3, 2);
    ctx.fillStyle = '#9aa5b1'; ctx.fillRect(kx - 4, ky - 1, 9, 2); ctx.fillRect(kx - 5 - open, ky + 1, 1, 8); ctx.fillRect(kx + 5 + open, ky + 1, 1, 8);
    if (c.st === 'wait') { ctx.fillStyle = Math.floor(t * 4) % 2 ? '#ffcc33' : '#ff4d4d'; ctx.fillRect(kx - 1, ky - 6, 3, 2); }
  }
  for (const r of E.rails) {
    const cols = ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93'];
    for (let i = 0; i < r.pts.length - 1; i++) { const [x0, y0] = r.pts[i], [x1, y1] = r.pts[i + 1]; const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 2); for (let k = 0; k <= n; k++) { const px = Math.round(x0 + (x1 - x0) * k / n - cx), py = Math.round(y0 + (y1 - y0) * k / n - cy); if (px < -4 || px > VW + 4) continue; ctx.fillStyle = '#1a1423'; ctx.fillRect(px, py - 1, 2, 7); cols.forEach((c, j) => { if (j < 4) { ctx.fillStyle = c; ctx.fillRect(px, py + j, 2, 1); } }); if (k % 16 === 0) { ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(px, py + 5, 1, 10); } } }
  }
  if (P.jet > 0 && P.mode === 'run') { const px = Math.round(P.x - cx), py = Math.round(P.y - cy); const w = 16; ctx.fillStyle = '#1a1423'; ctx.fillRect(px - 2, py - 8, w, 4); ctx.fillStyle = '#7cf5ff'; ctx.fillRect(px - 1, py - 7, Math.round((w - 2) * P.jet / (P.jetMax || 3.2)), 2); }
}
function drawSled(x, y) { ctx.fillStyle = '#1a1423'; ctx.fillRect(x - 2, y - 7, 20, 5); ctx.fillRect(x - 3, y - 2, 22, 2); ctx.fillStyle = '#c0392b'; ctx.fillRect(x - 1, y - 6, 18, 3); ctx.fillStyle = '#ff7a6b'; ctx.fillRect(x - 1, y - 6, 18, 1); ctx.fillStyle = '#d6dde6'; ctx.fillRect(x - 2, y - 2, 20, 1); ctx.fillRect(x + 18, y - 4, 1, 2); }
function drawJet(x, y, flame) { ctx.fillStyle = '#1a1423'; ctx.fillRect(x - 1, y - 1, 12, 14); ctx.fillStyle = '#9aa5b1'; ctx.fillRect(x, y, 4, 12); ctx.fillRect(x + 6, y, 4, 12); ctx.fillStyle = '#ff4d4d'; ctx.fillRect(x, y, 4, 3); ctx.fillRect(x + 6, y, 4, 3); ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 1, y + 4, 1, 5); ctx.fillRect(x + 7, y + 4, 1, 5); if (flame) { const f = Math.random() * 4 | 0; ctx.fillStyle = '#ffb000'; ctx.fillRect(x, y + 12, 4, 4 + f); ctx.fillRect(x + 6, y + 12, 4, 4 + f); ctx.fillStyle = '#fff3b0'; ctx.fillRect(x + 1, y + 12, 2, 2 + f); ctx.fillRect(x + 7, y + 12, 2, 2 + f); } }
function drawGadgetsFront(cx, cy, lights) {
  if (P.mode === 'bubble' || L.E.bubbles.some(b => b.st === 'idle')) for (const b of L.E.bubbles) {
    if (b.st === 'gone') continue;
    const x = Math.round(b.x - cx), y = Math.round(b.y - cy); if (x < -20 || x > VW + 20) continue;
    const wob = b.st === 'ride' && b.t > 3.8 ? Math.sin(b.t * 40) * 1.5 : Math.sin(tFloor * 4) * .8;
    ctx.globalAlpha = .18; ctx.fillStyle = '#bfe8ff'; ctx.beginPath(); ctx.ellipse(x, y, 15 + wob, 15 - wob, 0, 0, 7); ctx.fill(); ctx.globalAlpha = .9;
    ctx.strokeStyle = '#e8fbff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(x, y, 15 + wob, 15 - wob, 0, 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 8, y - 9, 4, 2); ctx.fillRect(x - 10, y - 6, 2, 3);
    lights.push({ x, y, r: 34, i: .7, c: '#8ff0ff', a: .25 });
  }
  if (P.jet > 0 && P.mode === 'run') { const px = Math.round(P.x - cx), py = Math.round(P.y - cy); ctx.save(); ctx.translate(px + 6, 0); ctx.scale(P.face, 1); drawJet(-13, py + 4, P.thrust); ctx.restore(); if (P.thrust) lights.push({ x: px + 6 - P.face * 8, y: py + 20, r: 30, i: .8, c: '#ffb000', a: .4 }); }
  if (P.sled) drawSled(Math.round(P.x - cx) - 4, Math.round(P.y + P.h - cy) + 1);
}
function drawSpecialTile(v, tx, ty, x, y, th) {
  const t = tFloor;
  if (v === 10) { // jelly
    const sq = Math.round(Math.max(0, Math.sin(t * 9 + tx)) * 1);
    ctx.fillStyle = '#1a1423'; ctx.fillRect(x, y - 1 + sq, T, T + 1 - sq);
    ctx.fillStyle = '#2fd17a'; ctx.fillRect(x + 1, y + sq, T - 2, T - sq); ctx.fillStyle = '#7dffb6'; ctx.fillRect(x + 1, y + sq, T - 2, 3); ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 3, y + 1 + sq, 3, 1); ctx.fillStyle = '#1e9e5a'; ctx.fillRect(x + 1, y + T - 3, T - 2, 3); ctx.fillStyle = '#1e9e5a'; ctx.fillRect(x + 6, y + 7, 2, 2); ctx.fillRect(x + 11, y + 9, 2, 2); return true; }
  if (v === 11) { // cotton cloud
    const c = cloudT.get(tx + ',' + ty); const shiver = c ? Math.round((Math.random() - .5) * 2) : 0;
    ctx.fillStyle = '#1a1423'; ctx.fillRect(x + shiver, y, T, 8); ctx.fillRect(x + 2 + shiver, y - 3, 6, 4); ctx.fillRect(x + 8 + shiver, y - 2, 6, 3);
    ctx.fillStyle = c ? '#ffd6ea' : '#ffffff'; ctx.fillRect(x + 1 + shiver, y + 1, T - 2, 6); ctx.fillRect(x + 3 + shiver, y - 2, 4, 3); ctx.fillRect(x + 9 + shiver, y - 1, 4, 2);
    ctx.fillStyle = '#ffc2e0'; ctx.fillRect(x + 1 + shiver, y + 5, T - 2, 2); return true; }
  if (v === 12 || v === 13) { // conveyor top
    const d = v === 12 ? 1 : -1; ctx.fillStyle = '#1a1d22'; ctx.fillRect(x, y, T, 5); ctx.fillStyle = '#3a3f4b'; ctx.fillRect(x, y + 1, T, 3);
    const o = ((Math.floor(t * 30 * d) % 8) + 8) % 8; ctx.fillStyle = d > 0 ? '#ffcc33' : '#ff6b4d';
    for (let k = -8; k < T + 8; k += 8) { const ax = x + k + o; for (let j = 0; j < 2; j++) { const px = d > 0 ? ax + j : ax + 1 - j; if (px >= x && px < x + T) { ctx.fillRect(px, y + 1 + j, 1, 1); ctx.fillRect(px, y + 3 - j, 1, 1); } } }
    return false; }
  if (v === 14) { // ghost block
    if (SOLID[14]) { const blink = reveal < 1.5 && Math.floor(t * 10) % 2; ctx.globalAlpha = blink ? .5 : 1; ctx.fillStyle = '#1a1423'; ctx.fillRect(x, y, T, T); ctx.fillStyle = '#7a4fd0'; ctx.fillRect(x + 1, y + 1, T - 2, T - 2); ctx.fillStyle = '#c8a0ff'; ctx.fillRect(x + 1, y + 1, T - 2, 2); ctx.fillStyle = '#7cf5ff'; ctx.fillRect(x + 6, y + 6, 4, 4); ctx.globalAlpha = 1; }
    else { ctx.fillStyle = 'rgba(200,160,255,.35)'; for (let k = 0; k < T; k += 3) { ctx.fillRect(x + k, y, 1, 1); ctx.fillRect(x + k, y + T - 1, 1, 1); ctx.fillRect(x, y + k, 1, 1); ctx.fillRect(x + T - 1, y + k, 1, 1); } }
    return true; }
  return false;
}

// ------------------------------------------------------------------ troll traps (no warning)
// tiles: 15 fallen hammer head (solid, drawn by trap), 16 trapdoor (looks like ground), 17 hidden spike (pops up)
function trapsUpdate(dt) {
  const run = P.mode === 'run';
  for (const tr of L.E.traps) {
    tr.t = (tr.t || 0) + dt;
    if (tr.k === 'hammer') {
      if (tr.st === 'wait' && P.x > tr.tx) { const fall = (tr.gy - (cam.y - 40)); const tt = Math.sqrt(2 * fall / 2600); tr.x = Math.max(tr.lo, Math.min(tr.hi, Math.round((P.x + 6 + Math.max(60, P.vx) * tt - 16) / T) * T)); tr.y = cam.y - 40; tr.vy = 0; tr.st = 'fall'; }
      else if (tr.st === 'fall') { tr.vy += 2600 * dt; tr.y += tr.vy * dt; if (run && overlapP(tr.x + 1, tr.y - 30, 30, 46)) die('trap'); if (tr.y + 16 >= tr.gy) { tr.y = tr.gy - 16; tr.st = 'down'; shake = Math.max(shake, .22); SFX.thud(); const c = Math.floor(tr.x / T), r = Math.floor(tr.y / T); if (!L.get(c, r)) L.set(c, r, 15); if (!L.get(c + 1, r)) L.set(c + 1, r, 15); for (let k = 0; k < 2; k++) dust(tr.x + 8 + k * 16, tr.gy, k ? 1 : -1); if (run && overlapP(tr.x, tr.y, 32, 16)) die('trap'); } }
    } else if (tr.k === 'trapdoor') {
      if (tr.st === 'wait' && P.x + P.w > tr.x + 3 && P.x < tr.x + tr.w * T) { tr.st = 'drop'; tr.t = 0; }
      else if (tr.st === 'drop' && tr.t > .05) { tr.st = 'gone'; SFX.crumble(); for (let k = 0; k < tr.w; k++) { const c = Math.floor(tr.x / T) + k; for (let y = 0; y < R; y++) if (L.get(c, y) === 16) { L.set(c, y, 0); if (y < tr.row + 2) burst(c * T + 8, y * T + 8, [L.th.tile[0], L.th.tile[1]], 5, 70, 2); } } P.ground = false; }
    } else if (tr.k === 'popspike') {
      if (tr.st === 'wait' && P.x + P.w > tr.x - 9 && P.x < tr.x + tr.w * T) { tr.st = 'up'; for (let k = 0; k < tr.w; k++) L.set(Math.floor(tr.x / T) + k, tr.row, 2); SFX.stab(); }
    } else if (tr.k === 'arrow') {
      if (tr.st === 'wait' && P.x > tr.tx) { tr.st = 'fly'; tr.x = cam.x + VW + 10; tr.y = P.y + 9; SFX.whoosh(); }
      else if (tr.st === 'fly') { tr.x -= 560 * dt; if (run && overlapP(tr.x, tr.y - 1, 16, 3)) die('trap'); if (tr.x < cam.x - 40) tr.st = 'gone'; }
    } else if (tr.k === 'crusher') {
      const cyc = (tr.t + tr.ph) % 2.6; let off;
      if (cyc < 1.2) off = 0; else if (cyc < 1.32) off = (cyc - 1.2) / .12; else if (cyc < 1.75) off = 1; else off = 1 - (cyc - 1.75) / .85;
      const prev = tr.off || 0; tr.off = off;
      if (prev < 1 && off >= 1) { shake = Math.max(shake, .12); SFX.thud(); dust(tr.x + 8, tr.gy); dust(tr.x + 24, tr.gy, 1); }
      const by = tr.top + (tr.gy - tr.top - 24) * off;
      tr.by = by;
      if (run && overlapP(tr.x, by, 32, 24)) { if (off > prev && P.y > by) die('trap'); else if (P.x + P.w / 2 < tr.x + 16) P.x = Math.min(P.x, tr.x - P.w); else P.x = Math.max(P.x, tr.x + 32); }
    } else if (tr.k === 'axe') {
      tr.a = Math.sin(tr.t * 2.1 + tr.ph) * 1.0;
      const bx = tr.px + Math.sin(tr.a) * tr.len, by = tr.py + Math.cos(tr.a) * tr.len;
      if (run && overlapP(bx - 12, by - 7, 24, 19)) die('trap');
    }
  }
}
function drawTraps(cx, cy) {
  for (const tr of L.E.traps) {
    if (tr.k === 'hammer' && tr.st !== 'wait') {
      const x = Math.round(tr.x - cx), y = Math.round(tr.y - cy);
      ctx.fillStyle = '#1a1423'; ctx.fillRect(x + 12, y - 34, 8, 35); ctx.fillStyle = '#8a5a30'; ctx.fillRect(x + 13, y - 33, 6, 33); ctx.fillStyle = '#b07a44'; ctx.fillRect(x + 13, y - 33, 2, 33);
      ctx.fillStyle = '#1a1423'; ctx.fillRect(x - 1, y - 1, 34, 18); ctx.fillStyle = '#6b7280'; ctx.fillRect(x, y, 32, 16); ctx.fillStyle = '#aab3bf'; ctx.fillRect(x, y, 32, 3); ctx.fillRect(x, y, 3, 16); ctx.fillStyle = '#3a3f4b'; ctx.fillRect(x, y + 13, 32, 3); ctx.fillStyle = '#c9d1da'; ctx.fillRect(x + 5, y + 6, 22, 1);
      if (tr.st === 'fall') { ctx.fillStyle = 'rgba(255,255,255,.5)'; for (let k = 0; k < 3; k++) ctx.fillRect(x + 4 + k * 11, y - 20 - k * 6, 1, 14); }
    } else if (tr.k === 'arrow' && tr.st === 'fly') {
      const x = Math.round(tr.x - cx), y = Math.round(tr.y - cy);
      ctx.fillStyle = '#1a1423'; ctx.fillRect(x - 1, y - 2, 4, 5); ctx.fillStyle = '#c9d1da'; ctx.fillRect(x, y - 1, 3, 3); ctx.fillStyle = '#8a5a30'; ctx.fillRect(x + 3, y, 12, 1); ctx.fillStyle = '#ff4d4d'; ctx.fillRect(x + 13, y - 2, 3, 2); ctx.fillRect(x + 13, y + 1, 3, 2);
      ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fillRect(x + 17, y, 14, 1);
    } else if (tr.k === 'crusher') {
      const x = Math.round(tr.x - cx), by = Math.round((tr.by ?? tr.top) - cy);
      ctx.fillStyle = '#1a1d22'; ctx.fillRect(x + 11, -4, 10, by + 4); ctx.fillStyle = '#6b7280'; ctx.fillRect(x + 13, -4, 6, by + 4); ctx.fillStyle = '#9aa5b1'; ctx.fillRect(x + 13, -4, 2, by + 4);
      ctx.fillStyle = '#1a1423'; ctx.fillRect(x - 1, by - 1, 34, 26); ctx.fillStyle = '#4b525e'; ctx.fillRect(x, by, 32, 24); ctx.fillStyle = '#6b7280'; ctx.fillRect(x, by, 32, 3); ctx.fillStyle = '#ffcc33'; for (let k = 0; k < 32; k += 8) { ctx.fillRect(x + k, by + 6, 4, 4); }
      ctx.fillStyle = '#c9d1da'; for (let k = 0; k < 8; k++) { ctx.fillRect(x + k * 4, by + 21, 3, 3); ctx.fillRect(x + k * 4 + 1, by + 24, 1, 2); }
    } else if (tr.k === 'axe') {
      const px = Math.round(tr.px - cx), py = Math.round(tr.py - cy); const a = tr.a || 0;
      const bx = px + Math.sin(a) * tr.len, by = py + Math.cos(a) * tr.len;
      for (let k = 0; k <= 20; k++) { ctx.fillStyle = k % 2 ? '#6b7280' : '#9aa5b1'; ctx.fillRect(Math.round(px + (bx - px) * k / 20) - 1, Math.round(py + (by - py) * k / 20) - 1, 2, 2); }
      ctx.fillStyle = '#1a1423'; ctx.fillRect(px - 4, py - 4, 8, 8); ctx.fillStyle = '#6b7280'; ctx.fillRect(px - 3, py - 3, 6, 6);
      ctx.save(); ctx.translate(Math.round(bx), Math.round(by)); ctx.rotate(-a); ctx.scale(1.5, 1.5);
      ctx.fillStyle = '#1a1423'; ctx.beginPath(); ctx.moveTo(-11, -4); ctx.quadraticCurveTo(0, 14, 11, -4); ctx.lineTo(7, -2); ctx.quadraticCurveTo(0, 6, -7, -2); ctx.fill();
      ctx.fillStyle = '#c9d1da'; ctx.beginPath(); ctx.moveTo(-9, -3); ctx.quadraticCurveTo(0, 11, 9, -3); ctx.lineTo(6, -2); ctx.quadraticCurveTo(0, 5, -6, -2); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.fillRect(-6, 3, 12, 1); ctx.restore();
    }
  }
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
let trailT = 0, rainbow = [], pops = [], speedLines = [];
let combo = { n: 0, t: 0 }, texts = [], hitstop = 0;
function addScore(pts, x, y, chain = true) {
  if (chain) { combo.n = combo.t > 0 ? combo.n + 1 : 1; combo.t = 2.2; }
  const m = chain ? combo.n : 1; const v = pts * m; S.score += v; S.bestScore = Math.max(S.bestScore, S.score);
  if (x !== undefined) texts.push({ x, y, s: '+' + v, t: 0, big: pts >= 50 });
  if (chain && combo.n >= 2) bump('hCombo');
}

function stats() {
  const u = S.up; const th = L ? L.th : THEMES[0];
  return { run: 125 * (1 + .07 * u.speed), jump: 354 * (1 + .05 * u.jump) * (P && P.big > 0 ? 1.45 : 1), dbl: u.dbl > 0, magnet: [0, 34, 56, 80][u.magnet], slow: 1 - .08 * u.slow, grav: th.lowg ? 780 : 950 };
}
function startFloor(f) {
  SOLID[14] = 0; reveal = 0; cloudT.clear(); togState = 0; togT = 0; SOLID[18] = 1; SOLID[19] = 0;
  L = genFloor(f);
  const st = stats();
  P = { x: 2 * T, y: 0, w: 12, h: 20, vx: 0, vy: 0, g: 1, ground: false, face: 1, coyote: 0, buf: 0, jumps: 0, mode: 'run', boost: 0, launched: false, shield: S.up.shield, inv: 0, sq: 0, gtile: 0, t: 0, held: null };
  // place on ground
  let gy = 0; while (gy < R && !SOLID[L.get(2, gy)]) gy++; P.y = gy * T - P.h;
  if (f !== 99) bossCP = 0;
  if (cpF !== f) { cpF = f; cpX = 0; }
  if (cpX && !(f === 99 && bossCP)) { P.x = cpX; let by = 0; const bc = Math.floor((cpX + 6) / T); while (by < R && !SOLID[L.get(bc, by)]) by++; P.y = by * T - P.h; L.E.flags.forEach(fl => { if (fl.x <= cpX) fl.on = true; }); }
  if (f === 99 && bossCP) { P.x = bossCP; let by = 0; const bc = Math.floor((bossCP + 6) / T); while (by < R && !SOLID[L.get(bc, by)]) by++; P.y = by * T - P.h; }
  wallX = bossCP && f === 99 ? bossCP - 9 * T : cpX ? cpX - 12 * T : -T * 4; liquidY = R * T - 20; tFloor = 0; S.score = S.scoreAt || 0; combo = { n: 0, t: 0 }; texts = []; hitstop = 0; parts = []; crumbleT.clear(); rainbow = []; pops = []; floorPop(f);
  cam.x = Math.max(0, P.x - 120); cam.y = Math.max(0, Math.min(R * T - VH, P.y - VH * .55));
  sprite = spriteSet();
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
  if ((reason === 'spike' || reason === 'enemy' || reason === 'trap') && P.shield > 0 && P.inv <= 0) { P.shield--; P.inv = 1.2; SFX.shield(); P.vy = -300 * P.g; toast('방패가 막아줬어요!'); updateHud(true); return; }
  if (P.inv > 0 && (reason === 'spike' || reason === 'enemy' || reason === 'trap')) return;
  combo = { n: 0, t: 0 };
  P.why = reason; P.mode = 'dead'; P.deadT = 0; S.deaths++; save(); SFX.die(); shake = .35; flash = .25; slow = .45;
  const av = avByKey[S.eq.av]; burst(P.x + 6, P.y + 10, av.pal.slice(0, 5), 26, 170, 3);
}
let slow = 0;
function update(dt) {
  tFloor += dt; P.t += dt;
  const st = stats();
  const th = L.th;
  // wall + liquid
  const base = (30 + L.f * .72) * st.slow;
  const gap = P.x - wallX;
  const rubber = gap > 300 ? (gap - 300) * 1.4 : 0;
  if (tFloor > 1.2 && !bossLock()) wallX += (base + rubber) * dt;
  const lv = (3.4 + L.f * .1) * st.slow * (1 + tFloor / 35);
  if (tFloor > 1.5 && !bossLock()) liquidY -= lv * dt;
  // until a par time that scales with the floor's length, the lava stays just under the ground the player runs on
  { const par = L.door.x / 125 * 1.7 + 12;
    if (tFloor < par) { const c = Math.floor((P.x + 6) / T); let gr = R; for (let y = Math.max(0, Math.floor((P.y + P.h - 2) / T)); y < R; y++) if (SOLID[L.get(c, y)]) { gr = y; break; } if (gr < R) L.lastG = gr; if (L.lastG) { const lim = L.lastG * T + 14; if (liquidY < lim) liquidY += (lim - liquidY) * Math.min(1, dt * 3); } } }
  // movers
  const onM = P.onM; P.onM = null;
  for (const m of L.E.movers) { if (m.kind === 'sink' || m.kind === 'fall' || m.kind === 'lift') { elemMover(m, dt, onM === m); continue; } const nx = m.x0 + (m.ax ? (Math.sin(tFloor * m.spd + m.ph) * .5 + .5) * m.ax : 0); const ny = m.y0 - (m.ay ? (Math.sin(tFloor * m.spd + m.ph) * .5 + .5) * m.ay : 0); m.dx = nx - m.x; m.dy = ny - m.y; m.x = nx; m.y = ny; }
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
  else if (P.mode === 'bubble') bubbleUpdate(dt);
  else if (P.mode === 'swing') swingUpdate(dt);
  else if (P.mode === 'crane') craneUpdate(dt);
  else if (P.mode === 'rail') railUpdate(dt);
  else runUpdate(dt, st);
  if (P.mode !== 'dead' && P.mode !== 'exit') { gadgets(dt); trapsUpdate(dt); elemsUpdate(dt); uniqUpdate(dt); bossUpdate(dt); mimicUpdate(dt); bigTick(dt); }

  // collectibles
  const cx = P.x + P.w / 2, cy = P.y + P.h / 2;
  for (const g of L.E.gems) {
    if (g.taken) continue;
    const dx = cx - g.x - 3, dy = cy - g.y - 3, d = Math.hypot(dx, dy);
    if (st.magnet && d < st.magnet) { g.x += dx / d * 260 * dt; g.y += dy / d * 260 * dt; }
    if (d < 12) { g.taken = true; S.gems++; addScore(10, g.x, g.y - 4); SFX.gem(); burst(g.x + 3, g.y + 3, ['#4cf0ff', '#ffffff'], 6, 60, 1); pops.push({ x: g.x, y: g.y, t: 0 }); updateHud(); bump('hGem'); }
  }
  for (const s of L.E.stars) {
    if (s.taken) continue;
    if (Math.hypot(cx - s.x - 3, cy - s.y - 3) < 13) { s.taken = true; S.stars++; addScore(100, s.x, s.y - 6); SFX.star(); burst(s.x + 3, s.y + 3, ['#ffd23f', '#ffffff'], 14, 90, 2); toast('별 조각!'); updateHud(); }
  }
  // enemies
  if (combo.t > 0) { combo.t -= dt; if (combo.t <= 0) combo.n = 0; }
  for (const e of L.E.foes) {
    e.t += dt;
    if (e.dead) { e.dt += dt; e.vy = (e.vy || -120) + 700 * dt; e.y += e.vy * dt; continue; }
    if (e.type === 'walk') { e.x += e.vx * dt; if (e.x < e.min) { e.x = e.min; e.vx = Math.abs(e.vx); } if (e.x > e.max) { e.x = e.max; e.vx = -Math.abs(e.vx); } }
    else if (e.type === 'chase') chaseUpdate(e, dt);
    else { e.x = e.x0 + Math.sin(e.t * 1.5) * e.ax; e.y = e.y0 + Math.sin(e.t * 3.2) * 7; }
    if (e.x < wallX - 6) { e.dead = true; e.vy = -150; continue; }
    if (P.mode !== 'run') continue;
    const hx = e.x + 1, hy = e.y + (e.type === 'walk' ? 2 : 1), hw = e.type === 'walk' ? 12 : 13, hh = e.type === 'walk' ? 10 : 8;
    if (P.x + P.w > hx && P.x < hx + hw && P.y + P.h > hy && P.y < hy + hh) {
      if (P.g > 0 && P.vy > 0 && P.y + P.h - hy < 9) {
        e.dead = true; e.vy = -60; P.vy = -(input.j ? 400 : 300); P.ground = false; P.bounced = true; P.launched = false; P.jumps = stats().dbl ? 1 : 0; P.sq = .18;
        SFX.stomp(); shake = Math.max(shake, .08); hitstop = .045; burst(hx + 6, hy + 2, [foeCol(L.th)[0], '#ffffff'], 12, 110, 2);
        addScore(50, hx, hy - 8);
      } else die('enemy');
    }
  }
  for (const q of texts) q.t += dt;
  texts = texts.filter(q => q.t < .9);
  // hazards
  if (P.mode !== 'dead') {
    if (P.y + P.h > liquidY + 4) die('liquid');
    else if (P.y > R * T + 40 || P.y < -80 && P.g < 0) die('fall');
    else if (P.mode === 'run' && spikeHit(P.x + 1, P.y + 2, P.w - 2, P.h - 3)) die('spike');
  }
  if (P.mode === 'run' && P.x < wallX) { P.x = wallX; if (boxHit(P.x, P.y, P.w, P.h)) die('wall'); }
  if (P.mode !== 'run' && P.mode !== 'dead' && P.mode !== 'exit' && P.mode !== 'cannon' && P.x < wallX) { if (P.mode === 'bubble') popBubble(P.held); die('wall'); }
  // door
  if (P.mode === 'run' && !(L.E.boss && !L.E.boss.dead) && P.x + P.w > L.door.x + 6 && P.x < L.door.x + 26 && P.y + P.h > L.door.y && P.y < L.door.y + 48) { P.mode = 'exit'; P.exitT = 0; SFX.door(); }
  // trail
  trailEmit(dt);
  // camera
  const tx = Math.max(0, Math.min(L.cols * T - VW, P.x - VW * .3 + P.vx * .25));
  const ty = Math.max(0, Math.min(R * T - VH, P.y - VH * (P.g > 0 ? .55 : .4)));
  cam.x += (tx - cam.x) * Math.min(1, dt * 5); cam.y += (ty - cam.y) * Math.min(1, dt * 5);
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
  let dir = (input.r ? 1 : 0) - (input.l ? 1 : 0);
  if (P.sled) { dir = 1; max = 250; }
  if (dir) P.face = dir;
  const acc = P.sled ? 900 : ice ? 300 : P.ground ? 600 : 460;
  const fric = ice ? 200 : P.ground ? 1700 : 820;
  if (P.boost > 0) { P.boost -= dt; max = Math.max(max, 230); }
  if (P.launched) {
    P.vx += dir * 300 * dt;
  } else if (dir) {
    if (Math.sign(P.vx) !== dir && P.vx !== 0) P.vx += dir * fric * dt;
    P.vx += dir * acc * dt; if (Math.abs(P.vx) > max) P.vx = Math.sign(P.vx) * Math.max(max, Math.abs(P.vx) - fric * dt);
  } else {
    const s = Math.sign(P.vx); P.vx -= s * fric * dt; if (Math.sign(P.vx) !== s) P.vx = 0;
  }
  if (P.boost > 0 && P.ground && !dir) P.vx = Math.max(P.vx, 215);
  // jump
  if (P.ground) { P.coyote = .09; P.jumps = st.dbl ? 1 : 0; } else P.coyote -= dt;
  if (input.jp) P.buf = .12; else P.buf -= dt;
  if (P.buf > 0) {
    if (P.coyote > 0) { P.vy = -st.jump * (sticky ? .72 : 1) * g; P.coyote = 0; P.buf = 0; P.ground = false; SFX.jump(); dust(P.x + 6, g > 0 ? P.y + P.h : P.y, P.face); P.sq = .12; }
    else if (P.jumps > 0) { P.vy = -st.jump * .9 * g; P.jumps--; P.buf = 0; SFX.jump(); burst(P.x + 6, P.y + (g > 0 ? P.h : 0), ['#ffffff'], 6, 60, 1); }
  }
  if (!input.j && P.vy * g < -135 && !P.launched && !P.bounced) P.vy = -135 * g;
  P.vy += st.grav * g * dt; if (P.vy * g > 480) P.vy = 480 * g;
  P.thrust = false;
  if (P.jet > 0 && !P.ground && input.j && g > 0 && P.coyote <= 0) { P.vy = Math.max(P.vy - 1750 * dt, -190); P.jet -= dt; P.thrust = true; P.bounced = true; if (Math.random() < .7) parts.push({ x: P.x + 6 - P.face * 8, y: P.y + 20, vx: (Math.random() - .5) * 30, vy: 120, life: .3, max: .3, col: Math.random() < .5 ? '#ffb000' : '#ff5a00', size: 2, g: 0 }); }
  if (P.sled && P.x > P.sled.end) { P.sled.st = 'done'; P.sled = null; }
  // move X
  const carry = P.ground ? (ft === 12 ? 80 : ft === 13 ? -45 : 0) : 0;
  P.x += (P.vx + carry) * dt;
  if (boxHit(P.x, P.y, P.w, P.h)) {
    if (P.sled && P.vx > 0) { P.sled.st = 'done'; P.sled.end = P.x; P.sled = null; }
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
  // ledges (one-way, normal gravity only); hold S to drop through
  if (P.drop > 0) P.drop -= dt;
  if (g > 0 && P.vy >= 0 && !P.ground && !(P.drop > 0)) {
    const ty = Math.floor((P.y + P.h) / T);
    if (prevBottom <= ty * T + 1 && (isLedge(L.get(Math.floor((P.x + 1) / T), ty)) || isLedge(L.get(Math.floor((P.x + P.w - 1) / T), ty)))) { P.y = ty * T - P.h - .01; P.vy = 0; P.ground = true; P.launched = false; P.bounced = false; }
  }
  if (P.ground && input.d && g > 0) { const ty = Math.floor((P.y + P.h + 1) / T); if (isLedge(L.get(Math.floor((P.x + 1) / T), ty)) || isLedge(L.get(Math.floor((P.x + P.w - 1) / T), ty))) { P.drop = .22; P.ground = false; P.y += 2; } }
  // moving platforms (one-way, normal gravity only)
  if (g > 0 && P.vy >= 0) for (const m of L.E.movers) {
    if (P.x + P.w > m.x && P.x < m.x + m.w && prevBottom <= m.y + 3 + Math.max(0, m.dy) && P.y + P.h >= m.y) { P.y = m.y - P.h - .01; P.vy = 0; P.ground = true; P.launched = false; P.onM = m; P.x += m.dx; if (boxHit(P.x, P.y, P.w, P.h)) P.x -= m.dx; }
  }
  if (P.ground && !wasGround) { P.sq = -.14; if (prevVy * g > 240) { dust(P.x + 6, g > 0 ? P.y + P.h : P.y); dust(P.x + 6, g > 0 ? P.y + P.h : P.y, -P.face); } if (prevVy * g > 440) shake = Math.max(shake, .12); }
  // special tiles on landing
  if (P.ground) {
    const fy2 = g > 0 ? P.y + P.h + 1 : P.y - 1;
    const keys = [P.x + 2, P.x + P.w / 2, P.x + P.w - 2];
    const tt = keys.map(kx => tileAt(kx, fy2));
    if (tt.includes(4) && g > 0) { P.vy = -527 * (1 + .03 * S.up.jump); P.ground = false; P.bounced = true; SFX.spring(); P.sq = .2; burst(P.x + 6, P.y + P.h, ['#ff4d4d', '#ffd23f'], 8, 80, 2); }
    if (tt.includes(10) && g > 0) { P.vy = -Math.max(580, Math.abs(prevVy) * .95) * (input.j ? 1.12 : 1); P.ground = false; P.bounced = true; P.sq = .25; SFX.jelly(); burst(P.x + 6, P.y + P.h, ['#7dffb6', '#ffffff'], 8, 70, 2); }
    keys.forEach((kx, i) => { if (tt[i] === 11) { const k = Math.floor(kx / T) + ',' + Math.floor(fy2 / T); if (!cloudT.has(k)) cloudT.set(k, { t: 0, gone: false }); } });
    if (tt.includes(5)) { if (P.boost <= 0) SFX.boost(); P.boost = .9; P.vx = Math.max(P.vx, 230); }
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
      pl.state = 'fly'; pl.vy = -90; P.mode = 'plane'; P.held = pl; P.g = 1; beep(200, .3, 'sawtooth', .03, 200); toast('점프 키를 누르면 위로!');
    }
  }
}
function cannonUpdate(dt) {
  const c = P.held; c.t += dt;
  P.x = c.x + 8; P.y = c.y - 22;
  if (c.t > .65 || (input.jp && c.t > .12)) {
    c.state = 'fired'; c.t = 0; P.mode = 'run'; P.held = null;
    P.x = c.x + 22; P.y = c.y - 40; P.vx = 270; P.vy = -461; P.launched = true; P.ground = false; P.bounced = true;
    SFX.cannon(); shake = .25; burst(c.x + 30, c.y - 34, ['#ffffff', '#d8d8d8', '#ffb000'], 16, 120, 3);
  }
}
function planeUpdate(dt) {
  const pl = P.held;
  const up = input.j, down = input.d;
  pl.vy += (up ? -680 : down ? 530 : 320) * dt; pl.vy = Math.max(-130, Math.min(130, pl.vy));
  pl.x += 130 * dt; pl.y += pl.vy * dt;
  P.x = pl.x + 7; P.y = pl.y - 13; P.vx = 130; P.vy = pl.vy;
  if (pl.y < 4) { pl.y = 4; pl.vy = 0; }
  if (parts.length < 400 && Math.random() < .5) parts.push({ x: pl.x - 1, y: pl.y + 4, vx: -60, vy: (Math.random() - .5) * 20, life: .4, max: .4, col: 'rgba(255,255,255,.6)', size: 2, g: 0 });
  // crash
  if (boxHit(pl.x + 2, pl.y + 1, 19, 6) || boxHit(P.x + 2, P.y + 2, P.w - 4, 10)) {
    if (P.shield > 0) { P.shield--; SFX.shield(); pl.vy = -pl.vy * .8 - 60; pl.y += pl.vy * dt * 3; toast('방패가 막아줬어요!'); updateHud(true); }
    else { pl.state = 'crash'; P.mode = 'run'; die('crash'); return; }
  }
  if (pl.x > pl.end + 8) {
    pl.state = 'gone'; P.mode = 'run'; P.held = null; P.vx = 120; P.vy = -240; P.ground = false; P.bounced = true; P.launched = false;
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
  if (th.key === 'space' || th.key === 'final' || th.key === 'shadow') { ctx.fillStyle = '#fff'; for (let i = 0; i < 60; i++) { const x = (hash(i, 1) * 1200 - cx * .05) % VW; ctx.globalAlpha = .3 + hash(i, 2) * .7; ctx.fillRect((x + VW) % VW, hash(i, 3) * 260, 1, 1); } ctx.globalAlpha = 1; }
  celestial(cx, cy, th);
  const far = th.rainbow ? 'rgba(255,255,255,.55)' : mixc(th.far, th.sky[1], .35);
  skyline(cx, cy, 0, far, .12);
  const hz = ctx.createLinearGradient(0, VH * .4, 0, VH); hz.addColorStop(0, 'rgba(0,0,0,0)'); hz.addColorStop(1, th.rainbow ? 'rgba(255,255,255,.25)' : th.sky[2] + '55'); ctx.fillStyle = hz; ctx.fillRect(0, 0, VW, VH);
  skyline(cx, cy, 1, th.rainbow ? 'rgba(200,240,255,.8)' : th.far, .3);
  const lights = [], bands = [];
  drawBays(cx, cy, th, lights);
  { const Gb = tg(th); if (Gb.amb[3] < .3) { ctx.globalAlpha = .14; ctx.fillStyle = Gb.back[3]; ctx.fillRect(0, 0, VW, VH); ctx.globalAlpha = .34; ctx.fillStyle = th.rainbow ? '#ffffff' : th.sky[2]; ctx.fillRect(0, 0, VW, VH); } else { ctx.globalAlpha = .38; ctx.fillStyle = Gb.back[3]; ctx.fillRect(0, 0, VW, VH); ctx.globalAlpha = .08; ctx.fillStyle = th.sky[1]; ctx.fillRect(0, 0, VW, VH); } ctx.globalAlpha = 1; }
  // ambient behind
  for (const p of parts) if (p.amb) { ctx.globalAlpha = Math.min(1, p.life); ctx.fillStyle = p.col; ctx.fillRect(Math.round(p.x - cx), Math.round(p.y - cy), p.size, p.size); }
  ctx.globalAlpha = 1;
  // tiles
  const x0 = Math.floor(cx / T), x1 = Math.ceil((cx + VW) / T), y0 = Math.floor(cy / T), y1 = Math.ceil((cy + VH) / T);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) { const v = L.get(tx, ty); if (v) drawTile(tx, ty, v, tx * T - cx, ty * T - cy, th); }
  // props
  const G = tg(th);
  for (const pr of L.E.props || []) drawProp(pr, cx, cy, G, lights);
  // movers
  for (const m of L.E.movers) { const mx = Math.round(m.x - cx), my = Math.round(m.y - cy); if (m.kind) { drawElemMover(m, mx, my, th); continue; } ctx.fillStyle = '#1a1423'; ctx.fillRect(mx - 1, my - 1, m.w + 2, 10); ctx.fillStyle = th.tile[1]; ctx.fillRect(mx, my, m.w, 8); ctx.fillStyle = th.tile[2]; ctx.fillRect(mx, my, m.w, 2); for (let i = 4; i < m.w; i += 8) { ctx.fillStyle = '#ffd23f'; ctx.fillRect(mx + i, my + 4, 3, 2); } }
  // door
  drawDoor(L.door.x - cx, L.door.y - cy, th);
  // collectibles
  const bob = Math.round(Math.sin(tFloor * 4) * 1.5);
  for (const g of L.E.gems) if (!g.taken) { drawMap(GEM, GEMP, g.x - cx, g.y - cy + bob, false); if (hash(g.x | 0, Math.floor(tFloor * 4)) > .9) { ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(g.x - cx + 5), Math.round(g.y - cy + bob - 2), 1, 3); ctx.fillRect(Math.round(g.x - cx + 4), Math.round(g.y - cy + bob - 1), 3, 1); } }
  for (const q of pops) { q.t += 1 / 60; ctx.globalAlpha = Math.max(0, 1 - q.t * 2); ctx.fillStyle = '#ffffff'; const yy = Math.round(q.y - cy - q.t * 30); ctx.fillRect(Math.round(q.x - cx), yy, 3, 1); ctx.fillRect(Math.round(q.x - cx + 1), yy - 1, 1, 3); ctx.fillRect(Math.round(q.x - cx + 5), yy - 1, 1, 3); } ctx.globalAlpha = 1; pops = pops.filter(q => q.t < .5);
  for (const s of L.E.stars) if (!s.taken) { ctx.globalAlpha = .35 + .2 * Math.sin(tFloor * 6); ctx.fillStyle = '#ffd23f'; ctx.fillRect(s.x - cx - 2, s.y - cy - 2 + bob, 11, 11); ctx.globalAlpha = 1; drawMap(STAR, STARP, s.x - cx, s.y - cy + bob, false); }
  drawGadgets(cx, cy, th, lights);
  drawTraps(cx, cy);
  drawElems(cx, cy, lights);
  drawUniq(cx, cy, lights);
  drawBoss(cx, cy, lights);
  drawMimics(cx, cy, lights);
  for (const e of L.E.foes) drawFoe(e, cx, cy, th);
  for (const o of L.E.orbs) drawOrb(o.x - cx, o.y - cy, o.dir);
  for (const c of L.E.cannons) drawCannon(c.x - cx, c.y - cy, c);
  // speed lines
  if (P.mode === 'run' && (P.boost > 0 || P.launched) || P.mode === 'plane') { ctx.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 4; i++) { const ly = Math.round(P.y - cy + 2 + hash(i, Math.floor(tFloor * 20)) * 18); const lx = Math.round(P.x - cx - 14 - hash(i + 7, Math.floor(tFloor * 20)) * 30); ctx.fillRect(lx, ly, 10 + i * 3, 1); } }
  // player
  if (P.mode !== 'dead') drawPlayer(cx, cy);
  drawGadgetsFront(cx, cy, lights);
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
  // lighting
  if (P && !P.hidden) lights.push({ x: P.x + 6 - cx, y: P.y + 8 - cy, r: th.dark ? 96 : 64, i: 1 });
  for (const g of L.E.gems) if (!g.taken && g.x - cx > -10 && g.x - cx < VW + 10) lights.push({ x: g.x + 3 - cx, y: g.y + 3 - cy, r: 10, i: .4, c: '#4cf0ff', a: .18 });
  for (const s of L.E.stars) if (!s.taken) lights.push({ x: s.x + 3 - cx, y: s.y + 3 - cy, r: 28, i: .9, c: '#ffd23f', a: .3 });
  for (const o of L.E.orbs) lights.push({ x: o.x - cx, y: o.y - cy, r: 34, i: .9, c: '#c77dff', a: .3 });
  lights.push({ x: L.door.x + 16 - cx, y: L.door.y + 20 - cy, r: 80, i: 1, c: '#ffe08a', a: .3 });
  if (G.liqGlow) bands.push({ y: Math.round(liquidY - cy), h: 110 }); else bands.push({ y: Math.round(liquidY - cy), h: 40 });
  if (wallX - cx > -12) bands.push({ vert: true, x: Math.round(wallX - cx), w: 80 });
  lightPass(th, lights, bands);
  drawVignette();
  // score popups
  ctx.textAlign = 'center'; ctx.font = '10px Jua, sans-serif';
  for (const q of texts) { const a = Math.max(0, 1 - q.t / .9); ctx.globalAlpha = a; const yy = Math.round(q.y - cy - q.t * 26); ctx.fillStyle = '#1a1423'; ctx.fillText(q.s, Math.round(q.x - cx) + 4, yy + 1); ctx.fillStyle = q.big ? '#ffd23f' : '#ffffff'; ctx.fillText(q.s, Math.round(q.x - cx) + 3, yy); }
  ctx.globalAlpha = 1; ctx.textAlign = 'left';
  if (flash > 0) { ctx.fillStyle = `rgba(255,255,255,${flash * 2})`; ctx.fillRect(0, 0, VW, VH); flash -= 1 / 60; }
  // danger overlay
  const d = Math.max(0, 1 - (P.x - wallX) / 110);
  const dEl = $('danger'), dTh = THEMES[themeIdx(L.f)], dc = dTh.rainbow ? '#ff595e' : dTh.liquid[1];
  if (dEl.dataset.c !== dc) { dEl.dataset.c = dc; dEl.style.background = `linear-gradient(90deg,${dc}99,transparent)`; }
  dEl.style.opacity = screen === 'play' ? d.toFixed(2) : 0;
  if (screen === 'play') { const w = Math.max(0, Math.min(1, 1 - (P.x - wallX) / 320)); const el = $('hWave'); el.style.width = (w * 100).toFixed(0) + '%'; el.parentNode.classList.toggle('hot', w > .72); }
}
function celestial(cx, cy, th) {
  if (th.sun) { const [col, r, yy] = th.sun; const sx = VW * .72 - cx * .02, sy = VH * yy - cy * .05; ctx.globalAlpha = .25; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(sx | 0, sy | 0, r * 1.6, 0, 7); ctx.fill(); ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(sx | 0, sy | 0, r, 0, 7); ctx.fill(); if (th.ring) { ctx.strokeStyle = '#ffd6a8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(sx | 0, sy | 0, r * 1.8, r * .45, -.3, 0, 7); ctx.stroke(); } }
  if (th.rays) { ctx.fillStyle = 'rgba(180,230,255,.07)'; for (let i = 0; i < 5; i++) { const x = ((i * 130 - cx * .1) % 600 + 600) % 600 - 60; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 40, 0); ctx.lineTo(x + 120 + 20 * Math.sin(tFloor + i), VH); ctx.lineTo(x + 50, VH); ctx.fill(); } }
  if (th.arc) { const cols = ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93']; ctx.globalAlpha = .35; cols.forEach((c, i) => { ctx.strokeStyle = c; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(VW * .6 - cx * .03, VH + 40, 230 - i * 6, Math.PI, 0); ctx.stroke(); }); ctx.globalAlpha = 1; }
  if (th.wish) { const sx = VW * .5 - cx * .01, sy = 40 - cy * .02; const p = 1 + .15 * Math.sin(tFloor * 3); const gr = ctx.createRadialGradient(sx, sy, 2, sx, sy, 60 * p); gr.addColorStop(0, 'rgba(255,240,170,.8)'); gr.addColorStop(1, 'rgba(255,210,63,0)'); ctx.fillStyle = gr; ctx.fillRect(sx - 70, sy - 70, 140, 140); drawMap(STAR, STARP, sx - 3, sy - 3, false); }
}
function skyline(cx, cy, layer, col, k) {
  const th = L.th; const arr = L.sky[layer % 2]; const base = VH - 18 - layer * 4 + Math.round(-cy * k * .35) + (layer === 2 ? 30 : 0);
  ctx.fillStyle = col;
  const w = [40, 26, 54][layer];
  for (let i = -1; i < VW / w + 2; i++) {
    const idx = ((Math.floor((cx * k) / w) + i) % arr.length + arr.length) % arr.length; const v = arr[(idx + layer * 7) % arr.length];
    const x = i * w - (cx * k) % w; const hgt = (layer === 2 ? 14 : 30) + v * [110, 70, 40][layer];
    const s = th.sil; const top = base - hgt;
    if (s === 'peaks' || s === 'snowpeaks') { for (let j = 0; j < w; j += 2) { const t = 1 - Math.abs(j - w / 2) / (w / 2); ctx.fillRect(Math.round(x + j), Math.round(base - hgt * t), 2, Math.ceil(hgt * t) + 80); if (s === 'snowpeaks' && layer < 2 && t > .72) { ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(x + j), Math.round(base - hgt * t), 2, 3 + (j % 4 ? 0 : 2)); ctx.fillStyle = col; } } if (s === 'peaks' && layer === 0 && v > .65) { ctx.fillStyle = '#ff6a1a'; ctx.fillRect(Math.round(x + w / 2 - 3), Math.round(top), 6, 2); ctx.globalAlpha = .4 + .3 * Math.sin(tFloor * 2 + i); ctx.fillRect(Math.round(x + w / 2 - 1), Math.round(top - 8), 2, 8); ctx.globalAlpha = 1; ctx.fillStyle = col; } }
    else if (s === 'dunes' || s === 'clouds') { for (let j = 0; j < w; j += 2) { const t = Math.sin(j / w * Math.PI); ctx.fillRect(Math.round(x + j), Math.round(base - hgt * .6 * t - 10), 2, 200); } if (s === 'dunes' && layer === 0 && v > .8) { for (let j = 0; j < 20; j += 2) ctx.fillRect(Math.round(x + 10 + j), Math.round(top + 20 + Math.abs(j - 10)), 2, 80); } }
    else if (s === 'kelp' || s === 'trees') { const sway = s === 'kelp' ? Math.round(Math.sin(tFloor * 1.5 + i) * 2) : 0; for (let j = 0; j < hgt; j += 2) ctx.fillRect(Math.round(x + w / 2 - 2 + (s === 'kelp' ? Math.sin(j / 9 + tFloor + i) * 2 : 0)), Math.round(top + j), 4, 2); for (let j = 4; j < hgt; j += 10) ctx.fillRect(Math.round(x + w / 2 + (j % 20 ? 2 : -8) + sway), Math.round(top + j), 6, 2); ctx.fillRect(Math.round(x), Math.round(base - 8), w, 100); }
    else if (s === 'lollipop') { ctx.fillRect(Math.round(x + w / 2 - 1), Math.round(top + 10), 2, hgt + 60); ctx.beginPath(); ctx.arc(Math.round(x + w / 2), Math.round(top + 8), 9 - layer * 2, 0, 7); ctx.fill(); ctx.fillRect(Math.round(x), Math.round(base - 6), w, 100); }
    else if (s === 'chimneys' || s === 'pillars' || s === 'spires') { const cw = s === 'spires' ? 8 : 14; ctx.fillRect(Math.round(x + 4), Math.round(top), cw, hgt + 80); if (s === 'spires') ctx.fillRect(Math.round(x + 7), Math.round(top - 10), 2, 10); if (s === 'pillars') { ctx.fillRect(Math.round(x + 1), Math.round(top), cw + 6, 4); } if (s === 'chimneys' && layer === 0 && v > .5) { ctx.globalAlpha = .25; ctx.fillStyle = '#c8c8d0'; const st = (tFloor * 8 + i * 13) % 30; ctx.fillRect(Math.round(x + 6), Math.round(top - 6 - st), 8, 6); ctx.globalAlpha = 1; ctx.fillStyle = col; } if (s === 'chimneys' || s === 'pillars') { ctx.fillStyle = mixc(col, th.glow, .5); if (v > .4) ctx.fillRect(Math.round(x + 8), Math.round(top + 10), 2, 2); ctx.fillStyle = col; } ctx.fillRect(Math.round(x), Math.round(base - 20), w, 100); }
    else if (s === 'planets') { if (layer === 0 && v > .75) { ctx.beginPath(); ctx.arc(Math.round(x + w / 2), Math.round(60 + v * 40), 8 + v * 8, 0, 7); ctx.fill(); } else if (layer > 0) { for (let j = 0; j < w; j += 2) ctx.fillRect(Math.round(x + j), Math.round(base - 8 - v * 18 * Math.sin(j / w * Math.PI)), 2, 100); } }
  }
}
// ------------------------------------------------------------------ graphics v2: architecture, materials, lighting
const THEME_G = {
  lava: { amb: [22, 4, 6, .6], back: ['#3b1a1a', '#22090b', '#5a2420', '#140506'], win: 'arch', open: false, prop: 'torch', light: '#ff9a3d', mat: 'block', top: 'ember', liqGlow: true, ledge: ['#ffb36b', '#6e3a22', '#3a1a10'] },
  ocean: { amb: [0, 10, 30, .5], back: ['#1d4656', '#0f2d3b', '#2c6478', '#081923'], win: 'round', open: true, prop: 'lantern', light: '#8ff0ff', mat: 'stone', top: 'moss', liqGlow: false, ledge: ['#9fe3d6', '#3d6a6a', '#1c3a3e'] },
  poison: { amb: [6, 16, 4, .55], back: ['#34402a', '#1e2618', '#4a5a38', '#10150c'], win: 'arch', open: true, prop: 'mushroom', light: '#c6ff6b', mat: 'stone', top: 'moss', liqGlow: true, ledge: ['#b4d67a', '#5a4a2e', '#2e2416'] },
  snow: { amb: [20, 34, 70, .18], back: ['#a9c3df', '#7f9cc0', '#d6e8f8', '#5a7aa0'], win: 'arch', open: true, prop: 'lantern', light: '#ffe6a0', mat: 'ice', top: 'snow', ledge: ['#ffffff', '#8fb6d8', '#4f6f96'] },
  desert: { amb: [44, 18, 4, .2], back: ['#ecd2a0', '#d2ad78', '#fae8c2', '#ab8656'], win: 'rect', open: true, prop: 'brazier', light: '#ffc46b', mat: 'block', top: 'sand', ledge: ['#ffd9a0', '#a8743d', '#5e3c1e'] },
  candy: { amb: [50, 0, 34, .1], back: ['#efb0d2', '#d98cb8', '#ffd6ea', '#a95c88'], win: 'round', open: true, prop: 'candle', light: '#fff0c8', mat: 'wafer', top: 'frost', ledge: ['#fff0f8', '#8f5130', '#5a2e18'] },
  factory: { amb: [6, 8, 12, .55], back: ['#3c434e', '#262b33', '#566070', '#16191e'], win: 'grate', open: false, prop: 'lamp', light: '#ffd56b', mat: 'metal', top: 'hazard', liqGlow: false, ledge: ['#c9d1da', '#5a6270', '#2c3038'] },
  space: { amb: [4, 2, 18, .58], back: ['#2c2c44', '#1a1a2c', '#40405e', '#0e0e1a'], win: 'round', open: false, prop: 'neon', light: '#b48cff', mat: 'metal', top: 'trim', liqGlow: true, ledge: ['#e0d4ff', '#4a4a6a', '#22223a'] },
  shadow: { amb: [6, 2, 16, .64], back: ['#281d3c', '#170f24', '#3a2a54', '#0b0712'], win: 'point', open: false, prop: 'candle', light: '#d2a8ff', mat: 'block', top: 'trim', liqGlow: false, ledge: ['#a88ae0', '#3e2f5c', '#1c1430'] },
  rainbow: { amb: [0, 0, 0, 0], back: ['#eef0ff', '#cdd4f2', '#ffffff', '#a2acd8'], win: 'point', open: true, prop: 'crystal', light: '#ffffff', mat: 'marble', top: 'cloud', liqGlow: true, ledge: ['#ffffff', '#c8d0f0', '#8a94c8'] },
  final: { amb: [12, 8, 0, .5], back: ['#3e3422', '#241e12', '#62502c', '#120e08'], win: 'arch', open: false, prop: 'brazier', light: '#ffd23f', mat: 'block', top: 'gold', liqGlow: true, ledge: ['#ffe680', '#8a6a2a', '#4a3812'] },
};
const tg = th => THEME_G[th.key];

// --- shapes for windows (pixel inside test)
function inWin(shape, x, y, w, h, px, py, m) {
  x -= m; y -= m; w += m * 2; h += m * 2;
  if (px < x || px >= x + w || py < y || py >= y + h) return false;
  const cxw = x + w / 2;
  if (shape === 'round') { const r = w / 2; return (px + .5 - cxw) ** 2 + (py + .5 - (y + r)) ** 2 <= r * r; }
  if (shape === 'arch') { const r = w / 2; if (py >= y + r) return true; return (px + .5 - cxw) ** 2 + (py + .5 - (y + r)) ** 2 <= r * r; }
  if (shape === 'point') { const sy = y + w * .87; if (py >= sy) return true; return (px + .5 - x) ** 2 + (py + .5 - sy) ** 2 <= w * w && (px + .5 - x - w) ** 2 + (py + .5 - sy) ** 2 <= w * w; }
  return true; // rect, grate
}

// --- back wall material
function backMaterial(g, G, W, H, r) {
  const [b0, b1, b2, b3] = G.back;
  g.fillStyle = b0; g.fillRect(0, 0, W, H);
  const brick = (x, y, w, h, base) => { g.fillStyle = base; g.fillRect(x, y, w, h); g.fillStyle = b2; g.fillRect(x, y, w, 1); g.fillRect(x, y, 1, h); g.fillStyle = b3; g.fillRect(x, y + h - 1, w, 1); g.fillRect(x + w - 1, y, 1, h); };
  const tint = () => r() < .3 ? mixc(b0, b2, .2) : r() < .3 ? mixc(b0, b3, .25) : b0;
  if (G.mat === 'block') { for (let y = 0, row = 0; y < H; y += 10, row++) for (let x = row % 2 ? -10 : 0; x < W; x += 20) brick(x, y, 20, 10, tint()); }
  else if (G.mat === 'stone') { for (let y = 0; y < H; y += 12) { let x = -(r() * 10 | 0); while (x < W) { const w = 12 + (r() * 12 | 0); brick(x, y, w, 12, tint()); g.fillStyle = b1; g.fillRect(x, y, 1, 1); g.fillRect(x + w - 1, y + 11, 1, 1); x += w; } } }
  else if (G.mat === 'ice') { for (let y = 0, row = 0; y < H; y += 14, row++) for (let x = row % 2 ? -14 : 0; x < W; x += 28) { brick(x, y, 28, 14, tint()); g.fillStyle = b2; for (let k = 0; k < 6; k++) g.fillRect(x + 4 + k, y + 9 - k, 1, 1); } }
  else if (G.mat === 'wafer') { g.fillStyle = b1; for (let y = 0; y < H; y += 8) g.fillRect(0, y, W, 2); for (let x = 0; x < W; x += 8) g.fillRect(x, 0, 2, H); g.fillStyle = b2; for (let y = 2; y < H; y += 8) for (let x = 2; x < W; x += 8) g.fillRect(x, y, 6, 1); }
  else if (G.mat === 'metal') { for (let y = 0, row = 0; y < H; y += 24, row++) for (let x = row % 2 ? -16 : 0; x < W; x += 32) { brick(x, y, 32, 24, tint()); g.fillStyle = b3; for (const [a, b] of [[3, 3], [28, 3], [3, 20], [28, 20]]) g.fillRect(x + a, y + b, 1, 1); if (r() < .25) { g.fillStyle = b1; for (let k = 0; k < 4; k++) g.fillRect(x + 9, y + 7 + k * 3, 14, 1); } } }
  else if (G.mat === 'marble') { for (let y = 0, row = 0; y < H; y += 16, row++) for (let x = row % 2 ? -16 : 0; x < W; x += 32) { brick(x, y, 32, 16, tint()); g.fillStyle = mixc(b0, '#b8a8e8', .35); let vx = x + (r() * 28 | 0); for (let k = 0; k < 14; k++) { g.fillRect(vx, y + 1 + k, 1, 1); vx += r() < .5 ? 1 : -1; } } }
  // grime toward the bottom
  for (let y = 0; y < H; y += 2) { const a = Math.max(0, (y - H * .45) / H) * .5; if (a > 0) { g.fillStyle = `rgba(0,0,0,${a.toFixed(3)})`; g.fillRect(0, y, W, 2); } }
}
const BW = 112;
const bayCache = {};
function bays(th) {
  if (bayCache[th.key]) return bayCache[th.key];
  const G = tg(th); const [b0, b1, b2, b3] = G.back; const H = R * T;
  const out = [];
  for (let v = 0; v < 4; v++) {
    const r = mulberry(th.key.length * 977 + v * 31 + 3);
    const c = document.createElement('canvas'); c.width = BW; c.height = H; const g = c.getContext('2d');
    backMaterial(g, G, BW, H, r);
    const wy = G.open ? 150 : 74;
    const wins = v === 2 ? [] : v === 3 ? [[26, wy + 16, 24, G.win === 'round' ? 24 : 56], [64, wy + 16, 24, G.win === 'round' ? 24 : 56]] : [[32, wy, 50, G.win === 'round' ? 50 : 120]];
    const img = g.getImageData(0, 0, BW, H); const d = img.data;
    const put = (px, py, col, a = 255) => { const i = (py * BW + px) * 4; const n = parseInt(col.slice(1), 16); d[i] = n >> 16; d[i + 1] = n >> 8 & 255; d[i + 2] = n & 255; d[i + 3] = a; };
    for (const [x, y, w, h] of wins) {
      for (let py = y - 6; py < y + h + 6; py++) for (let px = x - 6; px < x + w + 6; px++) {
        if (px < 0 || px >= BW || py < 0 || py >= H) continue;
        if (inWin(G.win, x, y, w, h, px, py, 0)) put(px, py, '#000000', 0);
        else if (inWin(G.win, x, y, w, h, px, py, 2)) put(px, py, b3);
        else if (inWin(G.win, x, y, w, h, px, py, 4)) put(px, py, mixc(b0, b2, .55));
        else if (inWin(G.win, x, y, w, h, px, py, 5)) put(px, py, b3);
      }
    }
    // ruined top for open-air themes
    if (G.open) {
      let top = 90 + (r() * 40 | 0);
      for (let px = 0; px < BW; px += 4) {
        top = Math.max(60, Math.min(140, top + ((r() * 3 | 0) - 1) * 6)); if (px < 16) top = Math.min(top, 70);
        for (let py = 0; py < top && py < H; py++) for (let k = 0; k < 4; k++) if (px + k < BW) put(px + k, py, '#000000', 0);
        for (let k = 0; k < 4; k++) if (px + k < BW) { put(px + k, top, b2); put(px + k, top + 1, mixc(b0, b2, .4)); }
      }
    }
    g.putImageData(img, 0, 0);
    // pillar
    const pc = mixc(b0, b2, .3);
    if (G.mat === 'metal') { g.fillStyle = b3; g.fillRect(0, 0, 14, H); g.fillStyle = pc; g.fillRect(1, 0, 2, H); g.fillRect(11, 0, 2, H); for (let y = 0; y < H; y += 16) for (let k = 0; k < 8; k++) { g.fillRect(3 + k, y + k * 2, 1, 2); g.fillRect(10 - k, y + k * 2, 1, 2); } }
    else if (G.mat === 'wafer') { for (let y = 0; y < H; y += 2) { g.fillStyle = Math.floor(y / 8) % 2 ? '#ff5d8f' : '#ffffff'; g.fillRect(2, y, 10, 2); } g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(10, 0, 2, H); }
    else { g.fillStyle = b3; g.fillRect(0, 0, 15, H); g.fillStyle = pc; g.fillRect(1, 0, 12, H); g.fillStyle = b2; g.fillRect(2, 0, 2, H); g.fillStyle = b1; g.fillRect(10, 0, 3, H); for (let y = 0; y < H; y += 24) { g.fillStyle = b1; g.fillRect(1, y, 12, 1); } g.fillStyle = b3; g.fillRect(0, 136, 15, 4); g.fillStyle = b2; g.fillRect(0, 136, 15, 1); }
    // decor
    decor(g, th, G, v, wins, r, H);
    out.push({ c, wins });
  }
  bayCache[th.key] = out; return out;
}
function decor(g, th, G, v, wins, r, H) {
  const [b0, b1, b2, b3] = G.back; const k = th.key;
  const px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  if (k === 'lava' || k === 'shadow' || k === 'final') { // hanging chains
    for (const cxp of [24 + (r() * 60 | 0)]) { const len = 30 + (r() * 50 | 0); for (let y = 0; y < len; y += 4) { px(cxp, y, 2, 3, '#1a1423'); px(cxp, y, 1, 2, mixc(b2, '#9aa0aa', .5)); } }
  }
  if (k === 'lava') for (let i = 0; i < 3; i++) { let x = 20 + (r() * 80 | 0), y = 200 + (r() * 120 | 0); for (let j = 0; j < 18; j++) { px(x, y, 1, 2, j % 5 ? '#ff6a1a' : '#ffd23f'); y += 2; x += r() < .5 ? -1 : 1; } }
  if (k === 'ocean') for (let i = 0; i < 4; i++) { const x = 16 + (r() * 90 | 0); const len = 40 + (r() * 80 | 0); for (let y = 0; y < len; y += 2) px(x + Math.round(Math.sin(y / 8 + i) * 2), H - 40 - y, 2, 2, y % 6 ? '#2f8f62' : '#3fbf7f'); }
  if (k === 'poison') for (let i = 0; i < 4; i++) { const x = 16 + (r() * 90 | 0); const len = 20 + (r() * 70 | 0); for (let y = 0; y < len; y += 2) { px(x, 70 + y + (G.open ? 60 : 0), 1, 2, '#4d7a1f'); if (y % 8 === 0) px(x + (y % 16 ? 1 : -2), 70 + y + (G.open ? 60 : 0), 2, 1, '#7ab33a'); } }
  if (k === 'snow') for (const [x, y, w] of wins.map(w => [w[0] - 4, w[1] + w[3] + 5, w[2] + 8])) for (let i = 0; i < w; i += 3) { const l = 2 + (r() * 6 | 0); for (let j = 0; j < l; j++) px(x + i + (j > l / 2 ? 1 : 0), y + j, j > l / 2 ? 1 : 2, 1, j < 2 ? '#ffffff' : '#cfe8ff'); }
  if (k === 'desert') for (let row = 0; row < 3; row++) { const y = (G.open ? 200 : 60) + row * 14 + (v === 2 ? 0 : 140); for (let x = 22; x < BW - 8; x += 9) { const s = r() * 4 | 0; px(x, y, 1, 6, b3); if (s === 0) px(x + 1, y, 3, 1, b3); if (s === 1) px(x + 1, y + 3, 3, 1, b3); if (s === 2) { px(x + 2, y + 1, 2, 2, b3); } } }
  if (k === 'candy') for (let i = 0; i < 18; i++) px(16 + (r() * 92 | 0), 120 + (r() * 200 | 0), 2, 1, ['#ff5d8f', '#4cc9f0', '#ffd23f', '#8ac926', '#ffffff'][i % 5]);
  if (k === 'factory') { for (const y of [40, 230]) { px(14, y, BW - 14, 8, '#1a1d22'); px(14, y + 1, BW - 14, 6, '#6b7280'); px(14, y + 1, BW - 14, 2, '#9aa5b1'); for (let x = 30; x < BW; x += 40) { px(x, y - 1, 6, 10, '#1a1d22'); px(x + 1, y, 4, 8, '#8a94a2'); } } for (let x = 14; x < BW; x += 8) { px(x, 300, 4, 6, '#ffcc33'); px(x + 4, 300, 4, 6, '#1a1d22'); } }
  if (k === 'space') { for (let i = 0; i < 6; i++) px(20 + (r() * 85 | 0), 220 + (r() * 90 | 0), 2, 2, ['#7cf5ff', '#ff7ab6', '#b48cff'][i % 3]); px(14, 210, BW - 14, 2, '#0e0e1a'); }
  if (k === 'rainbow') for (const [x, y, w, h] of wins) { const cols = ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93']; g.globalAlpha = .35; for (let py = y; py < y + h; py += 1) for (let pxx = x; pxx < x + w; pxx += 1) if (inWin(G.win, x, y, w, h, pxx, py, 0)) { g.fillStyle = cols[Math.floor((pxx - x) / 10 + (py - y) / 14) % 5]; g.fillRect(pxx, py, 1, 1); } g.globalAlpha = 1; g.fillStyle = '#a2acd8'; for (let py = y; py < y + h; py++) for (let pxx = x; pxx < x + w; pxx++) if (inWin(G.win, x, y, w, h, pxx, py, 0) && ((pxx - x) % 10 === 0 || (py - y) % 14 === 0)) g.fillRect(pxx, py, 1, 1); }
  if (v === 2 && (k === 'lava' || k === 'shadow' || k === 'final' || k === 'desert' || k === 'poison')) { // banner
    const bc = { lava: ['#8a1d0e', '#ffb000'], shadow: ['#3b1f5e', '#c8a0ff'], final: ['#8a1d1d', '#ffd23f'], desert: ['#2a5a8a', '#ffe0a0'], poison: ['#3d2a5a', '#c6ff6b'] }[k];
    const x = 44, y = G.open ? 160 : 70; px(x - 4, y - 3, 34, 3, '#1a1423'); px(x - 4, y - 3, 34, 1, b2);
    for (let j = 0; j < 90; j++) { const w = j > 80 ? 26 - (j - 80) * 2 : 26; px(x + (26 - w) / 2, y + j, w, 1, j % 2 ? bc[0] : mixc(bc[0], '#000000', .1)); }
    px(x, y, 2, 80, mixc(bc[0], '#ffffff', .15)); px(x + 9, y + 30, 8, 8, bc[1]); px(x + 11, y + 28, 4, 12, bc[1]); px(x + 7, y + 32, 12, 4, bc[1]);
  }
}
function drawSconce(x, y, G, t, i) {
  const f = Math.floor(t * 10 + i * 3) % 3;
  const p = G.prop;
  if (p === 'lamp' || p === 'neon') { ctx.fillStyle = '#1a1423'; ctx.fillRect(x - 3, y - 4, 7, 6); ctx.fillStyle = G.light; ctx.fillRect(x - 2, y - 3, 5, 3); ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 1, y - 3, 2, 1); return; }
  if (p === 'crystal') { ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 1, y - 6, 3, 6); ctx.fillStyle = '#c8b8ff'; ctx.fillRect(x, y - 5, 1, 4); return; }
  ctx.fillStyle = '#1a1423'; ctx.fillRect(x - 3, y, 7, 3); ctx.fillRect(x - 1, y + 3, 3, 3);
  ctx.fillStyle = '#6b5a4a'; ctx.fillRect(x - 2, y + 1, 5, 1);
  const fc = G.light; ctx.fillStyle = mixc(fc, '#ff3d00', .35); ctx.fillRect(x - 2, y - 3 - f, 5, 3 + f);
  ctx.fillStyle = fc; ctx.fillRect(x - 1, y - 5 - f, 3, 4 + f); ctx.fillStyle = '#fff6d6'; ctx.fillRect(x, y - 3, 1, 2);
}
function drawBays(cx, cy, th, lights) {
  const set = bays(th); const G = tg(th); const k = .55; const ox = cx * k; const oy = Math.round(-cy * k);
  for (let i = Math.floor(ox / BW); i * BW - ox < VW; i++) {
    const v = Math.floor(hash(i, 77) * 4); const b = set[v]; const x = Math.round(i * BW - ox);
    ctx.drawImage(b.c, x, oy);
    const sy = oy + (G.open ? 190 : 150);
    drawSconce(x + 7, sy, G, tFloor, i);
    lights.push({ x: x + 7, y: sy - 4, r: 44, i: .7, c: G.light, a: .35 });
    for (const w of b.wins) lights.push({ x: x + w[0] + w[2] / 2, y: oy + w[1] + w[3] * .45, r: 40, i: .3 });
  }
}
// --- foreground props (world space)
function drawProp(pr, cx, cy, G, lights) {
  const x = Math.round(pr.x - cx), y = Math.round(pr.y - cy); if (x < -30 || x > VW + 30) return;
  const t = tFloor, f = Math.floor(t * 9 + pr.x) % 3, k = '#1a1423';
  const R_ = (a, b, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x + a, y + b, w, h); };
  let ly = y - 20, lr = 70;
  switch (G.prop) {
    case 'torch': R_(-2, -16, 4, 16, k); R_(-1, -15, 2, 15, '#6e4a2e'); R_(-3, -19, 6, 4, k); R_(-2, -18, 4, 2, '#8a5a30'); R_(-2, -23 - f, 5, 5 + f, '#ff5a00'); R_(-1, -25 - f, 3, 5, '#ffb000'); R_(0, -21, 1, 2, '#fff3b0'); ly = y - 22; break;
    case 'lantern': R_(-1, -26, 2, 26, k); R_(-1, -26, 8, 2, k); R_(4, -24, 6, 9, k); R_(5, -23, 4, 7, G.light); R_(6, -22, 1, 3, '#ffffff'); ly = y - 20; break;
    case 'mushroom': R_(-1, -8, 3, 8, '#e8dcc0'); R_(-6, -13, 13, 5, k); R_(-5, -12, 11, 4, '#a259ff'); R_(-3, -12, 2, 1, '#e0b8ff'); R_(2, -11, 2, 1, '#e0b8ff'); R_(5, -5, 2, 5, '#e8dcc0'); R_(3, -8, 6, 3, '#7a3fd0'); ly = y - 10; lr = 54; break;
    case 'brazier': R_(-5, -4, 2, 4, k); R_(4, -4, 2, 4, k); R_(-7, -9, 15, 5, k); R_(-6, -8, 13, 3, '#8a6a2a'); R_(-6, -8, 13, 1, '#ffd23f'); R_(-5, -13 - f, 11, 5 + f, '#ff5a00'); R_(-3, -16 - f, 7, 6, '#ffb000'); R_(-1, -12, 3, 3, '#fff3b0'); ly = y - 14; break;
    case 'candle': for (const [a, h, c] of [[-5, 8, '#fff0f8'], [0, 12, '#ffd6ea'], [5, 6, '#fff0f8']]) { R_(a - 1, -h, 4, h, k); R_(a, -h + 1, 2, h - 1, G.key === 'shadow' ? '#cfc4e8' : c); R_(a, -h - 3 - (f === 1 ? 1 : 0), 2, 3, '#ffb000'); R_(a, -h - 2, 1, 1, '#ffffff'); } ly = y - 14; lr = 58; break;
    case 'lamp': R_(-1, -30, 3, 30, k); R_(0, -30, 1, 30, '#6b7280'); R_(-6, -33, 13, 4, k); R_(-5, -32, 11, 2, '#9aa5b1'); R_(-4, -30, 9, 2, G.light); ly = y - 26; ctx.globalAlpha = .12; ctx.fillStyle = G.light; ctx.beginPath(); ctx.moveTo(x - 4, y - 29); ctx.lineTo(x + 5, y - 29); ctx.lineTo(x + 18, y); ctx.lineTo(x - 17, y); ctx.fill(); ctx.globalAlpha = 1; break;
    case 'neon': R_(-1, -24, 3, 24, k); R_(-1, -24, 3, 18, (Math.floor(t * 2 + pr.x) % 7) ? G.light : '#3a2a5a'); R_(0, -23, 1, 16, '#ffffff'); ly = y - 16; break;
    case 'crystal': R_(-4, -10, 4, 10, '#c8b8ff'); R_(-3, -12, 2, 2, '#ffffff'); R_(0, -14, 4, 14, '#ffd6f0'); R_(1, -16, 2, 2, '#ffffff'); R_(4, -8, 3, 8, '#a8e8ff'); R_(-4, -10, 1, 10, '#ffffff'); ly = y - 10; lr = 60; break;
  }
  lights.push({ x, y: ly, r: lr, i: 1, c: G.light, a: .45 });
}
// --- lighting (half resolution, stepped rings)
const LK = 2, LW = VW / LK, LH = VH / LK;
const lightCv = document.createElement('canvas'); lightCv.width = LW; lightCv.height = LH; const lctx = lightCv.getContext('2d');
const glowCv = document.createElement('canvas'); glowCv.width = LW; glowCv.height = LH; const gctx = glowCv.getContext('2d');
function ring(g, x, y, r, n, alpha) { for (let i = 0; i < n; i++) { const rr = Math.max(1, Math.round(r * (1 - i / n))); g.globalAlpha = alpha; g.beginPath(); g.arc(Math.round(x), Math.round(y), rr, 0, 7); g.fill(); } g.globalAlpha = 1; }
function lightPass(th, lights, bands) {
  const G = tg(th); const [r, gg, b, a] = G.amb;
  const flick = 1 + Math.sin(tFloor * 13) * .03;
  if (a > 0) {
    lctx.globalCompositeOperation = 'source-over'; lctx.clearRect(0, 0, LW, LH);
    lctx.fillStyle = `rgba(${r},${gg},${b},${a})`; lctx.fillRect(0, 0, LW, LH);
    lctx.globalCompositeOperation = 'destination-out'; lctx.fillStyle = '#000';
    for (const L of lights) { const x = L.x / LK, y = L.y / LK, rr = L.r * flick / LK; const gr = lctx.createRadialGradient(x, y, 0, x, y, rr); const k = Math.min(1, .95 * (L.i || 1)); gr.addColorStop(0, `rgba(0,0,0,${k})`); gr.addColorStop(.45, `rgba(0,0,0,${k * .7})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); lctx.fillStyle = gr; lctx.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
    for (const B of bands) { const gr = B.vert ? lctx.createLinearGradient(B.x / LK, 0, (B.x + B.w) / LK, 0) : lctx.createLinearGradient(0, B.y / LK, 0, (B.y - B.h) / LK); gr.addColorStop(0, 'rgba(0,0,0,.95)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); lctx.fillStyle = gr; if (B.vert) lctx.fillRect(0, 0, (B.x + B.w) / LK, LH); else lctx.fillRect(0, (B.y - B.h) / LK, LW, LH); }
    lctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(lightCv, 0, 0, VW, VH);
  }
  gctx.clearRect(0, 0, LW, LH);
  for (const L of lights) if (L.c) { const x = L.x / LK, y = L.y / LK, rr = L.r * .7 * flick / LK; const gr = gctx.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, L.c); gr.addColorStop(1, L.c + '00'); gctx.globalAlpha = L.a || .12; gctx.fillStyle = gr; gctx.fillRect(x - rr, y - rr, rr * 2, rr * 2); } gctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .5; ctx.drawImage(glowCv, 0, 0, VW, VH); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
let vignette = null;
function drawVignette() {
  if (!vignette) { vignette = document.createElement('canvas'); vignette.width = VW; vignette.height = VH; const g = vignette.getContext('2d'); const gr = g.createRadialGradient(VW / 2, VH / 2, VH * .42, VW / 2, VH / 2, VW * .62); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.5)'); g.fillStyle = gr; g.fillRect(0, 0, VW, VH); }
  ctx.drawImage(vignette, 0, 0);
}

// --- foreground tiles
const tileCache = {};
function tileset(th) {
  if (tileCache[th.key]) return tileCache[th.key];
  const G = tg(th);
  const c = document.createElement('canvas'); c.width = T * 8; c.height = T; const g = c.getContext('2d');
  const [top, fill, hi, dark] = th.tile; const r = mulberry(th.key.length * 131 + 7);
  const lite = mixc(fill, hi, .28), mid = mixc(fill, dark, .45), deep = mixc(fill, dark, .7);
  const P_ = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  for (let v = 0; v < 8; v++) {
    const x0 = v * T; P_(x0, 0, T, T, fill);
    const bev = (x, y, w, h) => { P_(x0 + x, y, w, h, r() < .25 ? mixc(fill, lite, .5) : r() < .2 ? mixc(fill, mid, .4) : fill); P_(x0 + x, y, w, 1, lite); P_(x0 + x, y, 1, h, lite); P_(x0 + x, y + h - 1, w, 1, deep); P_(x0 + x + w - 1, y, 1, h, deep); };
    if (G.mat === 'block') { const off = v % 2 ? 8 : 0; bev(0, 0, 16, 8); bev(-off + 0, 8, 8 + off, 8); if (off) bev(off, 8, 16 - off, 8); else bev(8, 8, 8, 8); }
    else if (G.mat === 'stone') { bev(0, 0, 9, 7); bev(9, 0, 7, 7); bev(0, 7, 6, 9); bev(6, 7, 10, 9); P_(x0 + 3 + (v * 3 % 7), 3, 2, 1, mid); }
    else if (G.mat === 'ice') { bev(0, 0, 16, 16); P_(x0 + 3, 3, 1, 4, '#ffffff'); P_(x0 + 4, 3, 3, 1, '#ffffff'); for (let k = 0; k < 5; k++) P_(x0 + 8 + k, 12 - k, 1, 1, lite); }
    else if (G.mat === 'wafer') { P_(x0, 0, T, T, fill); for (let k = 0; k < 16; k += 4) { P_(x0 + k, 0, 1, 16, mid); P_(x0, k, 16, 1, mid); } for (let yy = 1; yy < 16; yy += 4) for (let xx = 1; xx < 16; xx += 4) P_(x0 + xx, yy, 2, 1, lite); }
    else if (G.mat === 'metal') { bev(0, 0, 16, 16); for (const [a, b] of [[2, 2], [13, 2], [2, 13], [13, 13]]) { P_(x0 + a, b, 1, 1, lite); P_(x0 + a, b + 1, 1, 1, deep); } if (v % 3 === 1) for (let k = 0; k < 3; k++) P_(x0 + 4, 5 + k * 3, 8, 1, deep); }
    else if (G.mat === 'marble') { bev(0, 0, 16, 8); bev(0, 8, 16, 8); let vx = x0 + (v * 5 % 14); for (let k = 0; k < 16; k++) { P_(vx, k, 1, 1, mixc(fill, '#b8a8e8', .5)); vx += (r() < .5 ? 1 : -1); vx = Math.max(x0, Math.min(x0 + 15, vx)); } }
    for (let k = 0; k < 5; k++) P_(x0 + (r() * 15 | 0), r() * 15 | 0, 1, 1, r() < .5 ? deep : lite);
    if (th.key === 'lava' && v < 4 && r() < .25) { let xx = x0 + 3 + (r() * 9 | 0), yy = 2; for (let k = 0; k < 6; k++) { P_(xx, yy, 1, 2, k % 3 ? '#ff6a1a' : '#ffb000'); yy += 2; xx += r() < .5 ? 1 : 0; } }
    if (th.key === 'final' && r() < .5) P_(x0 + (r() * 13 | 0), 2 + (r() * 10 | 0), 2, 1, '#ffd23f');
    if (v >= 4) { // surface topping
      const tp = G.top;
      if (tp === 'snow' || tp === 'cloud') { P_(x0, 0, T, 4, '#ffffff'); P_(x0, 4, T, 1, tp === 'snow' ? '#cfe8ff' : '#e6e8ff'); for (let xx = 0; xx < T; xx += 3) if (r() < .5) P_(x0 + xx, 5, 2, 1 + (r() * 2 | 0), '#ffffff'); P_(x0 + 2, 1, 4, 1, tp === 'snow' ? '#e8f6ff' : '#fff6ff'); }
      else if (tp === 'frost') { P_(x0, 0, T, 4, '#fff0f8'); P_(x0, 4, T, 1, '#ffc2e0'); for (let xx = 0; xx < T; xx += 4) if (r() < .55) P_(x0 + xx + 1, 4, 2, 2 + (r() * 3 | 0), '#fff0f8'); for (let k = 0; k < 3; k++) P_(x0 + (r() * 14 | 0), 1 + (r() * 2 | 0), 2, 1, ['#ff5d8f', '#4cc9f0', '#ffd23f', '#8ac926'][k % 4]); }
      else if (tp === 'moss') { const m = th.key === 'ocean' ? ['#2f8f62', '#7fe0d0'] : ['#4d7a1f', '#9be07a']; P_(x0, 0, T, 3, m[0]); P_(x0, 0, T, 1, m[1]); for (let xx = 0; xx < T; xx += 2) if (r() < .5) P_(x0 + xx, 3, 1, 1 + (r() * 4 | 0), m[0]); }
      else if (tp === 'sand') { P_(x0, 0, T, 4, top); P_(x0, 0, T, 1, hi); for (let xx = 0; xx < T; xx += 5) P_(x0 + xx, 2, 3, 1, mixc(top, '#ffffff', .25)); }
      else if (tp === 'hazard') { for (let xx = 0; xx < T; xx++) P_(x0 + xx, 0, 1, 3, ((xx + v * 2) >> 2) % 2 ? '#1a1d22' : '#ffcc33'); P_(x0, 3, T, 1, deep); }
      else if (tp === 'trim' || tp === 'gold') { const tc = tp === 'gold' ? ['#ffd23f', '#fff3b0', '#8a6a2a'] : [hi, '#ffffff', deep]; P_(x0, 0, T, 3, tc[0]); P_(x0, 0, T, 1, tc[1]); P_(x0, 3, T, 1, tc[2]); }
      else { P_(x0, 0, T, 4, top); P_(x0, 0, T, 1, hi); for (let xx = 0; xx < T; xx++) if (r() < .3) P_(x0 + xx, 4, 1, 1 + (r() * 2 | 0), top); if (tp === 'ember') for (let k = 0; k < 3; k++) P_(x0 + (r() * 15 | 0), 1 + (r() * 2 | 0), 1, 1, '#ffb000'); }
    }
  }
  tileCache[th.key] = c; return c;
}
function drawLedge(tx, ty, x, y, th) {
  const [t1, b, d] = tg(th).ledge; const l = L.get(tx - 1, ty) === 9, rr = L.get(tx + 1, ty) === 9;
  const metal = tg(th).mat === 'metal';
  ctx.fillStyle = '#1a1423'; ctx.fillRect(x, y - 1, T, 7);
  ctx.fillStyle = b; ctx.fillRect(x, y, T, 5); ctx.fillStyle = t1; ctx.fillRect(x, y, T, 1); ctx.fillStyle = d; ctx.fillRect(x, y + 4, T, 1);
  if (metal) { ctx.fillStyle = d; for (let k = 2; k < T; k += 4) ctx.fillRect(x + k, y + 1, 1, 3); }
  else { ctx.fillStyle = d; ctx.fillRect(x + ((tx * 7) % 10) + 3, y + 2, 4, 1); if ((tx & 1) === 0) ctx.fillRect(x + T - 1, y + 1, 1, 3); }
  if (!l) { ctx.fillStyle = '#1a1423'; ctx.fillRect(x - 1, y - 1, 1, 7); for (let k = 0; k < 6; k++) ctx.fillRect(x + 2, y + 5 + k, Math.max(1, 6 - k), 1); ctx.fillStyle = d; for (let k = 0; k < 5; k++) ctx.fillRect(x + 3, y + 5 + k, Math.max(1, 4 - k), 1); }
  if (!rr) { ctx.fillStyle = '#1a1423'; ctx.fillRect(x + T, y - 1, 1, 7); for (let k = 0; k < 6; k++) ctx.fillRect(x + T - 2 - Math.max(1, 6 - k), y + 5 + k, Math.max(1, 6 - k), 1); ctx.fillStyle = d; for (let k = 0; k < 5; k++) ctx.fillRect(x + T - 3 - Math.max(1, 4 - k), y + 5 + k, Math.max(1, 4 - k), 1); }
  if (th.key === 'snow' || th.key === 'rainbow') { ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y - 2, T, 2); }
}

Object.entries(THEME_G).forEach(([k, v]) => { v.key = k; });
function drawTile(tx, ty, v, x, y, th) {
  const [top, fill, hi, dark] = th.tile;
  if (v === 2 || v === 3) { // spikes
    for (let k = 0; k < 2; k++) {
      const bx = x + k * 8;
      for (let j = 0; j < 8; j++) { const ww = Math.max(2, 8 - j); ctx.fillStyle = '#1a1423'; ctx.fillRect(bx + ((8 - ww) >> 1), v === 2 ? y + 15 - j : y + j, ww, 1); }
      for (let j = 0; j < 6; j++) { const ww = Math.max(1, 6 - j); ctx.fillStyle = j < 2 ? mixc(th.spike, '#000000', .25) : j < 4 ? th.spike : '#ffffff'; ctx.fillRect(bx + ((8 - ww) >> 1), v === 2 ? y + 14 - j : y + 1 + j, ww, 1); }
    }
    return;
  }
  if (v === 15 || v === 17) return;
  if (v === 18 || v === 19) { drawToggle(v, x, y); return; }
  if (v === 9) { drawLedge(tx, ty, x, y, th); return; }
  if (v >= 10 && v <= 14 && v !== 12 && v !== 13) { drawSpecialTile(v, tx, ty, x, y, th); return; }
  if (v === 8) { const k = tx + ',' + ty; const jit = crumbleT.has(k) ? Math.round((Math.random() - .5) * 2) : 0; ctx.fillStyle = '#1a1423'; ctx.fillRect(x + jit, y, T, 8); ctx.fillStyle = '#b08850'; ctx.fillRect(x + 1 + jit, y + 1, T - 2, 5); ctx.fillStyle = '#e0bc80'; ctx.fillRect(x + 1 + jit, y + 1, T - 2, 1); ctx.fillStyle = '#7a5a30'; ctx.fillRect(x + 1 + jit, y + 5, T - 2, 1); ctx.fillStyle = '#1a1423'; ctx.fillRect(x + 5 + jit, y + 2, 1, 3); ctx.fillRect(x + 6 + jit, y + 4, 2, 1); ctx.fillRect(x + 11 + jit, y + 1, 1, 3); return; }
  const above = L.get(tx, ty - 1), below = L.get(tx, ty + 1);
  const open = !SOLID[above];
  const ts = tileset(th);
  const vi = (hash(tx, ty) * 4 | 0) + (open ? 4 : 0);
  ctx.drawImage(ts, vi * T, 0, T, T, x, y, T, T);
  if (!open) { let dpt = 1; while (dpt < 5 && SOLID[L.get(tx, ty - dpt - 1)]) dpt++; ctx.fillStyle = `rgba(0,0,0,${Math.min(.62, dpt * .13).toFixed(2)})`; ctx.fillRect(x, y, T, T); }
  if (!open && !SOLID[L.get(tx, ty - 2)]) { ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(x, y, T, 3); }
  const lft = SOLID[L.get(tx - 1, ty)], rgt = SOLID[L.get(tx + 1, ty)];
  if (open) { ctx.fillStyle = 'rgba(26,20,35,.75)'; ctx.fillRect(x, y - 1, T, 1); }
  if (!lft) { ctx.fillStyle = '#1a1423'; ctx.fillRect(x, y, 1, T); ctx.fillStyle = mixc(fill, hi, .3); ctx.fillRect(x + 1, y + (open ? 4 : 0), 1, T - (open ? 4 : 0)); }
  if (!rgt) { ctx.fillStyle = '#1a1423'; ctx.fillRect(x + T - 1, y, 1, T); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(x + T - 3, y + (open ? 4 : 0), 2, T); }
  if (!SOLID[below]) {
    ctx.fillStyle = dark; ctx.fillRect(x, y + T - 2, T, 2);
    if (th.key === 'snow' && hash(tx, ty + 3) > .5) { ctx.fillStyle = '#e8f8ff'; const ix = x + 3 + (hash(ty, tx) * 9 | 0); ctx.fillRect(ix, y + T, 3, 2); ctx.fillRect(ix + 1, y + T + 2, 1, 3); }
    if (th.key === 'candy' && hash(tx, ty + 3) > .55) { ctx.fillStyle = th.tile[2]; const ix = x + 2 + (hash(ty, tx) * 10 | 0); ctx.fillRect(ix, y + T - 2, 3, 4); ctx.fillRect(ix + 1, y + T + 2, 1, 2); }
  }
  if (open && (v === 1 || v === 16) && !SOLID[above] && above === 0) {
    const hh = hash(tx * 7, ty * 3);
    if (hh < .28) { const d = DECO[th.key][hh < .14 ? 0 : 1]; const rows = d[0]; const flick = th.key === 'lava' && Math.sin(tFloor * 9 + tx) > .6 ? -1 : 0; drawMap(rows, d[1], x + 3 + (hash(tx, ty * 5) * 8 | 0), y - rows.length + flick, false); }
    else if (hh > .8 && th.key !== 'space' && th.key !== 'factory' && th.key !== 'final') { ctx.fillStyle = mixc(top, hi, .5); const gx = x + (hash(ty, tx * 3) * 12 | 0); ctx.fillRect(gx, y - 2, 1, 2); ctx.fillRect(gx + 2, y - 3, 1, 3); ctx.fillRect(gx + 4, y - 1, 1, 1); }
  }
  if (v === 4) { // spring
    const s = (P && P.bounced && Math.abs(P.x - x - cam.x) < 20) ? 0 : (Math.sin(tFloor * 6 + tx) > .7 ? 1 : 0);
    ctx.fillStyle = '#1a1423'; ctx.fillRect(x + 1, y - 7, 14, 8);
    ctx.fillStyle = '#c9d1da'; ctx.fillRect(x + 3, y - 3 + s, 10, 1); ctx.fillRect(x + 4, y - 1 + s, 8, 1);
    ctx.fillStyle = '#ff3d3d'; ctx.fillRect(x + 2, y - 6 + s, 12, 3); ctx.fillStyle = '#ff9a9a'; ctx.fillRect(x + 3, y - 6 + s, 5, 1); ctx.fillStyle = '#a4161a'; ctx.fillRect(x + 2, y - 4 + s, 12, 1);
  } else if (v === 5) { // speed
    ctx.fillStyle = '#156e37'; ctx.fillRect(x, y, T, 5); ctx.fillStyle = '#1e9e4a'; ctx.fillRect(x, y, T, 4);
    const o = Math.floor(tFloor * 24) % 8; ctx.fillStyle = '#b9ffc8';
    for (let k = -1; k < 2; k++) { const ax = x + k * 8 + o; for (let j = 0; j < 2; j++) { if (ax + j >= x && ax + j < x + T) { ctx.fillRect(ax + j, y + j, 1, 1); ctx.fillRect(ax + j, y + 3 - j, 1, 1); } } }
    ctx.globalAlpha = .35 + .25 * Math.sin(tFloor * 10); ctx.fillStyle = '#7dffa0'; ctx.fillRect(x, y - 2, T, 2); ctx.globalAlpha = 1;
  } else if (v === 6) { // sticky
    ctx.fillStyle = '#d6337a'; ctx.fillRect(x, y, T, 5); ctx.fillStyle = '#ff5fa2'; ctx.fillRect(x, y, T, 4); ctx.fillStyle = '#ffb3d6'; ctx.fillRect(x + 2, y, 5, 1);
    const dl = (Math.sin(tFloor * 2 + tx) + 1) * 2 | 0; ctx.fillStyle = '#ff5fa2'; ctx.fillRect(x + 4, y + 4, 2, 2 + dl); ctx.fillRect(x + 11, y + 4, 2, 2);
  } else if (v === 12 || v === 13) { drawSpecialTile(v, tx, ty, x, y, th);
  } else if (v === 7) { // ice
    ctx.fillStyle = '#7cc8ea'; ctx.fillRect(x, y, T, 5); ctx.fillStyle = '#bfefff'; ctx.fillRect(x, y, T, 4); ctx.fillStyle = '#ffffff';
    const gl = (tx * 5 + Math.floor(tFloor * 6)) % 24; if (gl < 14) ctx.fillRect(x + gl, y + 1, 3, 1); ctx.fillRect(x + 1, y, 2, 1);
  }
}
function drawDoor(x, y, th) {
  x = Math.round(x); y = Math.round(y);
  const dg = ctx.createRadialGradient(x + 16, y + 24, 4, x + 16, y + 24, 46); dg.addColorStop(0, 'rgba(255,230,140,.45)'); dg.addColorStop(1, 'rgba(255,230,140,0)'); ctx.fillStyle = dg; ctx.fillRect(x - 30, y - 22, 92, 92);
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
  let fr = 0, bob = 0;
  if (P.mode === 'plane') fr = 3;
  else if (!P.ground) fr = 3;
  else if (Math.abs(P.vx) > 20) { const k = Math.floor(P.t * (8 + Math.abs(P.vx) / 25)) % 4; fr = [1, 0, 2, 0][k]; bob = fr === 0 ? 1 : 0; }
  else bob = Math.floor(P.t * 2) % 2;
  const sq = P.sq;
  const px = Math.round(P.x - cx), py = Math.round(P.y - cy);
  // contact shadow
  if (P.ground && P.g > 0) { ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(px - 2, py + P.h, P.w + 4, 2); }
  ctx.save();
  const footY = P.g > 0 ? py + P.h : py;
  ctx.translate(px + P.w / 2, footY);
  let lean = 0; if (P.ground && Math.abs(P.vx) > 200) lean = .08;
  ctx.scale(P.face * (1 - sq), P.g * (1 + sq));
  if (P.big > 0) { ctx.scale(2, 2); if (P.big < 2 && Math.floor(P.big * 10) % 2) ctx.scale(.75, .75); }
  if (lean) ctx.transform(1, 0, -lean, 1, 0, 0);
  ctx.drawImage(sprite[fr], -14 - OX, -26 - OY + bob);
  ctx.restore();
  if (P.shield > 0 && P.mode === 'run') { ctx.globalAlpha = .45 + .2 * Math.sin(tFloor * 6); ctx.strokeStyle = '#9ad1ff'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(px + P.w / 2, py + P.h / 2 - 2, 14, 16, 0, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
}
function drawLiquid(cx, cy, th) {
  const ly = Math.round(liquidY - cy); if (ly > VH + 10) return;
  const [a, b, c] = th.liquid;
  // glow above surface
  const gl = ctx.createLinearGradient(0, ly - 46, 0, ly); gl.addColorStop(0, 'rgba(0,0,0,0)'); gl.addColorStop(1, (th.rainbow ? '#ffffff' : b) + '55'); ctx.fillStyle = gl; ctx.fillRect(0, ly - 46, VW, 46);
  if (th.rainbow) { const cols = ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93']; for (let i = 0; i < 40; i++) { ctx.fillStyle = cols[(i + Math.floor(tFloor * 4)) % 5]; ctx.fillRect(0, ly + 4 + i * 5, VW, 5); } }
  else { const dg = ctx.createLinearGradient(0, ly, 0, ly + 120); dg.addColorStop(0, a); dg.addColorStop(1, mixc(a, '#000000', .45)); ctx.fillStyle = dg; ctx.fillRect(0, ly + 3, VW, Math.max(0, VH - ly + 10)); }
  for (let x = 0; x < VW; x += 2) {
    const wx = x + cx;
    const w = Math.round(Math.sin(wx * .045 + tFloor * 2.6) * 2 + Math.sin(wx * .11 - tFloor * 1.7) * 1.2);
    ctx.fillStyle = b; ctx.fillRect(x, ly + w, 2, 7);
    ctx.fillStyle = c; ctx.fillRect(x, ly + w, 2, 2);
    if (hash(Math.floor(wx / 2), Math.floor(tFloor * 3)) > .93) { ctx.fillStyle = '#ffffff'; ctx.fillRect(x, ly + w - 1, 1, 1); }
  }
  // drifting blobs inside
  for (let i = 0; i < 18; i++) {
    const bx = ((hash(i, 9) * VW * 2 - cx * .8 + tFloor * 6 * ((i % 3) - 1)) % VW + VW) % VW;
    const by = ly + 10 + ((hash(i, 4) * 80 - tFloor * (8 + i % 4 * 4)) % 80 + 80) % 80;
    ctx.globalAlpha = .55; ctx.fillStyle = i % 2 ? c : b; ctx.fillRect(bx | 0, by | 0, i % 3 ? 2 : 3, 2);
  }
  ctx.globalAlpha = 1;
  // surface pops
  if (screen === 'play' && Math.random() < .25) { const px = cam.x + Math.random() * VW; parts.push({ x: px, y: liquidY - 2, vx: (Math.random() - .5) * 30, vy: -60 - Math.random() * 60, life: .5, max: .5, col: Math.random() < .5 ? b : c, size: 2, g: 300 }); }
}
function drawWall(cx, cy, th) {
  const wx = Math.round(wallX - cx); if (wx < -12) return;
  drawWave(wx, cy, th, tFloor, screen === 'play');
}
function drawWave(wx, cy, th, t, spawn) {
  let [a, b, c] = th.liquid;
  if (th.rainbow) { const cols = ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93']; const k = Math.floor(t * 3); a = cols[k % 5]; b = cols[(k + 1) % 5]; c = '#ffffff'; }
  const deep = mixc(a, '#000000', .35), lite = mixc(b, '#ffffff', .25);
  const edge = y => wx + Math.round(Math.sin((y + cy) * .045 + t * 3) * 5 + Math.sin((y + cy) * .11 - t * 5) * 2.5 + Math.sin(y * .02 + t) * 3);
  // glow ahead of the wave
  const gl = ctx.createLinearGradient(wx, 0, wx + 46, 0); gl.addColorStop(0, b + '66'); gl.addColorStop(1, b + '00'); ctx.fillStyle = gl; ctx.fillRect(wx, 0, 46, VH);
  for (let y = 0; y < VH; y += 2) {
    const e = edge(y);
    ctx.fillStyle = deep; ctx.fillRect(0, y, Math.max(0, e - 22), 2);
    ctx.fillStyle = a; ctx.fillRect(Math.max(0, e - 22), y, 14, 2);
    ctx.fillStyle = b; ctx.fillRect(e - 8, y, 5, 2);
    ctx.fillStyle = c; ctx.fillRect(e - 3, y, 4, 2);
  }
  // falling streaks (water pouring down the face)
  ctx.fillStyle = lite;
  for (let i = 0; i < 9; i++) { const sx = wx - 10 - i * 11 - (i % 2) * 4; if (sx < -2) break; const sy = ((t * (140 + i * 9) + i * 53 + cy) % (VH + 60)) - 30; ctx.fillRect(sx + Math.round(Math.sin((sy + cy) * .045 + t * 3) * 5), sy, 2, 18); }
  // bubbles rising inside
  ctx.fillStyle = c;
  for (let i = 0; i < 14; i++) { const by = VH - ((t * (30 + hash(i, 4) * 40) + hash(i, 5) * VH) % (VH + 10)); const bx = wx - 14 - hash(i, 6) * 70 + Math.sin(t * 3 + i) * 2; if (bx > 0) ctx.fillRect(Math.round(bx), Math.round(by), i % 3 ? 2 : 3, i % 3 ? 2 : 3); }
  // foam clumps on the leading edge
  for (let i = 0; i < 16; i++) { const fy = ((i * 37 + Math.floor(t * 4) * 7) % (VH + 20)) - 10; const fe = edge(fy); const r = 2 + Math.floor(hash(i, Math.floor(t * 6)) * 3); ctx.fillStyle = c; ctx.fillRect(fe - 1, fy, r + 1, r); ctx.fillStyle = '#ffffff'; ctx.fillRect(fe, fy, 1, 1); }
  // spray
  if (spawn && Math.random() < .6) { const yy = cam.y + Math.random() * VH; parts.push({ x: wallX + 2, y: yy, vx: 60 + Math.random() * 80, vy: -60 + Math.random() * 60, life: .5, max: .5, col: Math.random() < .5 ? c : b, size: 2, g: 360 }); }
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
  S.score += 200; S.bestScore = Math.max(S.bestScore, S.score); S.scoreAt = S.score;
  S.floor = f + 1; S.best = Math.max(S.best, Math.min(99, f + 1)); S.started = true; save();
  if (f >= 99) { S.cleared = true; if (!S.own.av.includes('dragon')) S.own.av.push('dragon'); S.floor = 99; save(); showWin(); return; }
  if (f % 10 === 9 || f === 98) { openRest(); startFloor(f + 1); return; }
  startFloor(f + 1);
}

// ------------------------------------------------------------------ HUD
let hudCache = '';
function updateHud(force) {
  if (!L) return;
  const key = [L.f, S.gems, S.stars, S.best, P && P.shield, S.score, combo.n].join('|');
  if (key === hudCache && !force) return; hudCache = key;
  $('hFloor').textContent = L.f + 'F';
  $('hTower').style.width = (L.f / 99 * 100).toFixed(1) + '%';
  $('hBest').textContent = '최고 ' + S.best + 'F';
  $('hGem').textContent = S.gems; $('hStar').textContent = S.stars;
  $('hScore').textContent = S.score.toLocaleString(); const hc = $('hCombo'); hc.textContent = '×' + combo.n; hc.style.visibility = combo.n >= 2 ? 'visible' : 'hidden';
  document.querySelectorAll('.wGem').forEach(e => e.textContent = S.gems); document.querySelectorAll('.wStar').forEach(e => e.textContent = S.stars);
  const sh = $('shieldTag'); sh.style.display = P && P.shield > 0 ? 'block' : 'none'; if (P) sh.textContent = '방패 ×' + P.shield;
}
function bump(id) { const e = $(id); e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); }
let popT = 0;
function floorPop(f) { const e = $('floorPop'); if (!e || screen === 'menu') return; e.textContent = f + 'F'; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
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
  menuSprite = spriteSet();
  const rec = $('menuRec'); if (rec) rec.innerHTML = S.started ? `최고 <b>${S.best}F</b> &nbsp;·&nbsp; 최고 점수 <b>${(S.bestScore || 0).toLocaleString()}</b>` : '';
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
  const go = () => { S.floor = 1; S.score = 0; S.scoreAt = 0; S.up = freshSave().up; S.started = true; save(); play(1); };
  if (S.started) ask('1층부터 새로 시작할까요? 강화는 초기화되고, 보석·별 조각·아바타·장신구는 남아요.', go); else go();
};
$('bAvatar').onclick = () => openAvatar();
$('bHow').onclick = () => show('how');
$('hBack').onclick = () => show('menu');
$('resetAll').onclick = () => ask('정말 모든 기록을 지울까요? 되돌릴 수 없어요.', () => { S = freshSave(); save(); sprite = spriteSet(); refreshMenu(); updateHud(true); toast('기록을 모두 지웠어요'); show('menu'); });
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
  { k: 'slow', n: '슬로우', d: '파도와 용암이 8% 느려져요', max: 3, cost: lv => ({ star: 2 * (lv + 1) }) },
];
function openRest() { $('rTitle').textContent = `다음은 ${S.floor}F`; rTab = 'up'; renderRest(); show('rest'); forgeSay('open'); }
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
      const el = document.createElement('div'); el.className = 'up' + (full ? ' full' : '');
      const ic = smallCanvas(g => icon(g.canvas, FORGE_ICONS[u.k], FORGE_ICP), 12, 12); ic.className = 'uico';
      el.appendChild(ic);
      const txt = document.createElement('div'); txt.className = 'utx';
      txt.innerHTML = `<h3></h3><p></p><div class="lv">${Array.from({ length: u.max }, (_, i) => `<i class="${i < lv ? 'f' : ''}"></i>`).join('')}</div>`;
      txt.querySelector('h3').textContent = u.n; txt.querySelector('p').textContent = u.d; el.appendChild(txt);
      const b = document.createElement('button'); b.className = 'buy' + (full ? ' done' : canPay(c) ? '' : ' poor');
      if (full) b.textContent = '완성';
      else { const ci = document.createElement('canvas'); ci.width = ci.height = 7; ci.className = 'ico'; icon(ci, c.gem ? GEM : STAR, c.gem ? GEMP : STARP); b.appendChild(ci); b.appendChild(document.createTextNode(' ' + (c.gem || c.star))); b.setAttribute('aria-label', u.n + ' 강화, ' + costText(c)); }
      b.onclick = () => {
        if (full) return forgeSay('max');
        if (!canPay(c)) { SFX.crumble(); forgeSay('poor'); return; }
        pay(c); S.up[u.k]++; SFX.clang(); FORGE.strike(true); forgeSay('buy'); save(); renderRest(); updateHud(true);
        const row = $('rBody').querySelectorAll('.up')[UPS.indexOf(u)]; if (row) row.classList.add('hit');
      };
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
        if (!canPay(c)) { forgeSay('poor'); return toast('재료가 부족해요'); }
        pay(c); (it.type === 'acc' ? S.own.acc : S.own.trail).push(it.key);
        if (it.type === 'acc') S.eq[it.slot] = it.key; else S.eq.trail = it.key;
        SFX.clang(); FORGE.strike(true); forgeSay('wear'); save(); sprite = spriteSet(); toast(it.name + ' 장착!'); renderRest();
      };
      grid.appendChild(b);
    }
    body.appendChild(grid);
  }
  document.querySelectorAll('.wGem').forEach(e => e.textContent = S.gems); document.querySelectorAll('.wStar').forEach(e => e.textContent = S.stars);
}
$('rtUp').onclick = () => { rTab = 'up'; renderRest(); };
$('rtShop').onclick = () => { rTab = 'shop'; renderRest(); forgeSay('shop'); };
$('rGo').onclick = () => { sprite = spriteSet(); show('play'); };
function showWin() { show('menu'); ask('99층 꼭대기에 도착했어요! 별빛 용 아바타가 열렸어요. 메뉴로 돌아갈까요?', () => show('menu')); }

// ------------------------------------------------------------------ input
let touchMode = false;
const KEYS = { KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', Space: 'j', KeyW: 'j', ArrowUp: 'j', KeyS: 'd', ArrowDown: 'd' };
addEventListener('keydown', e => {
  if (e.code === 'Escape' || e.code === 'KeyP') { if (screen === 'play') { pauseGame(); e.preventDefault(); } else if (screen === 'pause') show('play'); return; }
  if (e.code === 'KeyM') { audio(); setMusic(!music.on); return; }
  if ((screen === 'menu' || screen === 'pause') && (e.code === 'ArrowUp' || e.code === 'ArrowDown' || e.code === 'KeyW' || e.code === 'KeyS')) {
    const bs = [...$(screen).querySelectorAll('.btns .btn')].filter(b => !b.disabled); if (!bs.length) return;
    const i = bs.indexOf(document.activeElement), d = (e.code === 'ArrowUp' || e.code === 'KeyW') ? -1 : 1;
    bs[(i < 0 ? (d > 0 ? 0 : bs.length - 1) : (i + d + bs.length) % bs.length)].focus(); e.preventDefault(); return;
  }
  const k = KEYS[e.code]; if (!k || screen !== 'play') return;
  e.preventDefault(); audio();
  if (k === 'j' && !input.j) input.jp = true;
  input[k] = true;
});
addEventListener('keyup', e => { const k = KEYS[e.code]; if (k) input[k] = false; });
addEventListener('blur', () => { input = { l: false, r: false, j: false, d: false, jp: false }; pauseGame(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); pauseGame(); } });
addEventListener('pagehide', save);
addEventListener('pointerdown', () => audio(), { once: true });
function bindTouch(id, k) {
  const el = $(id);
  const on = e => { e.preventDefault(); audio(); if (k === 'j' && !input.j) input.jp = true; input[k] = true; el.classList.add('down'); };
  const off = e => { e.preventDefault(); input[k] = false; el.classList.remove('down'); };
  el.addEventListener('pointerdown', on); el.addEventListener('pointerup', off); el.addEventListener('pointercancel', off); el.addEventListener('pointerleave', off);
}
bindTouch('tL', 'l'); bindTouch('tR', 'r'); bindTouch('tJ', 'j');
addEventListener('touchstart', () => { if (!touchMode) { touchMode = true; $('touch').classList.toggle('on', screen === 'play'); $('menuHint').textContent = '화면 아래 버튼으로 이동하고 점프해요'; } }, { passive: true });

// ------------------------------------------------------------------ title screen
const TITLE = (() => {
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return [c, g]; };
  const r = mulberry(9917);
  // sky: banded dusk with dithered seams
  const [sky, sg] = mk(VW, VH);
  const bands = ['#0c0720', '#160b2e', '#231038', '#371542', '#521b48', '#74224a', '#9a2d45', '#c4403e', '#e85d34'];
  const bh = Math.ceil(330 / bands.length);
  bands.forEach((c, i) => { sg.fillStyle = c; sg.fillRect(0, i * bh, VW, bh + 1); });
  for (let i = 1; i < bands.length; i++) { sg.fillStyle = bands[i]; const y = i * bh; for (let x = 0; x < VW; x += 2) { sg.fillRect(x + (y & 2 ? 1 : 0), y - 2, 1, 1); sg.fillRect(x + 1, y - 4, 1, 1); } }
  sg.fillStyle = bands[bands.length - 1]; sg.fillRect(0, 330, VW, 30);
  const stars = Array.from({ length: 80 }, () => ({ x: r() * VW | 0, y: r() * 190 | 0, p: r() * 6.3, s: r() < .15 ? 2 : 1 }));
  // distant tower skylines, tiled twice for seamless drift
  function skyline(col, win, hmin, hmax, wmin, wmax, base, lit) {
    const [c, g] = mk(VW * 2, VH);
    let x = 0;
    while (x < VW) {
      const w = (wmin + r() * (wmax - wmin)) | 0, h = (hmin + r() * (hmax - hmin)) | 0, top = base - h;
      for (const ox of [0, VW]) {
        g.fillStyle = col; g.fillRect(x + ox, top, w, VH - top);
        if (r() < .6) for (let k = 0; k < w; k += 6) g.fillRect(x + ox + k, top - 4, 3, 4);
        else { g.fillRect(x + ox + 2, top - 6, w - 4, 6); g.fillRect(x + ox + w / 2 - 1, top - 16, 2, 10); }
      }
      const rr = mulberry(x * 31 + h);
      for (let yy = top + 8; yy < base + 30; yy += 11) for (let xx = 4; xx < w - 4; xx += 8) if (rr() < lit) {
        for (const ox of [0, VW]) { g.fillStyle = win; g.fillRect(x + ox + xx, yy, 2, 4); }
      }
      x += w + ((2 + r() * 14) | 0);
    }
    return c;
  }
  const far = skyline('#2a1440', '#5c2e58', 70, 170, 24, 54, 330, .25);
  const near = skyline('#1a0b28', '#ffb05e', 40, 120, 30, 70, 340, .12);
  // main tower
  const TX = 412, TW = 116, TTOP = 92;
  const [tow, tg] = mk(TW + 40, VH);
  const ox = 20;
  tg.fillStyle = '#2e1f45'; tg.fillRect(ox, TTOP, TW, VH - TTOP);
  for (let y = TTOP + 10, row = 0; y < VH; y += 8, row++) {
    for (let x = (row & 1) ? -8 : 0; x < TW; x += 16) {
      const v = mulberry(y * 97 + x)(); tg.fillStyle = v < .3 ? '#38274f' : v < .8 ? '#33234b' : '#3e2c57';
      tg.fillRect(ox + Math.max(0, x) + 1, y + 1, Math.min(15, TW - Math.max(0, x) - 1), 7);
    }
  }
  // shading: lit left rim, dark right side
  tg.fillStyle = 'rgba(255,170,120,.16)'; tg.fillRect(ox, TTOP, 4, VH);
  tg.fillStyle = 'rgba(8,2,16,.35)'; tg.fillRect(ox + TW - 26, TTOP, 26, VH); tg.fillRect(ox + TW - 10, TTOP, 10, VH);
  // crown with battlements
  tg.fillStyle = '#3d2b58'; tg.fillRect(ox - 8, TTOP - 2, TW + 16, 12);
  tg.fillStyle = '#4c3870'; tg.fillRect(ox - 8, TTOP - 2, TW + 16, 2);
  tg.fillStyle = '#3d2b58'; for (let x = -8; x < TW + 8; x += 16) tg.fillRect(ox + x, TTOP - 12, 9, 10);
  tg.fillStyle = '#4c3870'; for (let x = -8; x < TW + 8; x += 16) tg.fillRect(ox + x, TTOP - 12, 9, 2);
  tg.fillStyle = 'rgba(8,2,16,.4)'; tg.fillRect(ox - 8, TTOP + 8, TW + 16, 2);
  // ledges
  const LEDGES = [[-22, 178], [TW - 4, 236], [-14, 286]];
  for (const [lx, ly] of LEDGES) {
    tg.fillStyle = '#4a3668'; tg.fillRect(ox + lx, ly, 26, 6);
    tg.fillStyle = '#5e4784'; tg.fillRect(ox + lx, ly, 26, 2);
    tg.fillStyle = '#1d1230'; tg.fillRect(ox + lx, ly + 6, 26, 2);
    tg.fillStyle = '#2a1b40'; tg.fillRect(ox + lx + 4, ly + 8, 4, 4); tg.fillRect(ox + lx + 18, ly + 8, 4, 4);
  }
  const WINS = [[18, 124], [76, 150], [44, 196], [14, 250], [82, 268], [48, 312]];
  for (const [wx, wy] of WINS) { tg.fillStyle = '#140a22'; tg.fillRect(ox + wx - 1, wy - 3, 14, 23); tg.fillRect(ox + wx + 1, wy - 5, 10, 2); }
  // embers
  const emb = Array.from({ length: 46 }, () => ({ x: r() * VW, y: 200 + r() * 160, v: 10 + r() * 26, p: r() * 6.3, l: r() }));
  const bubbles = [];
  let t = 0;
  function lavaY(x) { return 322 + Math.round(2 * Math.sin(x * .03 + t * 1.6) + 1.5 * Math.sin(x * .071 - t * 2.3)); }
  function draw(dt, sprites) {
    t += dt;
    const g = ctx; g.imageSmoothingEnabled = false;
    g.drawImage(sky, 0, 0);
    for (const s of stars) { const a = .35 + .65 * Math.max(0, Math.sin(t * 1.3 + s.p)); g.fillStyle = `rgba(255,240,220,${a.toFixed(2)})`; g.fillRect(s.x, s.y, s.s, s.s); }
    // wish star above the tower
    const sx = TX + TW / 2, sy = 40 + Math.round(Math.sin(t * 1.2) * 2), pul = 1 + .12 * Math.sin(t * 2.4);
    let gr = g.createRadialGradient(sx, sy, 0, sx, sy, 60 * pul);
    gr.addColorStop(0, 'rgba(255,236,160,.55)'); gr.addColorStop(.35, 'rgba(255,190,110,.18)'); gr.addColorStop(1, 'rgba(255,160,90,0)');
    g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.fillRect(sx - 70, sy - 70, 140, 140); g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#ffe9a0'; g.fillRect(sx - 1, sy - 9, 3, 19); g.fillRect(sx - 9, sy - 1, 19, 3);
    g.fillStyle = '#fff'; g.fillRect(sx - 2, sy - 4, 5, 9); g.fillRect(sx - 4, sy - 2, 9, 5);
    g.fillStyle = '#ffe9a0'; g.fillRect(sx - 5, sy - 5, 2, 2); g.fillRect(sx + 4, sy - 5, 2, 2); g.fillRect(sx - 5, sy + 4, 2, 2); g.fillRect(sx + 4, sy + 4, 2, 2);
    // skylines
    const fo = (t * 3) % VW, no = (t * 8) % VW;
    g.drawImage(far, -fo, 0); g.fillStyle = 'rgba(120,40,70,.18)'; g.fillRect(0, 150, VW, 210);
    g.drawImage(near, -no, 0);
    // tower + flickering windows
    g.drawImage(tow, TX - ox, 0);
    for (const [wx, wy] of WINS) {
      const f = .82 + .18 * Math.sin(t * 7 + wx) * Math.sin(t * 3.1 + wy);
      g.fillStyle = `rgba(255,${(186 * f) | 0},${(90 * f) | 0},1)`; g.fillRect(TX + wx, wy - 2, 12, 20); g.fillRect(TX + wx + 2, wy - 4, 8, 2);
      g.fillStyle = '#fff3c4'; g.fillRect(TX + wx + 2, wy + 2, 3, 10);
      g.fillStyle = '#140a22'; g.fillRect(TX + wx + 5, wy - 2, 2, 20); g.fillRect(TX + wx, wy + 7, 12, 2);
      gr = g.createRadialGradient(TX + wx + 6, wy + 8, 0, TX + wx + 6, wy + 8, 22);
      gr.addColorStop(0, 'rgba(255,170,80,.22)'); gr.addColorStop(1, 'rgba(255,170,80,0)');
      g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.fillRect(TX + wx - 16, wy - 14, 44, 44); g.globalCompositeOperation = 'source-over';
    }
    // pennant on top
    const px = TX + TW / 2 - 1, py = TTOP - 36;
    g.fillStyle = '#1d1230'; g.fillRect(px, py, 2, 26);
    for (let i = 0; i < 14; i++) { const w = Math.round(Math.sin(t * 5 - i * .5) * 1.5); g.fillStyle = i < 2 ? '#c23a2a' : '#ff6a3a'; g.fillRect(px + 2 + i, py + 1 + w + (i >> 2), 1, Math.max(1, 8 - (i >> 1))); }
    // hero on the right ledge, hopping now and then
    if (sprites) {
      const hx = TX + TW + 9, feet = 236, ph = t % 3.2, air = ph < .55;
      const hop = air ? Math.sin(ph / .55 * Math.PI) * 22 : 0;
      const fr = air ? 2 : (Math.floor(t * 2) % 2 ? 0 : 0);
      const bob = air ? 0 : (Math.floor(t * 2.2) % 2);
      g.drawImage(sprites[fr], hx - (OX + 6) * 2, feet - (OY + 20) * 2 - hop * 1 + bob, SW * 2, SH * 2);
    }
    // lava glow + body
    gr = g.createLinearGradient(0, 230, 0, 330);
    gr.addColorStop(0, 'rgba(255,90,30,0)'); gr.addColorStop(1, 'rgba(255,110,40,.45)');
    g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.fillRect(0, 230, VW, 100); g.globalCompositeOperation = 'source-over';
    for (let x = 0; x < VW; x += 2) {
      const y = lavaY(x);
      g.fillStyle = '#fff2ae'; g.fillRect(x, y, 2, 1);
      g.fillStyle = '#ffd23f'; g.fillRect(x, y + 1, 2, 2);
      g.fillStyle = '#ff8a1e'; g.fillRect(x, y + 3, 2, 7);
      g.fillStyle = '#e2401a'; g.fillRect(x, y + 10, 2, 12);
      g.fillStyle = '#a8240e'; g.fillRect(x, y + 22, 2, VH - y - 22);
      if (((x >> 1) + (t * 6 | 0)) % 9 === 0) { g.fillStyle = '#ffb347'; g.fillRect(x, y + 6 + ((x * 7) % 9), 2, 1); }
    }
    g.fillStyle = '#ff8a1e'; for (let x = 0; x < VW; x += 4) g.fillRect(x + ((x >> 2) & 1) * 2, lavaY(x) + 21, 2, 1);
    if (Math.random() < dt * 2.5) bubbles.push({ x: Math.random() * VW | 0, t: 0 });
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i]; b.t += dt; const y = lavaY(b.x);
      if (b.t < .5) { const s = 2 + (b.t * 8 | 0); g.fillStyle = '#ffd23f'; g.fillRect(b.x - (s >> 1), y - s + 2, s, s); g.fillStyle = '#ff8a1e'; g.fillRect(b.x - (s >> 1) + 1, y - s + 3, s - 2, s - 2); }
      else if (b.t < .8) { g.fillStyle = '#ffe27a'; const k = (b.t - .5) * 30 | 0; g.fillRect(b.x - k, y - 4 - k / 2, 2, 2); g.fillRect(b.x + k, y - 4 - k / 2, 2, 2); g.fillRect(b.x, y - 6 - k, 2, 2); }
      else bubbles.splice(i, 1);
    }
    // embers
    for (const e of emb) {
      e.y -= e.v * dt; e.l -= dt * .25;
      if (e.y < 120 || e.l <= 0) { e.y = 330; e.x = Math.random() * VW; e.l = .6 + Math.random() * .4; }
      const x = e.x + Math.sin(t * 1.5 + e.p) * 6, a = Math.min(1, e.l * 2) * Math.min(1, (e.y - 120) / 80);
      g.fillStyle = e.p > 3 ? `rgba(255,210,63,${a.toFixed(2)})` : `rgba(255,122,61,${a.toFixed(2)})`;
      g.fillRect(x | 0, e.y | 0, e.p > 5 ? 2 : 1, e.p > 5 ? 2 : 1);
    }
    // left scrim for the menu
    gr = g.createLinearGradient(0, 0, 360, 0);
    gr.addColorStop(0, 'rgba(8,3,18,.72)'); gr.addColorStop(.6, 'rgba(8,3,18,.35)'); gr.addColorStop(1, 'rgba(8,3,18,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 360, VH);
    drawVignette && drawVignette();
  }
  return { draw };
})();

// ------------------------------------------------------------------ logo
const LOGO = (() => {
  const G = {
    E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
    S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
    C: ['.####', '#....', '#....', '#....', '#....', '#....', '.####'],
    A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
    P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
    9: ['.###.', '#...#', '#...#', '.####', '....#', '....#', '.###.'],
  };
  const W = 256, H = 74;
  const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return [c, g]; };
  const [mA, gA] = mk(), [mB, gB] = mk(), [tmp, gt] = mk(), [tmp2, gt2] = mk();
  function glyph(g, ch, x, y, s) { G[ch].forEach((row, j) => { for (let i = 0; i < 5; i++) if (row[i] === '#') g.fillRect(x + i * s, y + j * s, s, s); }); }
  function tint(src, fill, g = gt, c = tmp) { g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H); g.drawImage(src, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = fill; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; return c; }
  function part(g, M, face, side, hl, depth) {
    const o = tint(M, '#12060e');
    for (let d = 0; d <= depth; d++) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) g.drawImage(o, dx, d + dy);
    const sd = tint(M, side); for (let d = depth; d >= 1; d--) g.drawImage(sd, 0, d);
    g.drawImage(tint(M, face), 0, 0);
    const h = tint(M, hl); gt.globalCompositeOperation = 'destination-out'; gt.drawImage(M, 0, 1); gt.drawImage(M, 1, 0); gt.globalCompositeOperation = 'source-over';
    g.drawImage(h, 0, 0);
  }
  const drips = [[186, 0], [200, 1.3], [226, .6], [240, 2.1]];
  function draw(cv, now) {
    const t = now / 1000, g = cv.getContext('2d'); g.imageSmoothingEnabled = false; g.clearRect(0, 0, W, H);
    gA.clearRect(0, 0, W, H); gB.clearRect(0, 0, W, H); gA.fillStyle = gB.fillStyle = '#fff';
    'ESCAPE'.split('').forEach((ch, i) => glyph(gA, ch, 4 + i * 28, 18 + Math.round(Math.sin(t * 3 - i * .7) * 1.2), 5));
    glyph(gB, 9, 177, 4, 7); glyph(gB, 9, 217, 4, 7);
    // glow behind the 99
    // ESCAPE: cream stone
    const fa = g.createLinearGradient(0, 18, 0, 53); fa.addColorStop(0, '#fffaf0'); fa.addColorStop(.45, '#ffe6bc'); fa.addColorStop(1, '#f7a462');
    part(g, mA, fa, '#7a2a3a', '#ffffff', 4);
    // 99: molten
    const fb = g.createLinearGradient(0, 4, 0, 53); fb.addColorStop(0, '#fff3a8'); fb.addColorStop(.3, '#ffd23f'); fb.addColorStop(.6, '#ff8a1e'); fb.addColorStop(1, '#e2401a');
    part(g, mB, fb, '#6e1408', '#fffbe0', 4);
    // drips under the 99
    for (const [x, ph] of drips) {
      const k = ((t * .7 + ph) % 2.4) / 2.4, len = Math.min(9, Math.floor(k * 14)), y0 = 57;
      if (k < .64) { g.fillStyle = '#12060e'; g.fillRect(x - 1, y0, 4, len + 1); g.fillStyle = '#ff8a1e'; g.fillRect(x, y0, 2, len); g.fillStyle = '#ffd23f'; g.fillRect(x, y0, 1, Math.max(0, len - 2)); }
      else { const fy = y0 + 9 + (k - .64) * 40; g.fillStyle = '#12060e'; g.fillRect(x - 1, fy - 1, 4, 4); g.fillStyle = '#ff8a1e'; g.fillRect(x, fy, 2, 2); }
    }
    // shine sweep across the whole word every few seconds
    const sw = (t % 4.5) / 1.2;
    if (sw < 1) {
      for (const M of [mA, mB]) {
        gt2.globalCompositeOperation = 'source-over'; gt2.clearRect(0, 0, W, H);
        const bx = -30 + sw * (W + 60); gt2.fillStyle = 'rgba(255,255,255,.75)';
        gt2.beginPath(); gt2.moveTo(bx, 0); gt2.lineTo(bx + 8, 0); gt2.lineTo(bx - 14, H); gt2.lineTo(bx - 22, H); gt2.fill();
        gt2.globalCompositeOperation = 'destination-in'; gt2.drawImage(M, 0, 0); g.drawImage(tmp2, 0, 0);
      }
    }
  }
  return { draw, W, H };
})();

// ------------------------------------------------------------------ forge (rest room)
const FORGE = (() => {
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return [c, g]; };
  const FLOOR = 300;
  const MOLE = [
    '.......kkkkkkk........',
    '.....kkFFFFFFFkk......',
    '....kFFFFFFFFFFFk.....',
    '...kGGGGGGGGGGFFFk....',
    '...kgllgggllggFFFk....',
    '...kglwgggwlggFFFFk...',
    '...kGggGGGggGFFFFFkk..',
    '...kfFFFFFFFFFFekssk..',
    '...kfFFFFFFFFFFFFsssnk',
    '...kffFFFFFFFFFFFsssk.',
    '....kffFFFFFFFFFkkkk..',
    '.....kkkkkkkkkkk......',
    '....kffffffffffffk....',
    '...kfffaaaaaaaafffk...',
    '...kffaaaaaaaaaaffk...',
    '...kfkaaaAAaaaaakfk...',
    '...khkaaaaaaaaaakhk...',
    '...kkkbbbbybbbbbkkk...',
    '.....kaaaaaaaaaak.....',
    '.....kaAaaaaaaAak.....',
    '.....kaaaaaaaaaak.....',
    '.....kffkk..kkffk.....',
    '....kppppk..kppppk....',
    '....kkkkkk..kkkkkk....'];
  const MP = { k: '#1c1016', f: '#4a3b52', F: '#66547a', s: '#ff9aa8', n: '#d0607a', e: '#000', g: '#d9a441', G: '#9c6e22', l: '#8fd3ff', w: '#fff', a: '#8a4b2a', A: '#6a361d', b: '#2e1c14', y: '#ffd23f', h: '#3a2a20', p: '#241820' };
  const [mole, mg] = mk(22, 24);
  MOLE.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.') { mg.fillStyle = MP[ch]; mg.fillRect(x, y, 1, 1); } }));
  const MX = 84, MS = 3, MY = FLOOR - 24 * MS;
  const SH = { x: MX + 15 * MS, y: MY + 13 * MS };
  const AX = 150, ATOP = 280, HIT = { x: 170, y: ATOP };
  // static background
  const [bg, g] = mk(VW, VH);
  g.fillStyle = '#1e1217'; g.fillRect(0, 0, VW, VH);
  for (let y = 0, row = 0; y < FLOOR; y += 10, row++) for (let x = (row & 1) ? -10 : 0; x < VW; x += 20) {
    const v = mulberry(y * 131 + x * 7)(); g.fillStyle = v < .3 ? '#2a1a20' : v < .85 ? '#261820' : '#311f27'; g.fillRect(x + 1, y + 1, 18, 9);
    if (v > .93) { g.fillStyle = '#1a0f14'; g.fillRect(x + 6, y + 4, 4, 2); }
  }
  // floor
  g.fillStyle = '#17100f'; g.fillRect(0, FLOOR, VW, VH - FLOOR);
  for (let x = 0, i = 0; x < VW; x += 32, i++) { g.fillStyle = i & 1 ? '#2c1d1c' : '#291b1a'; g.fillRect(x + 1, FLOOR + 1, 31, 14); g.fillStyle = i & 1 ? '#241817' : '#271a19'; g.fillRect(x - 15, FLOOR + 16, 31, 14); g.fillRect(x + 1, FLOOR + 31, 31, 30); }
  g.fillStyle = '#3d2a26'; g.fillRect(0, FLOOR, VW, 2);
  // chimney hood
  g.fillStyle = '#34282e'; g.beginPath(); g.moveTo(8, 150); g.lineTo(104, 150); g.lineTo(80, 0); g.lineTo(32, 0); g.fill();
  g.fillStyle = '#463840'; g.fillRect(8, 146, 96, 6); g.fillStyle = '#5a4a52'; g.fillRect(8, 146, 96, 2);
  g.fillStyle = '#2a2026'; for (let y = 10; y < 146; y += 18) g.fillRect(32 - (y > 0 ? (150 - y) * 0 : 0), y, 48, 2);
  g.fillStyle = '#6a5a62'; for (let y = 30; y < 146; y += 36) { g.fillRect(30 + (146 - y) * .0, y, 2, 2); }
  // furnace body (brick dome)
  const FX = 8, FW = 96, FT = 158;
  g.fillStyle = '#4a2420'; g.fillRect(FX, FT, FW, FLOOR - FT);
  for (let y = FT, row = 0; y < FLOOR; y += 8, row++) for (let x = (row & 1) ? -6 : 0; x < FW; x += 12) {
    const v = mulberry(y * 17 + x)(); g.fillStyle = v < .4 ? '#6a3428' : v < .8 ? '#5e2e24' : '#7a3e2e';
    g.fillRect(FX + Math.max(0, x) + 1, y + 1, Math.min(11, FW - Math.max(0, x) - 1), 7);
  }
  g.fillStyle = '#2a1410'; g.fillRect(FX, FT, FW, 4); g.fillStyle = '#8a4a36'; g.fillRect(FX, FT, FW, 1);
  // opening arch
  const OX0 = 26, OW = 60, OT = 214;
  g.fillStyle = '#140806'; g.fillRect(OX0 - 3, OT, OW + 6, FLOOR - 12 - OT);
  g.beginPath(); g.ellipse(OX0 + OW / 2, OT + 2, OW / 2 + 3, 16, 0, Math.PI, 0); g.fill();
  g.fillStyle = '#9a5a40'; for (let i = 0; i <= 8; i++) { const a = Math.PI + i * Math.PI / 8; g.fillRect(Math.round(OX0 + OW / 2 + Math.cos(a) * (OW / 2 + 6)) - 3, Math.round(OT + 2 + Math.sin(a) * 20) - 3, 6, 6); }
  g.fillStyle = '#3a1c16'; g.fillRect(FX - 4, FLOOR - 12, FW + 8, 12); g.fillStyle = '#6a3a2c'; g.fillRect(FX - 4, FLOOR - 12, FW + 8, 2);
  // shelf with ingots + rack with tools
  g.fillStyle = '#4a2e1e'; g.fillRect(132, 128, 120, 6); g.fillStyle = '#6a442a'; g.fillRect(132, 128, 120, 2);
  g.fillStyle = '#2a1a12'; g.fillRect(140, 134, 4, 8); g.fillRect(240, 134, 4, 8);
  const ingot = (x, c, d) => { g.fillStyle = '#1a0f0c'; g.fillRect(x - 1, 117, 16, 11); g.fillStyle = c; g.fillRect(x, 119, 14, 9); g.fillStyle = d; g.fillRect(x, 125, 14, 3); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(x + 2, 120, 8, 1); };
  ingot(142, '#ffd23f', '#c99a1c'); ingot(158, '#c9d1da', '#8a929e'); ingot(150, '#d98a4a', '#a35a26');
  g.fillStyle = '#1a0f0c'; g.fillRect(196, 108, 12, 20); g.fillStyle = '#7fd4ff'; g.fillRect(198, 112, 8, 15); g.fillStyle = '#c9f0ff'; g.fillRect(199, 113, 2, 6); g.fillStyle = '#8a5a3a'; g.fillRect(199, 106, 6, 4);
  g.fillStyle = '#1a0f0c'; g.fillRect(218, 112, 26, 16); g.fillStyle = '#6a4a2e'; g.fillRect(220, 114, 22, 14); g.fillStyle = '#ffd23f'; g.fillRect(224, 116, 4, 4); g.fillRect(232, 118, 4, 4); g.fillRect(228, 122, 4, 4);
  // tool rack
  g.fillStyle = '#4a2e1e'; g.fillRect(136, 168, 112, 5); g.fillStyle = '#6a442a'; g.fillRect(136, 168, 112, 1);
  const tool = (x, kind) => {
    g.fillStyle = '#1a0f0c'; g.fillRect(x, 166, 3, 3);
    if (kind === 0) { g.fillStyle = '#7a4a24'; g.fillRect(x, 173, 3, 30); g.fillStyle = '#8a929e'; g.fillRect(x - 5, 197, 13, 8); g.fillStyle = '#c9d1da'; g.fillRect(x - 5, 197, 13, 2); }
    if (kind === 1) { g.fillStyle = '#5a6070'; g.fillRect(x - 2, 173, 2, 34); g.fillRect(x + 3, 173, 2, 34); g.fillRect(x - 3, 205, 3, 4); g.fillRect(x + 3, 205, 3, 4); g.fillStyle = '#8a929e'; g.fillRect(x - 1, 173, 5, 3); }
    if (kind === 2) { g.fillStyle = '#7a4a24'; g.fillRect(x, 173, 3, 10); g.fillStyle = '#ffd23f'; g.fillRect(x - 3, 182, 9, 2); g.fillStyle = '#c9d1da'; g.fillRect(x, 184, 3, 30); g.fillStyle = '#fff'; g.fillRect(x, 184, 1, 30); g.fillRect(x + 1, 214, 1, 2); }
    if (kind === 3) { g.fillStyle = '#7a4a24'; g.fillRect(x, 173, 3, 26); g.fillStyle = '#8a929e'; g.fillRect(x - 6, 173, 9, 6); g.fillStyle = '#5a6070'; g.fillRect(x - 6, 177, 9, 2); }
  };
  tool(146, 0); tool(166, 1); tool(186, 2); tool(206, 3); tool(226, 2); tool(240, 0);
  // water barrel
  g.fillStyle = '#1a0f0c'; g.fillRect(262, 266, 30, 34); g.fillStyle = '#7a4a2a'; g.fillRect(264, 268, 26, 32); g.fillStyle = '#5a341c'; for (let x = 268; x < 290; x += 6) g.fillRect(x, 268, 1, 32);
  g.fillStyle = '#5a6070'; g.fillRect(263, 274, 28, 3); g.fillRect(263, 292, 28, 3); g.fillStyle = '#3a6a9a'; g.fillRect(265, 268, 24, 3); g.fillStyle = '#7fb2ff'; g.fillRect(268, 268, 8, 1);
  // anvil + stump
  g.fillStyle = '#1a0f0c'; g.fillRect(AX + 7, 288, 34, 12); g.fillStyle = '#5a3820'; g.fillRect(AX + 8, 289, 32, 11); g.fillStyle = '#7a5030'; g.fillRect(AX + 8, 289, 32, 2); g.fillStyle = '#3e2614'; g.fillRect(AX + 16, 292, 1, 8); g.fillRect(AX + 28, 292, 1, 8);
  g.fillStyle = '#12100f'; g.fillRect(AX - 7, ATOP - 1, 58, 10); g.fillRect(AX + 13, ATOP + 8, 22, 6); g.fillRect(AX + 7, ATOP + 13, 34, 6);
  g.fillStyle = '#4a4e5a'; g.fillRect(AX + 2, ATOP, 48, 8); g.fillRect(AX - 6, ATOP, 10, 4); g.fillRect(AX - 2, ATOP + 4, 6, 2);
  g.fillStyle = '#3a3d48'; g.fillRect(AX + 14, ATOP + 8, 20, 6); g.fillRect(AX + 8, ATOP + 14, 32, 4);
  g.fillStyle = '#8a929e'; g.fillRect(AX - 6, ATOP, 56, 2); g.fillStyle = '#2a2c34'; g.fillRect(AX + 2, ATOP + 6, 48, 2);
  // state
  const sparks = [], embers = [];
  let t = 0, prevP = 0, flash = 0, heat = 0, big = 0;
  const HAM_UP = -2.0, HAM_DN = .25;
  function burst(n, power) {
    for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (Math.random() - .5) * 2.6; const v = (60 + Math.random() * 140) * power; sparks.push({ x: HIT.x + 2, y: HIT.y - 2, vx: Math.cos(a) * v + 20, vy: Math.sin(a) * v, l: .35 + Math.random() * .4 * power }); }
  }
  function strike(strong) { burst(strong ? 46 : 12, strong ? 1.5 : 1); heat = 1; flash = strong ? 1 : .35; if (strong) big = .4; }
  function hammerAngle(p) {
    if (p < .55) { const k = p / .55; return HAM_DN + (HAM_UP - HAM_DN) * (1 - (1 - k) * (1 - k)); }
    if (p < .68) { const k = (p - .55) / .13; return HAM_UP + (HAM_DN - HAM_UP) * k * k; }
    return HAM_DN - .12 * Math.sin((p - .68) / .32 * Math.PI);
  }
  function drawHammer(c, a) {
    c.save(); c.translate(SH.x, SH.y); c.rotate(a); c.scale(1.25, 1.25);
    c.fillStyle = '#1c1016'; c.fillRect(-2, -4, 14, 8); c.fillStyle = '#4a3b52'; c.fillRect(-1, -3, 12, 6); c.fillStyle = '#66547a'; c.fillRect(-1, -3, 12, 2);
    c.fillStyle = '#1c1016'; c.fillRect(10, -5, 8, 10); c.fillStyle = '#3a2a20'; c.fillRect(11, -4, 6, 8);
    c.fillStyle = '#1c1016'; c.fillRect(16, -2, 18, 4); c.fillStyle = '#8a5a2e'; c.fillRect(16, -1, 17, 2);
    c.fillStyle = '#1c1016'; c.fillRect(30, -8, 10, 16); c.fillStyle = '#8a929e'; c.fillRect(31, -7, 8, 14); c.fillStyle = '#c9d1da'; c.fillRect(31, -7, 2, 14); c.fillStyle = '#5a6070'; c.fillRect(37, -7, 2, 14);
    c.restore();
  }
  let lastSprites = null;
  function draw(dt, sprites) {
    t += dt; lastSprites = sprites;
    const c = ctx; c.imageSmoothingEnabled = false;
    c.drawImage(bg, 0, 0);
    // fire in the opening
    c.fillStyle = '#2a0c06'; c.fillRect(OX0, FLOOR - 26, OW, 14);
    for (let x = 0; x < OW; x += 2) {
      const h = 20 + 10 * Math.sin(x * .25 + t * 7) * Math.sin(x * .11 - t * 4.3) + 6 * Math.sin(t * 11 + x);
      const base = FLOOR - 18, top = Math.round(base - Math.max(6, h));
      const X = OX0 + x;
      c.fillStyle = '#c2300f'; c.fillRect(X, top, 2, base - top);
      c.fillStyle = '#ff7a1c'; c.fillRect(X, top + 5, 2, Math.max(0, base - top - 5));
      c.fillStyle = '#ffd23f'; c.fillRect(X, top + 11, 2, Math.max(0, base - top - 11));
      if (x > 14 && x < OW - 14) { c.fillStyle = '#fff2ae'; c.fillRect(X, top + 16, 2, Math.max(0, base - top - 16)); }
    }
    for (let x = 0; x < OW; x += 6) { c.fillStyle = (Math.floor(t * 5 + x) % 3) ? '#ff8a1e' : '#ffd23f'; c.fillRect(OX0 + x + 1, FLOOR - 16 + ((x * 7) % 3), 3, 2); }
    // hot bar on the anvil
    heat = Math.max(0, heat - dt * .25);
    const hb = .55 + .45 * heat;
    c.fillStyle = '#1a0806'; c.fillRect(HIT.x - 12, ATOP - 3, 30, 4);
    c.fillStyle = `rgb(255,${(90 + 120 * heat) | 0},${(30 + 60 * heat) | 0})`; c.fillRect(HIT.x - 11, ATOP - 2, 28, 2);
    // mole + hammer
    const cyc = 1.25, p = (t % cyc) / cyc;
    if (prevP < .68 && p >= .68) strike(false);
    prevP = p;
    const a = hammerAngle(p);
    if (a < -.6) drawHammer(c, a);
    c.drawImage(mole, MX, MY + (p > .68 && p < .76 ? 1 : 0), 22 * MS, 24 * MS);
    if (a >= -.6) drawHammer(c, a);
    // player
    if (sprites) { c.save(); c.translate(236, FLOOR); c.scale(-2, 2); c.drawImage(sprites[0], -(OX + 6), -(OY + 20) + (Math.floor(t * 2) % 2 ? 0 : 0)); c.restore(); }
    // embers from the furnace
    if (Math.random() < dt * 14) embers.push({ x: OX0 + 10 + Math.random() * (OW - 20), y: FLOOR - 30, vy: -30 - Math.random() * 40, ph: Math.random() * 6, l: 1 });
    for (let i = embers.length - 1; i >= 0; i--) { const e = embers[i]; e.y += e.vy * dt; e.l -= dt * .6; if (e.l <= 0) { embers.splice(i, 1); continue; } c.fillStyle = `rgba(255,${(150 + 80 * e.l) | 0},60,${e.l.toFixed(2)})`; c.fillRect(Math.round(e.x + Math.sin(t * 3 + e.ph) * 4), Math.round(e.y), 1, 1); }
    // sparks
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i]; s.vy += 420 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.l -= dt;
      if (s.y > FLOOR) { s.y = FLOOR; s.vy *= -.35; s.vx *= .6; }
      if (s.l <= 0) { sparks.splice(i, 1); continue; }
      c.fillStyle = s.l > .3 ? '#fff6c8' : s.l > .15 ? '#ffd23f' : '#ff7a1c';
      c.fillRect(Math.round(s.x), Math.round(s.y), 2, 1);
      if (s.l > .25) c.fillRect(Math.round(s.x - s.vx * .012), Math.round(s.y - s.vy * .012), 1, 1);
    }
    // lighting: warm glows over a dark room
    c.fillStyle = 'rgba(10,4,12,.3)'; c.fillRect(0, 0, VW, VH);
    c.globalCompositeOperation = 'lighter';
    const fl = .9 + .1 * Math.sin(t * 13) * Math.sin(t * 7.3);
    let gr = c.createRadialGradient(OX0 + OW / 2, FLOOR - 30, 4, OX0 + OW / 2, FLOOR - 30, 230 * fl);
    gr.addColorStop(0, 'rgba(255,140,50,.55)'); gr.addColorStop(.4, 'rgba(255,90,30,.18)'); gr.addColorStop(1, 'rgba(255,80,20,0)');
    c.fillStyle = gr; c.fillRect(0, 0, 360, VH);
    gr = c.createRadialGradient(HIT.x, HIT.y, 2, HIT.x, HIT.y, 70 + 40 * flash);
    gr.addColorStop(0, `rgba(255,200,110,${(.25 + .5 * flash).toFixed(2)})`); gr.addColorStop(1, 'rgba(255,140,60,0)');
    c.fillStyle = gr; c.fillRect(HIT.x - 120, HIT.y - 120, 240, 240);
    c.globalCompositeOperation = 'source-over';
    flash = Math.max(0, flash - dt * 3);
    if (big > 0) { c.fillStyle = `rgba(255,240,200,${(big * .5).toFixed(2)})`; c.fillRect(0, 0, VW, VH); big = Math.max(0, big - dt * 2); }
    drawVignette();
  }
  return { draw, strike };
})();
const FORGE_ICONS = {
  speed: ['......kkkk..', '.....kyyyk..', '....kyyyk...', '...kyyyk....', '..kyyyykkk..', '..kyyyyyyyk.', '...kkkyyyk..', '.....kyyk...', '....kyyk....', '...kyyk.....', '...kyk......', '...kk.......'],
  jump: ['..kkkkkkkk..', '..krrrrrrk..', '..kkkkkkkk..', '...kwwwwk...', '..kwkkkkwk..', '...kwwwwk...', '..kwkkkkwk..', '...kwwwwk...', '..kwkkkkwk..', '...kwwwwk...', '.kkkkkkkkkk.', '.kggggggggk.'],
  dbl: ['............', '.....kk.....', '....kcck....', '...kcccck...', '..kcckkcck..', '..kkk..kkk..', '.....kk.....', '....kcck....', '...kcccck...', '..kcckkcck..', '..kkk..kkk..', '............'],
  shield: ['.kkkkkkkkkk.', 'kyyyyyyyyyyk', 'kybbbbbbbbyk', 'kybBbbbbbbyk', 'kybBbbbbbbyk', 'kybBbbbbbbyk', '.kybbbbbbyk.', '.kybbbbbbyk.', '..kybbbbyk..', '...kybbyk...', '....kyyk....', '.....kk.....'],
  magnet: ['............', '.kkkk..kkkk.', '.kwwk..kwwk.', '.kwwk..kwwk.', '.kkkk..kkkk.', '.krrk..krrk.', '.krrk..krrk.', '.krrkkkkrrk.', '.krrrrrrrrk.', '..krrrrrrk..', '...kkkkkk...', '............'],
  slow: ['.kkkkkkkkkk.', '.kWWWWWWWWk.', '..kssssssk..', '..kssssssk..', '...kssssk...', '....kssk....', '....kcck....', '...kccsck...', '..kccssssk..', '..kcssssssk.', '.kWWWWWWWWk.', '.kkkkkkkkkk.'],
};
const FORGE_ICP = { k: '#1a1018', y: '#ffd23f', r: '#e63946', w: '#e8eef5', g: '#8a8f9e', c: '#9ad1ff', b: '#3a7bd5', B: '#7fb2ff', s: '#f2c14e', W: '#a0683a' };
const FORGE_SAY = {
  open: ['어서 와! 불이 뜨거울 때 두드려야지.', '오, 꽤 올라왔구먼. 뭘 손봐 줄까?', '위로 갈수록 함정이 고약해져. 단단히 준비해.', '파도 소리가 여기까지 들리는군. 서두르자고!'],
  buy: ['탕! 탕! 훨씬 단단해졌어!', '좋아, 이 정도면 파도도 무섭지 않지.', '솜씨 좀 봐라, 반짝반짝하지?', '불맛 제대로 들었다!'],
  poor: ['재료가 모자라는구먼. 보석을 더 모아 와.', '외상은 안 돼!'],
  max: ['그건 더 손볼 데가 없어. 최고급이야.'],
  shop: ['장신구도 내가 직접 만든 거야. 하나 골라 봐.'],
  wear: ['잘 어울리는구먼!', '오, 멋쟁이가 됐어.'],
};
let sayTimer = 0;
function forgeSay(kind) {
  const el = $('fSay'); if (!el) return; const l = FORGE_SAY[kind]; el.textContent = l[Math.floor(Math.random() * l.length)];
  el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
}

// ------------------------------------------------------------------ loop
let last = performance.now();
function songFor() { return L ? themeIdx(L.f) : 0; }
let menuL = null;
const MENU_P = { x: 0, y: 0, w: 12, h: 20, g: 1, face: 1, vx: 0, mode: 'menu', t: 0, sq: 0, shield: 0, hidden: true };
function frame(now) {
  let dt = Math.min(1 / 30, (now - last) / 1000); last = now;
  if (screen === 'play' && L) {
    if (slow > 0) { slow -= dt; dt *= .3; }
    if (hitstop > 0) { hitstop -= dt; dt = 0; }
    let left = dt; while (left > 0) { const s = Math.min(1 / 120, left); update(s); input.jp = false; left -= s; }
    stepFade(dt);
    draw(); drawFade();
  } else if (screen === 'rest' || (screen === 'modal' && screenBeforeModal === 'rest')) {
    FORGE.draw(dt, sprite);
  } else if (L && (screen === 'pause' || screen === 'modal')) {
    draw(); ctx.fillStyle = 'rgba(10,5,20,.35)'; ctx.fillRect(0, 0, VW, VH);
  } else {
    TITLE.draw(dt, menuSprite);
    const lc = $('logo'); if (lc && screen === 'menu') LOGO.draw(lc, now);
  }
  if (AC) musicTick(screen === 'menu' || screen === 'how' || screen === 'avatar' ? themeIdx(S.floor) : songFor());
  requestAnimationFrame(frame);
}
document.querySelectorAll('.mute').forEach(b => b.onclick = () => { audio(); setMusic(!music.on); });
setMusic(music.on);
refreshMenu(); show('menu');
if (location.hash === '#debug') window.__g = { get L() { return L; }, get cam() { return cam; }, get input() { return input; }, step: dt => { update(dt); input.jp = false; }, get P() { return P; }, startFloor, openRest, genFloor, show, play, get wallX() { return wallX; }, set wallX(v) { wallX = v; }, get liquidY() { return liquidY; }, set liquidY(v) { liquidY = v; }, S };
requestAnimationFrame(frame);
}
