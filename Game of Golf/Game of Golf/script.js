/* Game of Golf - script.js */

const $ = s => document.querySelector(s);

/* ---------------------------------------------------------
   Icons (small inline SVGs, injected where the HTML has data-ic)
--------------------------------------------------------- */
const ICONS = {
  flag:     '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/>',
  target:   '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  star:     '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
  clock:    '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  heart:    '<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>',
  restart:  '<polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/>',
  undo:     '<polyline points="9 14 4 9 9 4"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/>',
  grid:     '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  bars:     '<path d="M18 20V10M12 20V4M6 20v-6"/>',
  award:    '<circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/>',
  volume:   '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"/>',
  mute:     '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/>',
  help:     '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
  trash:    '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6M10 11v6M14 11v6M9 6V4h6v2"/>',
  play:     '<polygon points="6 3 20 12 6 21 6 3"/>',
  trophy:   '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3"/>',
  xcircle:  '<circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>'
};
const svgIcon = name => '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICONS[name] + '</svg>';
function hydrateIcons() {
  document.querySelectorAll('[data-ic]').forEach(el => { el.innerHTML = svgIcon(el.dataset.ic); });
}

/* ---------------------------------------------------------
   Canvas and constants
--------------------------------------------------------- */
const canvas = $('#c');
const ctx = canvas.getContext('2d');
const W = 800, H = 500;
let dpr = 0;      // drawing scale, set in resizeCanvas()

// The canvas is drawn at the size it is shown on screen, so the picture stays sharp.
function resizeCanvas() {
  const cssW = canvas.clientWidth || W;
  const nd = Math.min(3, Math.max(1, cssW / W) * (window.devicePixelRatio || 1));
  if (dpr && Math.abs(nd - dpr) < .05) return;
  dpr = nd;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  if (LV.length) buildBG();
}

// playable area inside the wooden border
const X0 = 20, Y0 = 20, X1 = 780, Y1 = 480;
const BALL_R = 8, HOLE_R = 13;
const MAX_PULL = 140, MAX_SPEED = 16;
const ROUND_LEN = 9;      // holes in one round
const START_LIVES = 3;
const TOP_SCORES = 5;     // leaderboard size

/* ---------------------------------------------------------
   Course themes (only colours change)
--------------------------------------------------------- */
const THEMES = {
  forest: { a:'#46b15a', b:'#3da552', base:'#1d5a33', wall1:'#b98354', wall2:'#8a5a34', wallEdge:'#e0b182',
            border1:'#b98354', border2:'#7e502d', sand:'#ecd593', sandA:'#d2b772', sandB:'#f7e4ac', sandEdge:'#c9ae66' },
  desert: { a:'#e2c07c', b:'#d8b36c', base:'#c79a52', wall1:'#b0643c', wall2:'#86452a', wallEdge:'#d98f64',
            border1:'#a65a36', border2:'#6e3a20', sand:'#b8854a', sandA:'#a1713b', sandB:'#c9995d', sandEdge:'#8f6430' },
  snow:   { a:'#dbe9f4', b:'#cfe1ef', base:'#b9d0e2', wall1:'#7f9db8', wall2:'#5d7b96', wallEdge:'#b4cde0',
            border1:'#6f8fab', border2:'#4d6a85', sand:'#aec7da', sandA:'#9ab5ca', sandB:'#c8dbe9', sandEdge:'#7f9fb8' },
  night:  { a:'#1f5a4a', b:'#1a4e40', base:'#123a30', wall1:'#5b4b7a', wall2:'#3e3258', wallEdge:'#8a77b5',
            border1:'#4c3f69', border2:'#2e2542', sand:'#6c6a52', sandA:'#58563f', sandB:'#837f62', sandEdge:'#8d8a68' }
};
let theme = 'forest';

/* ---------------------------------------------------------
   Levels
   s = start, h = hole, w = walls [x,y,w,h], sand/water = [x,y,w,h],
   b = bumpers, p = portals, mill = windmills, mv = moving walls
--------------------------------------------------------- */
const BASE = [
  { n:'First Swing',  par:2, s:[110,250], h:[690,250] },
  { n:'The Wall',     par:3, s:[100,250], h:[700,250], w:[[385,20,30,300]] },
  { n:'Sandy Shores', par:3, s:[100,250], h:[700,250], sand:[[310,20,180,460]] },
  { n:'Water Hazard', par:3, s:[100,400], h:[700,100], water:[[340,130,120,350]] },
  { n:'Bumper Park',  par:3, s:[100,250], h:[700,250], b:[[300,160],[300,340],[450,250],[580,150],[580,350]] },
  { n:'Windmill',     par:3, s:[100,250], h:[700,250], w:[[385,20,30,170],[385,310,30,170]], mill:[{x:400,y:250,len:55,sp:2}] },
  { n:'Wormhole',     par:3, s:[100,250], h:[700,400], w:[[385,20,30,460]], p:[[250,250],[540,110]] },
  { n:'Gatekeeper',   par:4, s:[90,420],  h:[710,110], w:[[200,20,30,340],[400,140,30,340],[600,20,30,340]],
    sand:[[430,360,170,120]], mv:[{x:270,y:230,w:90,h:20,ay:140,sp:1.6}] },
  { n:'Grand Finale', par:5, s:[90,420],  h:[715,400], w:[[250,20,25,320],[480,160,25,320]],
    sand:[[275,380,205,100]], b:[[380,120],[380,260]], water:[[540,400,70,80]], mill:[{x:630,y:250,len:60,sp:-2.2}] }
];

// g = gap size, p = extra par, hv = max speed to drop in, dots = aim dots,
// haz = hazard chance, t = seconds per hole, ms = extra strokes allowed over par
const DIFF = {
  easy:   { g:1.3, p:1, hv:11, dots:12, haz:.6,  t:60, ms:5 },
  medium: { g:1,   p:0, hv:9,  dots:8,  haz:1,   t:45, ms:4 },
  hard:   { g:.8,  p:0, hv:7,  dots:4,  haz:1.3, t:30, ms:3 }
};
let dif = 'medium';
let LV = [];
let daily = false;                 // true while playing the daily challenge
const cd = () => DIFF[daily ? 'medium' : dif];   // settings in use (daily is always medium)

const NAME_A = ['Green','Eagle','Birdie','Sunny','Lucky','Misty','Royal','Cosmic'];
const NAME_B = ['Mile','Run','Bay','Ridge','Valley','Links','Trail','Dunes'];

// small seeded random generator so the same number always gives the same hole
function rng(seed) {
  return () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
}

// builds one random hole. i = hole number (controls difficulty), seed = random seed
function gen(i, seed, key) {
  const R = rng((seed || i) * 7919 + 13);
  R(); R();
  const k = (i - 8) / 91;
  const D = DIFF[key || dif];
  const gates = Math.min(4, 1 + Math.floor(k * 3 + R() * 1.2));
  const gap = (150 - 55 * k) * D.g;
  const w = [], sand = [], water = [], b = [], mill = [], mv = [], xs = [];
  let prevGap = 250, hasWater = 0;

  // vertical walls with a gap to shoot through
  for (let j = 0; j < gates; j++) {
    const x = 20 + 760 * (j + 1) / (gates + 1);
    xs.push(x);
    let gy = prevGap < 250 ? 330 + R() * 100 : 90 + R() * 100;
    gy = Math.max(20 + gap / 2, Math.min(480 - gap / 2, gy));
    prevGap = gy;
    w.push([x - 12, 20, 24, gy - gap / 2 - 20], [x - 12, gy + gap / 2, 24, 480 - gy - gap / 2]);
    if (k > .2 && R() < .35 * D.haz) {
      mill.push({ x, y: gy, len: Math.max(20, gap / 2 - 16), sp: (R() < .5 ? -1 : 1) * (1.6 + R() * 1.2) });
    }
  }

  // one hazard between each pair of walls
  for (let j = 0; j <= gates; j++) {
    const zx = j ? xs[j - 1] + 27 : 130;
    const ex = j < gates ? xs[j] - 27 : 670;
    const zw = ex - zx;
    if (zw < 50 || R() > Math.min(.95, (.4 + k * .5) * D.haz)) continue;
    const cx = (zx + ex) / 2, f = R();
    if (f < .3) {
      const sw = Math.min(zw, 90);
      sand.push([cx - sw / 2, 20, sw, 460]);
    } else if (f < .55) {
      const ww = Math.min(zw, 64), hh = 150 + R() * 70;
      water.push([cx - ww / 2, R() < .5 ? 20 : 480 - hh, ww, hh]);
      hasWater = 1;
    } else if (f < .8 || zw < 100) {
      for (let n = 1 + (R() * 2 | 0); n > 0; n--) b.push([zx + zw * (.2 + R() * .6), 70 + R() * 360]);
    } else {
      mv.push({ x: cx - 45, y: 240, w: 90, h: 20, ay: 110, sp: 1.2 + R() });
    }
  }

  return {
    n: NAME_A[R() * 8 | 0] + ' ' + NAME_B[R() * 8 | 0],
    par: Math.min(7, 1 + gates + hasWater) + D.p,
    s: [65 + R() * 20, 60 + R() * 380],
    h: [705 + R() * 30, 60 + R() * 380],
    w, sand, water, b, mill, mv
  };
}

function buildLV() {
  const D = DIFF[dif];
  LV = BASE.map(d => ({ ...d, par: d.par + D.p }));
  for (let i = 9; i < 100; i++) LV.push(gen(i));
}

// number like 20261210, used as the daily seed
function dayKey(d) { return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }
function dateLabel() { return new Date().toLocaleDateString(undefined, { day:'numeric', month:'short' }); }
function dailyHole() { return gen(60, dayKey(new Date()), 'medium'); }

/* ---------------------------------------------------------
   Saved data (localStorage)
--------------------------------------------------------- */
function store(key, def) {
  try {
    const v = localStorage.getItem(key);
    return v === null ? def : JSON.parse(v);
  } catch (e) { return def; }
}
function save(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* storage not available */ }
}

/* ---------------------------------------------------------
   Game state
--------------------------------------------------------- */
let lv = 0, ball, lastPos, state = 'aim';      // aim | roll | sink | done
let strokes = 0, total = 0, score = 0, lives = START_LIVES;
let done = 0, roundStart = 0, waterHits = 0;
let timeLeft = 45, lastSec = -1;
let started = false, muted = false;
let t = 0, cool = 0, sunk = 0;
let trail = [], particles = [], bumperPop = [];
let pointer = null, dragging = false;
let bg, toastTimer;
let best = {}, hi = 0, hiStart = 0;
let lastRes = { pts:0, str:0, comp:0 };       // what the last hole gave, used by "Retry"
let earned = store('gog-ach', {});
let floaters = [];                              // "+180" style texts that float up
let seenHint = store('gog-hint', false);        // the drag tutorial is shown until the first shot
let resToken = 0, shownLives = -1;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const inRect = (x, y, r) => x >= r[0] && x <= r[0] + r[2] && y >= r[1] && y <= r[1] + r[3];
const maxStrokes = d => d.par + cd().ms;
const paused = () => !started || !!document.querySelector('.ov.on');

function loadBest() { best = store('gog-best-' + dif, {}); }
function loadHi() { hi = store('gog-hi-' + dif, 0); }
function commitHi() {
  if (daily) return;
  if (score > hi) { hi = score; save('gog-hi-' + dif, hi); }
}
function playerName() {
  return ($('#pName').value.trim() || 'Player').slice(0, 12);
}

/* ---------------------------------------------------------
   Sound
--------------------------------------------------------- */
let ac;
function initAudio() {
  if (!ac) {
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { /* no audio */ }
  }
}
function tone(freq, dur, type, vol, slideTo, delay) {
  if (muted || !ac) return;
  const T = ac.currentTime + (delay || 0);
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(freq, T);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, T + dur);
  g.gain.setValueAtTime(vol || .08, T);
  g.gain.exponentialRampToValueAtTime(.001, T + dur);
  o.connect(g);
  g.connect(ac.destination);
  o.start(T);
  o.stop(T + dur);
}

/* ---------------------------------------------------------
   Loading a hole, drawing the HUD
--------------------------------------------------------- */
function load(i) {
  lv = i;
  const d = LV[i];
  ball = { x:d.s[0], y:d.s[1], vx:0, vy:0 };
  lastPos = { x:d.s[0], y:d.s[1] };
  strokes = 0; state = 'aim'; trail = []; particles = []; floaters = []; sunk = 0; cool = 0; resToken++;
  bumperPop = (d.b || []).map(() => 0);
  timeLeft = cd().t; lastSec = -1;
  buildBG();
  hud();
  document.querySelectorAll('.ov').forEach(o => o.classList.remove('on'));
}

function startRound(i) {
  const wasDaily = daily;
  commitHi();
  if (wasDaily) { daily = false; buildLV(); }
  roundStart = i; score = 0; total = 0; lives = START_LIVES; done = 0; waterHits = 0;
  hiStart = hi;
  load(i);
}

function startDaily() {
  initAudio();
  started = true;
  if (!daily) commitHi();
  daily = true;
  LV = [dailyHole()];
  roundStart = 0; score = 0; total = 0; lives = START_LIVES; done = 0; waterHits = 0;
  load(0);
}

// sets a number in the score board and plays a small "bump" when it changes
function setNum(sel, val, bump) {
  const el = $(sel), v = String(val);
  if (el.textContent === v) return;
  el.textContent = v;
  if (bump) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
}

const HEART = '<path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>';

function hud() {
  const d = LV[lv];
  $('#hHole').textContent = daily ? 'Daily challenge' : 'Hole ' + (lv + 1);
  $('#hSub').textContent = 'Par ' + d.par + ' \u00b7 ' + d.n + (daily ? '' : ' \u00b7 ' + Math.min(done + 1, ROUND_LEN) + ' of ' + ROUND_LEN);
  setNum('#hStr', strokes + ' / ' + maxStrokes(d), true);
  setNum('#hScore', score, true);
  $('#hTime').textContent = Math.max(0, Math.ceil(timeLeft)) + 's';
  $('#timeFill').style.width = clamp(timeLeft / cd().t * 100, 0, 100) + '%';
  $('#cTime').classList.toggle('low', timeLeft <= 10);

  // hearts are only redrawn when the number of lives changes
  if (lives !== shownLives) {
    const lost = shownLives > lives ? lives : -1;          // heart that was just lost gets the break animation
    let h = '';
    for (let i = 0; i < START_LIVES; i++) {
      const cls = i < lives ? '' : (i === lost ? ' lost break' : ' lost');
      h += '<svg class="life' + cls + '" viewBox="0 0 24 24" aria-hidden="true">' + HEART + '</svg>';
    }
    $('#hLives').innerHTML = h;
    $('#hLives').setAttribute('aria-label', lives + ' lives left');
    shownLives = lives;
  }
  $('#hHi').textContent = daily ? (store('gog-daily', {})[dayKey(new Date())] || { score:0 }).score : Math.max(hi, score);
}

function toast(msg) {
  const e = $('#toast');
  e.textContent = msg;
  e.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => e.classList.remove('on'), 1600);
}

/* ---------------------------------------------------------
   Drawing
--------------------------------------------------------- */
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }

function drawWall(c, x, y, w, h) {
  const th = THEMES[theme];
  c.fillStyle = 'rgba(0,0,0,.2)';
  c.beginPath(); c.roundRect(x + 4, y + 5, w, h, 6); c.fill();
  const g = c.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, th.wall1);
  g.addColorStop(1, th.wall2);
  c.fillStyle = g;
  c.beginPath(); c.roundRect(x, y, w, h, 6); c.fill();
  // wood grain lines
  c.save();
  c.beginPath(); c.roundRect(x, y, w, h, 6); c.clip();
  c.strokeStyle = 'rgba(0,0,0,.13)'; c.lineWidth = 1;
  if (h >= w) { for (let gx = x + 5; gx < x + w; gx += 6) { c.beginPath(); c.moveTo(gx, y); c.lineTo(gx, y + h); c.stroke(); } }
  else { for (let gy = y + 5; gy < y + h; gy += 6) { c.beginPath(); c.moveTo(x, gy); c.lineTo(x + w, gy); c.stroke(); } }
  c.restore();
  c.strokeStyle = th.wallEdge; c.lineWidth = 2;
  c.beginPath(); c.roundRect(x + 1, y + 1, w - 2, h - 2, 5); c.stroke();
}

// the static part of the hole (grass, sand, walls, cup) is drawn once into bg
function buildBG() {
  const d = LV[lv], th = THEMES[theme];
  bg = document.createElement('canvas');
  bg.width = Math.round(W * dpr); bg.height = Math.round(H * dpr);
  const c = bg.getContext('2d');
  c.setTransform(bg.width / W, 0, 0, bg.height / H, 0, 0);

  c.fillStyle = th.base;
  c.fillRect(0, 0, W, H);

  // grass stripes + sand
  c.save();
  c.beginPath(); c.roundRect(X0, Y0, X1 - X0, Y1 - Y0, 14); c.clip();
  for (let x = X0, i = 0; x < X1; x += 40, i++) {
    c.fillStyle = i % 2 ? th.b : th.a;
    c.fillRect(x, Y0, 40, Y1 - Y0);
  }
  (d.sand || []).forEach(r => {
    c.fillStyle = th.sand;
    c.fillRect(...r);
    let s = r[0] * 7 + r[1];
    for (let i = 0; i < r[2] * r[3] / 90; i++) {
      s = (s * 9301 + 49297) % 233280; const a = s / 233280;
      s = (s * 9301 + 49297) % 233280; const b = s / 233280;
      c.fillStyle = i % 2 ? th.sandA : th.sandB;
      c.fillRect(r[0] + a * r[2], r[1] + b * r[3], 2, 2);
    }
    c.strokeStyle = th.sandEdge; c.lineWidth = 3;
    c.strokeRect(r[0] + 1, r[1] + 1, r[2] - 2, r[3] - 2);
  });

  // grass texture: lots of tiny light and dark blades
  const tr = rng(lv * 131 + 7);
  for (let i = 0; i < 1500; i++) {
    const gx = X0 + tr() * (X1 - X0), gy = Y0 + tr() * (Y1 - Y0);
    c.fillStyle = tr() < .5 ? 'rgba(255,255,255,.055)' : 'rgba(0,0,0,.07)';
    c.fillRect(gx, gy, 1.2, 3 + tr() * 3);
  }
  // soft light in the middle, darker towards the edges
  const vg = c.createRadialGradient(W / 2, H / 2, H * .25, W / 2, H / 2, W * .62);
  vg.addColorStop(0, 'rgba(255,255,255,.07)');
  vg.addColorStop(1, 'rgba(0,0,0,' + (theme === 'snow' ? .1 : .3) + ')');
  c.fillStyle = vg;
  c.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
  c.restore();

  // wooden border
  [[0, 0, W, Y0], [0, Y1, W, H - Y1], [0, 0, X0, H], [X1, 0, W - X1, H]].forEach(r => {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, th.border1);
    g.addColorStop(1, th.border2);
    c.fillStyle = g;
    c.fillRect(...r);
  });
  c.strokeStyle = th.wallEdge; c.lineWidth = 2;
  c.strokeRect(X0 - 1, Y0 - 1, X1 - X0 + 2, Y1 - Y0 + 2);

  (d.w || []).forEach(r => drawWall(c, ...r));

  // cup
  const [hx, hy] = d.h;
  c.fillStyle = 'rgba(0,0,0,.27)';
  c.beginPath(); c.arc(hx, hy, HOLE_R + 3, 0, 7); c.fill();
  const g = c.createRadialGradient(hx, hy, 2, hx, hy, HOLE_R);
  g.addColorStop(0, '#000');
  g.addColorStop(1, '#222');
  c.fillStyle = g;
  c.beginPath(); c.arc(hx, hy, HOLE_R, 0, 7); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 2;
  c.beginPath(); c.arc(hx, hy, HOLE_R + 1, 0, 7); c.stroke();
}

function setTheme(name) {
  if (!THEMES[name]) name = 'forest';
  theme = name;
  document.documentElement.dataset.theme = name;
  save('gog-theme', name);
  document.querySelectorAll('[data-t]').forEach(b => b.classList.toggle('on', b.dataset.t === name));
  if (LV.length) buildBG();
}

function draw() {
  ctx.clearRect(0, 0, W, H);
  ctx.drawImage(bg, 0, 0, W, H);
  const d = LV[lv];

  // water
  (d.water || []).forEach(r => {
    const g = ctx.createLinearGradient(0, r[1], 0, r[1] + r[3]);
    g.addColorStop(0, '#4cc3ff');
    g.addColorStop(1, '#1f7ad0');
    ctx.save();
    rr(r[0], r[1], r[2], r[3], 10);
    ctx.fillStyle = g; ctx.fill(); ctx.clip();
    ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 2;
    for (let y = r[1] + 10; y < r[1] + r[3]; y += 18) {
      ctx.beginPath();
      for (let x = r[0]; x <= r[0] + r[2]; x += 6) ctx.lineTo(x, y + Math.sin(x * .08 + t * .07 + y) * 3);
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = '#e8f6ff'; ctx.lineWidth = 3;
    rr(r[0], r[1], r[2], r[3], 10); ctx.stroke();
  });

  // portals
  (d.p || []).forEach((p, i) => {
    const g = ctx.createRadialGradient(p[0], p[1], 2, p[0], p[1], 20);
    g.addColorStop(0, '#fff');
    g.addColorStop(.5, i ? '#ff9e00' : '#9d4edd');
    g.addColorStop(1, '#3c096c');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(p[0], p[1], 20, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(p[0], p[1], 14, t * .1 + i * 3, t * .1 + i * 3 + 3.5); ctx.stroke();
  });

  // bumpers
  (d.b || []).forEach((b, i) => {
    const s = 1 + bumperPop[i] * .25;
    ctx.fillStyle = 'rgba(0,0,0,.2)';
    ctx.beginPath(); ctx.arc(b[0] + 3, b[1] + 4, 22 * s, 0, 7); ctx.fill();
    const g = ctx.createRadialGradient(b[0] - 6, b[1] - 6, 2, b[0], b[1], 22 * s);
    g.addColorStop(0, '#ffe29a');
    g.addColorStop(1, '#ef476f');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(b[0], b[1], 22 * s, 0, 7); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(b[0], b[1], 13 * s, 0, 7); ctx.stroke();
  });

  // moving walls
  (d.mv || []).forEach(m => drawWall(ctx, ...movingRect(m)));

  // windmills
  (d.mill || []).forEach(m => {
    const [ax, ay, bx, by] = millBar(m);
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(0,0,0,.2)'; ctx.lineWidth = 14;
    ctx.beginPath(); ctx.moveTo(ax + 3, ay + 4); ctx.lineTo(bx + 3, by + 4); ctx.stroke();
    ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 14;
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    ctx.strokeStyle = '#ff7a66'; ctx.lineWidth = 7; ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(m.x, m.y, 9, 0, 7); ctx.fill();
  });

  // ball trail
  trail.forEach((p, i) => {
    ctx.fillStyle = 'rgba(255,255,255,' + (i / trail.length * .35) + ')';
    ctx.beginPath(); ctx.arc(p.x, p.y, BALL_R * i / trail.length, 0, 7); ctx.fill();
  });

  // ball (it shrinks while dropping into the cup)
  const r = BALL_R * (state === 'sink' ? Math.max(0, 1 - sunk) : 1);
  if (r > 0) {
    ctx.fillStyle = 'rgba(0,0,0,.27)';
    ctx.beginPath(); ctx.ellipse(ball.x + 3, ball.y + 4, r, r * .7, 0, 0, 7); ctx.fill();
    const g = ctx.createRadialGradient(ball.x - 3, ball.y - 3, 1, ball.x, ball.y, r);
    g.addColorStop(0, '#fff');
    g.addColorStop(1, '#cfd8dc');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(ball.x, ball.y, r, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 1; ctx.stroke();
  }

  // flag (fades when the ball is close so you can still see the cup)
  const [hx, hy] = d.h;
  const near = Math.hypot(ball.x - hx, ball.y - hy) < 45;
  ctx.globalAlpha = near ? .45 : 1;
  ctx.strokeStyle = '#f1f1f1'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx, hy - 50); ctx.stroke();
  ctx.fillStyle = '#ff3d5a';
  ctx.beginPath();
  ctx.moveTo(hx, hy - 50);
  ctx.lineTo(hx + 26 + Math.sin(t * .1) * 3, hy - 42 + Math.sin(t * .13) * 2);
  ctx.lineTo(hx, hy - 34);
  ctx.fill();
  ctx.globalAlpha = 1;

  // pulsing ring around the ball when it is your turn
  if (state === 'aim' && !dragging && started) {
    const pr = (t * .02) % 1;
    ctx.strokeStyle = 'rgba(255,255,255,' + (.55 * (1 - pr)) + ')'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(ball.x, ball.y, BALL_R + 3 + pr * 14, 0, 7); ctx.stroke();
  }

  // drag tutorial for new players
  if (!seenHint && started && state === 'aim' && !dragging && strokes === 0) {
    const vx = ball.x - d.h[0], vy = ball.y - d.h[1], vl = Math.hypot(vx, vy) || 1;
    const ph = (t % 120) / 120, len = Math.min(1, ph * 1.5) * 55;
    ctx.save();
    ctx.setLineDash([6, 8]); ctx.lineDashOffset = -t * .5;
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(ball.x, ball.y); ctx.lineTo(ball.x + vx / vl * len, ball.y + vy / vl * len); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    ctx.beginPath(); ctx.arc(ball.x + vx / vl * len, ball.y + vy / vl * len, 6, 0, 7); ctx.fill();
    const msg = 'Drag back from the ball, then let go to shoot';
    ctx.font = '600 15px Outfit, system-ui, sans-serif';
    const tw = ctx.measureText(msg).width + 32;
    ctx.fillStyle = 'rgba(8,14,12,.78)';
    rr(W / 2 - tw / 2, 40, tw, 34, 17); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
    ctx.fillText(msg, W / 2, 62);
    ctx.restore();
  }

  // aiming line and power bar
  if (dragging && pointer && state === 'aim') {
    const dx = ball.x - pointer.x, dy = ball.y - pointer.y, l = Math.hypot(dx, dy);
    const pw = clamp(l / MAX_PULL, 0, 1);
    if (l > 10) {
      const ux = dx / l, uy = dy / l, col = 'hsl(' + (120 - pw * 120) + ',90%,55%)';
      ctx.strokeStyle = col; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(ball.x, ball.y); ctx.lineTo(ball.x - ux * pw * MAX_PULL, ball.y - uy * pw * MAX_PULL); ctx.stroke();
      ctx.fillStyle = '#fff';
      for (let i = 1; i <= cd().dots; i++) {
        const dd = i * pw * 28;
        ctx.globalAlpha = Math.max(.15, 1 - i / 14);
        ctx.beginPath(); ctx.arc(ball.x + ux * dd, ball.y + uy * dd, 3.5 - i * .2, 0, 7); ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(0,0,0,.4)'; rr(W / 2 - 100, H - 12, 200, 8, 4); ctx.fill();
      ctx.fillStyle = col; rr(W / 2 - 100, H - 12, 200 * pw, 8, 4); ctx.fill();
    }
  }

  // floating score texts
  floaters.forEach(f => {
    ctx.globalAlpha = Math.min(1, f.l);
    ctx.font = '700 28px Outfit, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(0,0,0,.55)';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = '#ffd166';
    ctx.fillText(f.text, f.x, f.y);
  });
  ctx.globalAlpha = 1; ctx.textAlign = 'start';

  // particles
  particles.forEach(p => {
    ctx.globalAlpha = Math.max(0, p.l);
    ctx.fillStyle = p.c;
    ctx.fillRect(p.x, p.y, p.s, p.s);
  });
  ctx.globalAlpha = 1;
}

/* ---------------------------------------------------------
   Physics
--------------------------------------------------------- */

// bounce the ball off a circle of radius rad at (px,py); e = bounciness
function hit(px, py, rad, e) {
  let nx = ball.x - px, ny = ball.y - py, d = Math.hypot(nx, ny);
  if (d >= rad) return false;
  if (d < 1e-4) { nx = 0; ny = -1; d = 0; } else { nx /= d; ny /= d; }
  ball.x += nx * (rad - d);
  ball.y += ny * (rad - d);
  const dot = ball.vx * nx + ball.vy * ny;
  if (dot < 0) {
    ball.vx -= (1 + e) * dot * nx;
    ball.vy -= (1 + e) * dot * ny;
    if (-dot > 1.5) tone(260 + Math.random() * 60, .06, 'triangle', .07, 120);
  }
  return true;
}

function movingRect(m) {
  const s = Math.sin(t * m.sp * .02);
  return [m.x + (m.ax || 0) * s, m.y + (m.ay || 0) * s, m.w, m.h];
}

function millBar(m) {
  const a = t * m.sp * .02, c = Math.cos(a) * m.len, s = Math.sin(a) * m.len;
  return [m.x - c, m.y - s, m.x + c, m.y + s];
}

function burst(x, y, colors, n, speed) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.28, v = Math.random() * speed;
    particles.push({ x, y, vx:Math.cos(a) * v, vy:Math.sin(a) * v - 1, l:1, c:colors[i % colors.length], s:2 + Math.random() * 3 });
  }
}

// k = how many 60fps frames passed since the last update
function update(k) {
  t += k;
  cool = Math.max(0, cool - k);
  bumperPop = bumperPop.map(v => Math.max(0, v - .05 * k));
  particles.forEach(p => { p.x += p.vx * k; p.y += p.vy * k; p.vy += .12 * k; p.l -= .02 * k; });
  particles = particles.filter(p => p.l > 0);
  floaters.forEach(f => { f.y -= .7 * k; f.l -= .011 * k; });
  floaters = floaters.filter(f => f.l > 0);

  const d = LV[lv];
  if (paused()) return;

  // countdown
  if (state === 'aim' || state === 'roll') {
    timeLeft -= k / 60;
    const sec = Math.ceil(timeLeft);
    if (sec !== lastSec) { lastSec = sec; hud(); }
    if (timeLeft <= 0) {
      timeLeft = 0; state = 'done';
      loseLife('Out of time.');
      return;
    }
  }
  // stroke limit (checked once the ball has stopped)
  if (state === 'aim' && strokes >= maxStrokes(d)) {
    state = 'done';
    loseLife('Out of strokes.');
    return;
  }

  // ball dropping into the cup
  if (state === 'sink') {
    sunk += k / 28;
    ball.x += (d.h[0] - ball.x) * .2 * k;
    ball.y += (d.h[1] - ball.y) * .2 * k;
    if (sunk >= 1) { state = 'done'; finishHole(); }
    return;
  }
  if (state !== 'roll') return;

  const steps = 4;
  for (let i = 0; i < steps; i++) {
    const dt = k / steps;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;

    // outer border
    if (ball.x < X0 + BALL_R) { ball.x = X0 + BALL_R; ball.vx = Math.abs(ball.vx) * .8; tone(240, .05, 'triangle', .06); }
    if (ball.x > X1 - BALL_R) { ball.x = X1 - BALL_R; ball.vx = -Math.abs(ball.vx) * .8; tone(240, .05, 'triangle', .06); }
    if (ball.y < Y0 + BALL_R) { ball.y = Y0 + BALL_R; ball.vy = Math.abs(ball.vy) * .8; tone(240, .05, 'triangle', .06); }
    if (ball.y > Y1 - BALL_R) { ball.y = Y1 - BALL_R; ball.vy = -Math.abs(ball.vy) * .8; tone(240, .05, 'triangle', .06); }

    // walls and moving walls
    (d.w || []).concat((d.mv || []).map(movingRect)).forEach(r => {
      hit(clamp(ball.x, r[0], r[0] + r[2]), clamp(ball.y, r[1], r[1] + r[3]), BALL_R, .8);
    });

    // windmill blades
    (d.mill || []).forEach(m => {
      const [ax, ay, bx, by] = millBar(m), dx = bx - ax, dy = by - ay;
      const u = clamp(((ball.x - ax) * dx + (ball.y - ay) * dy) / (dx * dx + dy * dy), 0, 1);
      if (hit(ax + dx * u, ay + dy * u, BALL_R + 6, 1)) {
        const sp = Math.hypot(ball.vx, ball.vy);
        if (sp < 3) { ball.vx *= 3 / (sp || 1); ball.vy *= 3 / (sp || 1); }
      }
    });

    // bumpers
    (d.b || []).forEach((b, j) => {
      if (hit(b[0], b[1], BALL_R + 22, 1)) {
        const sp = Math.hypot(ball.vx, ball.vy), m = Math.max(sp * 1.1, 5.5) / (sp || 1);
        ball.vx *= m; ball.vy *= m;
        bumperPop[j] = 1;
        burst(b[0], b[1], ['#ffd166', '#ef476f'], 8, 3);
        tone(600, .15, 'sine', .1, 1000);
      }
    });

    // friction (more in sand)
    const inSand = (d.sand || []).some(r => inRect(ball.x, ball.y, r));
    const f = Math.pow(inSand ? .94 : .981, dt);
    ball.vx *= f; ball.vy *= f;

    // water: +1 stroke and back to the last spot
    if ((d.water || []).some(r => inRect(ball.x, ball.y, r))) {
      burst(ball.x, ball.y, ['#7fd4ff', '#fff', '#2a8ad8'], 22, 4);
      tone(400, .4, 'sawtooth', .05, 60);
      strokes++; waterHits++;
      ball.x = lastPos.x; ball.y = lastPos.y; ball.vx = ball.vy = 0;
      state = 'aim'; trail = [];
      toast('Splash! +1 stroke');
      hud();
      return;
    }

    // portals
    if (d.p && cool <= 0) {
      for (let q = 0; q < 2; q++) {
        const a = d.p[q], b = d.p[1 - q];
        if (Math.hypot(ball.x - a[0], ball.y - a[1]) < 14) {
          ball.x = b[0]; ball.y = b[1]; cool = 40;
          burst(b[0], b[1], ['#c77dff', '#fff', '#7b2cbf'], 16, 3);
          tone(300, .3, 'sine', .1, 900);
          trail = [];
          break;
        }
      }
    }

    // cup: drops in if it is slow enough, otherwise gets pulled a little
    const hd = Math.hypot(ball.x - d.h[0], ball.y - d.h[1]), sp = Math.hypot(ball.vx, ball.vy);
    if (hd < HOLE_R - 2 && sp < cd().hv) {
      state = 'sink'; sunk = 0;
      tone(520, .12, 'triangle', .1);
      tone(780, .2, 'triangle', .1, 0, .1);
      burst(d.h[0], d.h[1], ['#ffd166', '#ef476f', '#06d6a0', '#118ab2', '#fff'], 50, 6);
      return;
    } else if (hd < HOLE_R + 14 && sp < 6) {
      ball.vx += (d.h[0] - ball.x) * .004 * dt * 5;
      ball.vy += (d.h[1] - ball.y) * .004 * dt * 5;
    }
  }

  trail.push({ x:ball.x, y:ball.y });
  if (trail.length > 18) trail.shift();
  if (Math.hypot(ball.vx, ball.vy) < .12) { ball.vx = ball.vy = 0; state = 'aim'; trail = []; }
}

/* ---------------------------------------------------------
   Hole result, lives, end of round
--------------------------------------------------------- */
function scoreName(s, par) {
  if (s === 1) return 'Hole in one!';
  const d = s - par;
  return d <= -2 ? 'Eagle' : d === -1 ? 'Birdie' : d === 0 ? 'Par' : d === 1 ? 'Bogey' : d === 2 ? 'Double bogey' : '+' + d;
}

// o = { title, sub, stars (0-3, or -1 for none), rows, msg, retry, next, nextLabel, bad }
function showRes(o) {
  $('#rT').textContent = o.title;
  $('#rSub').textContent = o.sub || '';
  const st = $('#rS');
  st.innerHTML = '';
  if (o.stars >= 0) {
    for (let i = 0; i < 3; i++) {
      const sp = document.createElement('span');
      sp.className = 'star' + (i < o.stars ? ' on' : '');
      sp.style.animationDelay = (.25 + i * .2) + 's';
      sp.textContent = '\u2605';
      st.appendChild(sp);
    }
  }
  const rb = $('#rB');
  rb.innerHTML = '';
  (o.rows || []).forEach(r => {
    const row = document.createElement('div'), a = document.createElement('span'), b = document.createElement('b');
    row.className = 'rrow' + (r[2] ? ' total' : '');
    a.textContent = r[0]; b.textContent = r[1];
    row.append(a, b);
    rb.appendChild(row);
  });
  $('#rP').textContent = o.msg || '';
  $('#ovRes .modal').classList.toggle('bad', !!o.bad);
  $('#bRetry').style.display = o.retry ? '' : 'none';
  $('#bNext').style.display = o.next ? '' : 'none';
  if (o.nextLabel) $('#bNext').textContent = o.nextLabel;
  $('#ovRes').classList.add('on');
}

const roundOver = () => done >= ROUND_LEN || lv === LV.length - 1;
const signed = n => (n >= 0 ? '+' : '-') + Math.abs(n);

function finishHole() {
  const d = LV[lv];
  const stars = strokes <= d.par ? 3 : strokes === d.par + 1 ? 2 : 1;
  total += strokes;

  // points: 100 for the hole, +-50 per shot against par, 2 per second left, 200 for an ace
  const parPts = (d.par - strokes) * 50, timePts = Math.ceil(timeLeft) * 2, acePts = strokes === 1 ? 200 : 0;
  const floorFix = 100 + parPts < 10 ? 10 - (100 + parPts) : 0;      // a hole is always worth at least 10
  const pts = 100 + parPts + floorFix + timePts + acePts;
  score += pts;
  done++;
  lastRes = { pts, str:strokes, comp:1 };

  const rows = [['Hole completed', '+100']];
  if (parPts) rows.push(['Shots vs par (' + signed(strokes - d.par) + ')', signed(parPts)]);
  if (floorFix) rows.push(['Minimum hole score', '+' + floorFix]);
  rows.push(['Time left (' + Math.ceil(timeLeft) + 's)', '+' + timePts]);
  if (acePts) rows.push(['Hole in one bonus', '+' + acePts]);
  rows.push(['Hole total', '+' + pts, true]);

  if (!daily) {
    const o = best[lv];
    if (!o || strokes < o.s) best[lv] = { s:strokes, st:stars };
    else if (stars > o.st) o.st = stars;
    save('gog-best-' + dif, best);
  }

  // badges that depend on a single hole
  if (strokes === 1) unlock('ace');
  if (strokes <= d.par - 2) unlock('eagle');
  const elapsed = cd().t - timeLeft;
  if (elapsed < (dif === 'hard' && !daily ? 15 : 30)) unlock('speed');

  hud();
  floaters.push({ x:d.h[0], y:d.h[1] - 60, text:'+' + pts, l:1.6 });
  [523, 659, 784, 1047].forEach((f, i) => tone(f, .25, 'triangle', .08, 0, i * .1));

  // short pause so the player sees the ball drop and the points float up
  const token = resToken;
  setTimeout(() => {
    if (token !== resToken) return;                  // player already restarted
    showRes({
      title: scoreName(strokes, d.par),
      sub: daily ? 'Daily hole complete' : 'Hole ' + (lv + 1) + ' complete',
      stars, rows, retry:true, next:true,
      nextLabel: roundOver() ? 'See result' : 'Next hole'
    });
  }, 800);
}

function loseLife(msg) {
  lives--;
  lastRes = { pts:0, str:0, comp:0 };
  hud();
  tone(200, .5, 'sawtooth', .08, 60);
  if (lives <= 0) { showEnd(false, msg); return; }
  showRes({
    title:'Life lost', sub:msg, stars:-1, bad:true,
    msg:'You have ' + lives + (lives === 1 ? ' life' : ' lives') + ' left. Try the hole again.',
    retry:true, next:false
  });
}

function confetti() {
  const box = document.createElement('div');
  box.className = 'confetti';
  const colors = ['#ffd166', '#ef476f', '#06d6a0', '#118ab2', '#ffffff', '#c77dff'];
  for (let i = 0; i < 60; i++) {
    const p = document.createElement('i');
    p.style.left = Math.random() * 100 + '%';
    p.style.background = colors[i % colors.length];
    p.style.animationDuration = (2.4 + Math.random() * 2.2) + 's';
    p.style.animationDelay = Math.random() * .8 + 's';
    box.appendChild(p);
  }
  $('#ovEnd').appendChild(box);
  setTimeout(() => box.remove(), 5500);
}

function showEnd(win, msg) {
  const newHigh = !daily && score > hi;
  let place = 0, streak = 0;

  if (daily) {
    if (win) {
      const log = store('gog-daily', {}), key = dayKey(new Date());
      if (!log[key] || score > log[key].score) log[key] = { score, strokes:total };
      save('gog-daily', log);
      streak = dailyStreak();
      unlock('daily');
      if (streak >= 3) unlock('streak');
    }
    place = addScore('gog-lb-daily', { name:playerName(), score, info:total + ' strokes', date:dateLabel() });
  } else {
    commitHi();
    place = addScore('gog-lb', { name:playerName(), score, info:dif[0].toUpperCase() + dif.slice(1), date:dateLabel() });
    if (win) {
      unlock('winner');
      if (waterHits === 0) unlock('dry');
      if (lives === START_LIVES) unlock('clean');
      if (dif === 'hard') unlock('hard');
    }
  }
  hud();

  const avg = done ? score / done : 0;
  const rank = avg >= 220 ? 'Tour Pro' : avg >= 170 ? 'Club Champion' : 'Weekend Golfer';
  let text;
  if (win) text = daily ? 'Nice work. A new hole appears tomorrow.' : 'Round complete. Your rank: ' + rank + '.';
  else text = msg + ' You have no lives left.';
  if (newHigh) text += ' New high score!';
  if (place) text += ' You are #' + place + ' on the leaderboard.';

  $('#eI').innerHTML = svgIcon(win ? 'trophy' : 'xcircle');
  $('#eI').classList.toggle('lose', !win);
  $('#eT').textContent = win ? (daily ? 'Daily challenge done' : 'You win') : 'Game over';
  $('#eM').textContent = text;
  $('#eS').innerHTML = daily
    ? '<div>Score<b>' + score + '</b></div><div>Strokes<b>' + total + '</b></div><div>Streak<b>' + streak + '</b></div>'
    : '<div>Score<b>' + score + '</b></div><div>Holes<b>' + done + '/' + ROUND_LEN + '</b></div><div>High score<b>' + hi + '</b></div>';
  $('#ovEnd').classList.add('on');

  if (win) {
    confetti();
    burst(400, 250, ['#ffd166', '#ef476f', '#06d6a0', '#118ab2', '#fff'], 90, 7);
    [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, .3, 'triangle', .09, 0, i * .12));
  }
}

/* ---------------------------------------------------------
   Daily streak, leaderboard, badges
--------------------------------------------------------- */
function dailyStreak() {
  const log = store('gog-daily', {});
  const d = new Date();
  let n = 0;
  if (!log[dayKey(d)]) d.setDate(d.getDate() - 1);      // today not played yet, count from yesterday
  while (log[dayKey(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

function refreshDailyInfo() {
  const today = store('gog-daily', {})[dayKey(new Date())];
  const s = dailyStreak();
  $('#dInfo').textContent = (today ? "Today's best: " + today.score + ' points.' : 'Today\'s hole is waiting for you.') +
    (s ? ' Streak: ' + s + (s === 1 ? ' day' : ' days') + '.' : '');
}

// adds a score to a top-5 list, returns the place (1-5) or 0 if it did not make it
function addScore(key, entry) {
  if (entry.score <= 0) return 0;
  const list = store(key, []);
  list.push(entry);
  list.sort((a, b) => b.score - a.score);
  const idx = list.indexOf(entry);
  save(key, list.slice(0, TOP_SCORES));
  return idx < TOP_SCORES ? idx + 1 : 0;
}

let lbTab = 'round';
function showLeaderboard() {
  const list = store(lbTab === 'daily' ? 'gog-lb-daily' : 'gog-lb', []);
  const body = $('#lbBody');
  body.innerHTML = '';
  list.forEach((e, i) => {
    const tr = document.createElement('tr');
    [i + 1, e.name, e.score, e.info, e.date].forEach(v => {
      const td = document.createElement('td');
      td.textContent = v;          // textContent so a name can't inject HTML
      tr.appendChild(td);
    });
    body.appendChild(tr);
  });
  $('#lbInfo').textContent = lbTab === 'daily' ? 'Strokes' : 'Mode';
  $('#lbEmpty').textContent = list.length ? '' : 'No scores yet. Finish a ' + (lbTab === 'daily' ? 'daily challenge' : 'round') + ' to get on the board.';
  document.querySelectorAll('#lbTabs button').forEach(b => b.classList.toggle('on', b.dataset.lb === lbTab));
  $('#ovLb').classList.add('on');
}

const BADGES = [
  { id:'ace',    name:'First Hole in One', desc:'Sink a hole with a single stroke.' },
  { id:'eagle',  name:'Eagle Eye',         desc:'Finish a hole two or more strokes under par.' },
  { id:'speed',  name:'Speedrunner',       desc:'Finish a hole in under 30 seconds (15 on Hard).' },
  { id:'dry',    name:'No Water Round',    desc:'Win a round without falling in the water.' },
  { id:'clean',  name:'Clean Sheet',       desc:'Win a round without losing a life.' },
  { id:'winner', name:'Round Winner',      desc:'Complete a 9-hole round.' },
  { id:'hard',   name:'Hard Hitter',       desc:'Complete a round on Hard.' },
  { id:'daily',  name:'Daily Golfer',      desc:'Complete a daily challenge.' },
  { id:'streak', name:'Three in a Row',    desc:'Complete the daily challenge 3 days in a row.' }
];

let badgeQueue = [], badgeBusy = false;
function unlock(id) {
  if (earned[id]) return;
  earned[id] = dateLabel();
  save('gog-ach', earned);
  badgeQueue.push(BADGES.find(b => b.id === id).name);
  if (!badgeBusy) nextBadge();
}
function nextBadge() {
  const name = badgeQueue.shift();
  if (!name) { badgeBusy = false; return; }
  badgeBusy = true;
  const el = $('#ach');
  el.textContent = 'Badge unlocked: ' + name;
  el.classList.add('on');
  tone(880, .15, 'triangle', .08);
  setTimeout(() => { el.classList.remove('on'); setTimeout(nextBadge, 350); }, 2600);
}

function showBadges() {
  const grid = $('#achGrid');
  grid.innerHTML = '';
  let n = 0;
  BADGES.forEach(b => {
    const got = earned[b.id];
    if (got) n++;
    const div = document.createElement('div');
    div.className = 'badge' + (got ? '' : ' locked');
    const title = document.createElement('b'), desc = document.createElement('small');
    title.textContent = b.name;
    desc.textContent = b.desc;
    div.append(title, desc);
    if (got) {
      const when = document.createElement('small');
      when.className = 'when';
      when.textContent = 'Unlocked ' + got;
      div.appendChild(when);
    }
    grid.appendChild(div);
  });
  $('#achCount').textContent = n + ' of ' + BADGES.length + ' unlocked';
  $('#ovAch').classList.add('on');
}

/* ---------------------------------------------------------
   Input (mouse / touch)
--------------------------------------------------------- */
function canvasPoint(e) {
  const r = canvas.getBoundingClientRect();
  return { x:(e.clientX - r.left) * W / r.width, y:(e.clientY - r.top) * H / r.height };
}

canvas.addEventListener('pointerdown', e => {
  initAudio();
  if (state !== 'aim' || paused()) return;
  dragging = true;
  pointer = canvasPoint(e);
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', e => { if (dragging) pointer = canvasPoint(e); });
canvas.addEventListener('pointerup', e => {
  if (!dragging) return;
  pointer = canvasPoint(e);
  dragging = false;
  const dx = ball.x - pointer.x, dy = ball.y - pointer.y, l = Math.hypot(dx, dy);
  if (l < 10 || state !== 'aim') return;
  const v = clamp(l / MAX_PULL, 0, 1) * MAX_SPEED;
  lastPos = { x:ball.x, y:ball.y };
  ball.vx = dx / l * v;
  ball.vy = dy / l * v;
  strokes++;
  state = 'roll';
  if (!seenHint) { seenHint = true; save('gog-hint', true); }
  hud();
  tone(180, .15, 'triangle', .15, 80);
});
canvas.addEventListener('pointercancel', () => { dragging = false; });

/* ---------------------------------------------------------
   Buttons
--------------------------------------------------------- */
function levelMenu() {
  const g = $('#grid');
  g.innerHTML = '';
  LV.forEach((d, i) => {
    const open = i === 0 || best[i - 1];
    const b = document.createElement('button');
    b.className = 'lvl' + (open ? '' : ' lock') + (i === lv && !daily ? ' cur' : '');
    const st = best[i] ? best[i].st : 0;
    b.innerHTML = (i + 1) + '<small>' + (open ? '\u2605'.repeat(st) + '\u2606'.repeat(3 - st) : 'locked') + '</small>';
    if (open) b.addEventListener('click', () => startRound(i));
    g.appendChild(b);
  });
  $('#ovMenu').classList.add('on');
}

$('#bStart').addEventListener('click', () => { initAudio(); started = true; startRound(0); });
$('#bDailyStart').addEventListener('click', startDaily);
$('#bDaily').addEventListener('click', startDaily);
$('#bRe').addEventListener('click', () => {
  if (daily) startDaily(); else startRound(roundStart);
  toast('Restarted');
});
$('#bHole').addEventListener('click', () => load(lv));
$('#bLv').addEventListener('click', levelMenu);
$('#bLb').addEventListener('click', showLeaderboard);
$('#bLbStart').addEventListener('click', showLeaderboard);
$('#bEndLb').addEventListener('click', showLeaderboard);
$('#bAch').addEventListener('click', showBadges);
$('#bAchStart').addEventListener('click', showBadges);
$('#bSn').addEventListener('click', () => {
  muted = !muted;
  $('#sndTxt').textContent = muted ? 'Sound off' : 'Sound on';
  $('#sndIc').innerHTML = svgIcon(muted ? 'mute' : 'volume');
});
function showHelp() { $('#ovHelp').classList.add('on'); }
$('#bHelp').addEventListener('click', showHelp);
$('#bHelpStart').addEventListener('click', showHelp);
$('#bReset').addEventListener('click', () => {
  if (!confirm('Delete all saved scores, badges and progress?')) return;
  try {
    Object.keys(localStorage)
      .filter(k => k.startsWith('gog-') && k !== 'gog-theme' && k !== 'gog-name')
      .forEach(k => localStorage.removeItem(k));
  } catch (e) { /* ignore */ }
  best = {}; hi = 0; earned = {};
  startRound(0);
  toast('Progress reset');
});
$('#bRetry').addEventListener('click', () => {
  score -= lastRes.pts; total -= lastRes.str; done -= lastRes.comp;
  lastRes = { pts:0, str:0, comp:0 };
  load(lv);
});
$('#bNext').addEventListener('click', () => {
  if (roundOver()) showEnd(true); else load(lv + 1);
});
$('#bAgain').addEventListener('click', () => { if (daily) startDaily(); else startRound(0); });

document.querySelectorAll('[data-close]').forEach(b =>
  b.addEventListener('click', () => b.closest('.ov').classList.remove('on')));
document.querySelectorAll('#lbTabs button').forEach(b =>
  b.addEventListener('click', () => { lbTab = b.dataset.lb; showLeaderboard(); }));
document.querySelectorAll('[data-t]').forEach(b =>
  b.addEventListener('click', () => setTheme(b.dataset.t)));
$('#pName').addEventListener('input', e => save('gog-name', e.target.value));

addEventListener('keydown', e => {
  if (e.key === 'Escape') ['#ovHelp', '#ovAch', '#ovLb', '#ovMenu'].forEach(id => $(id).classList.remove('on'));
  if (e.key.toLowerCase() === 'r' && e.target.tagName !== 'INPUT' && !paused()) load(lv);
});

// difficulty buttons (there are two sets: page and start screen)
const DIFF_TEXT = {
  easy:   'Easy: 60 seconds per hole, 5 spare shots and wide gaps.',
  medium: 'Medium: 45 seconds per hole, 4 spare shots.',
  hard:   'Hard: 30 seconds per hole, 3 spare shots and narrow gaps.'
};
function setDiffButtons() {
  document.querySelectorAll('[data-d]').forEach(b => b.classList.toggle('on', b.dataset.d === dif));
  $('#dDesc').textContent = DIFF_TEXT[dif];
}
document.querySelectorAll('[data-d]').forEach(b => b.addEventListener('click', () => {
  commitHi();
  dif = b.dataset.d;
  daily = false;
  setDiffButtons();
  loadBest(); loadHi(); buildLV();
  if (started) {
    let unlocked = 0;
    while (unlocked < 99 && best[unlocked]) unlocked++;
    startRound(Math.min(roundStart, unlocked));
    toast('Difficulty: ' + dif);
  } else {
    score = 0; total = 0;
    load(0);
    $('#ovStart').classList.add('on');
  }
}));

/* ---------------------------------------------------------
   Main loop and start-up
--------------------------------------------------------- */
let lastTime = performance.now();
function loop(ts) {
  const k = Math.min(2, (ts - lastTime) / 16.667);
  lastTime = ts;
  update(k);
  draw();
  requestAnimationFrame(loop);
}

hydrateIcons();
resizeCanvas();
new ResizeObserver(resizeCanvas).observe(canvas);
$('#pName').value = store('gog-name', '');
setDiffButtons();
buildLV();
loadBest();
loadHi();
setTheme(store('gog-theme', 'forest'));
load(0);
refreshDailyInfo();
$('#ovStart').classList.add('on');
requestAnimationFrame(loop);
