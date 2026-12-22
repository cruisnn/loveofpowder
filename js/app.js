// Runs the mountain: time of day, weather, camera, touch, and whatever the signs ask for.
import { Scene } from './scene.js';
import { Skier } from './skier.js';
import { Sound } from './sound.js';
import { UI } from './ui.js';
import { PANELS } from './panels.js';
import { layout } from './layout.js';
import { clean, runs } from './glyphs.js';
import { weather } from './weather.js';
import { clamp, mix, smooth, css, palette, sunAt, moonPhase } from './light.js';

const $ = (id) => document.getElementById(id), root = $('app'), canvas = $('scene'), splash = $('splash');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const pause = (secs) => new Promise((ok) => setTimeout(ok, secs * 1000));
const inOut = (t) => t * t * (3 - 2 * t), easeOut = (t) => 1 - Math.pow(1 - t, 3);

// Hours are Niseko time. They keep counting past 24 so the sun always moves the short way round.
const HOUR = 3600e3, DAY = 24 * HOUR, midnight = Math.floor((Date.now() + 9 * HOUR) / DAY) * DAY - 9 * HOUR;
const now = () => (Date.now() / HOUR + 9) % 24, wrap = (h) => ((h % 24) + 24) % 24, nearest = (h) => h + 24 * Math.round((val.hour - h) / 24);

// Everything that glides from one value to another.
const val = { hour: 6.5, cloud: 0.2, snow: 0.12, wind: 0.1, pan: 0, side: 0, rise: 0, climb: 0, mid: 0, s: 0, spin: 0, skin: 0 }, moves = {};
function move(k, to, secs = 1.1, ease = inOut) {
  if ((moves[k] ? moves[k].to : val[k]) !== to) moves[k] = { from: val[k], to, t: 0, secs: calm ? 0.01 : secs, ease };
}

const sound = new Sound(), keys = new Set(), knocked = new Set();
let scene = null, skier = null, lay = null, dpr = 1, clock = 0, last = 0, lost = false, lit = [0, 0, 0];
let view = 'home', tall = 0, ducked = false, film = false, frames = 0;
let live = { cloud: 0.25, snow: 0.15, wind: 0.12 }, mood = null, manual = null;
let storm = 0, hold = 0, quiet = 0, clearing = 0, spinBack = 0, topAir = 0, press = null;

// ---- what the signs and buttons can ask for ----
const app = {
  weather: weather(),
  watching(on) { film = on; },
  mood(m) { mood = m; move('skin', 0, 0.7); relight(); },
  setHour(h) {
    manual = h; if (mood) mood = { ...mood, hour: null };
    if (h === null) relight(1.5); else { delete moves.hour; val.hour = nearest(h); }
  },
  view(name) { view = name; aim(); },
  fitted(h) { tall = h; aim(); },

  go(id) {
    if (!PANELS[id]) return;
    if (ui.id) history.replaceState(history.state, '', '#' + id); else history.pushState({ p: 1 }, '', '#' + id);
    ui.open(id);
  },
  close() {
    if (history.state && history.state.p) history.back(); else { history.replaceState(null, '', location.pathname + location.search); leave(); }
  },
  home() { if (ui.id) app.close(); else if (manual !== null) app.setHour(null); else if (scene) { move('hour', val.hour + 24, 7); skier.drop(true); } },

  climb(stop) {
    mood = { hour: stop.hour, cloud: 0.12, snow: 0.05, wind: 0.15 }; relight(stop.s ? 3 : 1.6); move('s', stop.s, stop.s ? 3.2 : 1.4);
    if (!scene) ui.altitude(320 + 1578 * stop.s);
  },
  skiDown() { app.close(); if (scene) pause(1.5).then(() => skier.drop(true)); },

  lingo(id) {
    if (!scene) return; mood = null; val.skin = 0; delete moves.skin; quiet = clock + 5; relight();
    if (id === 'bluebird') { mood = { hour: 10.2, cloud: 0, snow: 0, wind: 0 }; relight(); }
    if (id === 'japow') mood = { hour: null, cloud: 0.8, snow: 1, wind: 0.3 };
    if (id === 'skin') move('skin', 1, 4, (t) => t);
    if (id === 'yard') { skier.yardSale(lay.H - (lay.wide ? 60 : tall + 40) + val.pan); sound.thump(1); }
    if (id === 'face') { if (!calm) ui.splat(); sound.thump(1); }
    if (id === 'first') { clearing = clock + 0.6; pause(0.5).then(() => skier.drop(true)); }
  },

  /** Ski a name into the snow. With `gift` it is the one that came with the link. */
  async carve(raw, gift) {
    if (!scene) return;
    const name = (raw || '').trim().slice(0, 14), text = clean(name) || '♥', full = text.length <= 10 && !text.includes('♥') ? text + '♥' : text;
    seen(); clearing = clock + 0.55; quiet = clock + 40; hold = clock + 60; if (!calm) await pause(0.35);
    const room = ui.snowRoom(), r = runs(full, room), done = () => { quiet = clock + 14; hold = clock + 20; if (gift) ui.name.placeholder = 'Your turn. Type a name'; else ui.ready(clean(name) ? name : '♥'); };
    if (calm) { scene.snow.clear(); for (const s of r.strokes) for (let i = 1; i < s.length; i++) scene.snow.cut(...s[i - 1], ...s[i], r.half); done(); } else skier.carve(r.strokes, r.half, [lay.W * 0.62, Math.min(lay.H - 60, room.y + room.h + 4)], done);
  },

  /** Returns 'copied', nothing if the phone's own share sheet took over, or the link itself if neither worked. */
  async share(name) {
    const url = new URL('../', import.meta.url); if (name) url.searchParams.set('to', name);
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      try { await navigator.share({ title: 'Love of Powder', text: name && name !== '♥' ? `${name}, your name is in the snow.` : 'Fresh snow, a real volcano and room to ski.', url: url.href }); return null; } catch (e) { if (e.name === 'AbortError') return null; }
    }
    try { await navigator.clipboard.writeText(url.href); return 'copied'; } catch { /* try the old way */ }
    const t = document.createElement('textarea'); t.value = url.href; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch { /* give them the link instead */ } t.remove(); return ok ? 'copied' : url.href;
  },

  sound: () => sound.toggle(),
  puff(x, y, w) { if (!scene) return; scene.puff(x, y + val.pan, 30, { w, h: 8, vy: -40, spread: 60, size: 4, g: 260 }); sound.thump(0.4); },
};
const ui = new UI(root, app, calm);

function relight(secs = 1.8) { move('hour', nearest(mood && mood.hour != null ? mood.hour : manual !== null ? manual : now()), secs); }
function seen() { ui.hint.classList.add('gone'); }
function leave() { ui.shut(); film = false; app.mood(null); app.view('home'); }

/** Point the camera for the current view and move the letters out of the way of a tall panel. */
function aim() {
  if (!lay) return;
  const open = view !== 'home', climb = view === 'climb', { wide, H, ridge, box } = lay;
  if (!open) ducked = false; else if (wide && H - 20 - tall < box.y + box.h + 14) ducked = true;
  move('pan', climb ? ridge - H - 60 : open ? lay.pan : 0); move('side', open && wide ? 236 : 0); move('climb', climb ? 1 : 0, 1.6);
  move('rise', climb || ducked || (open && !wide) ? 0 : 1); move('mid', wide ? H * 0.52 : (62 + H - tall) / 2, 0.8);
}

// How far up the line, then: compass bearing, distance, camera height, height looked at, how closely it follows the climber.
const SHOTS = [[0, 294, 9800, 700, 1150, 0], [0.4, 304, 7600, 1000, 1250, 0.6], [0.63, 284, 5600, 1600, 1450, 0.85], [0.79, 300, 4400, 2250, 1650, 0.9], [1, 262, 3600, 3300, 1700, 0]];
function camera() {
  const c = lay.cam, home = { ...c, lookE: 0, lookN: 0, bearing: c.bearing + val.spin, sx: c.sx - val.side, sy: c.sy - Math.max(0, val.pan) };
  if (!val.climb) return home;
  let i = 1; while (i < SHOTS.length - 1 && SHOTS[i][0] < val.s) i++;
  const a = SHOTS[i - 1], b = SHOTS[i], t = inOut(clamp((val.s - a[0]) / (b[0] - a[0]))), [, bearing, dist, eye, look, follow] = a.map((v, j) => v + (b[j] - v) * t), at = scene.climber(val.s);
  const shot = { bearing: bearing + val.spin, dist, eye, look, lookE: at[0] * follow, lookN: at[1] * follow, f: c.f, sx: lay.wide ? (lay.W - 474) / 2 : lay.W / 2, sy: val.mid };
  return Object.fromEntries(Object.keys(shot).map((k) => [k, home[k] + (shot[k] - home[k]) * val.climb]));
}

// ---- every frame ----
let pace = 16, tuneAt = 3, before = null;
function frame(t) {
  requestAnimationFrame(frame);
  const ms = t - last, dt = clamp(ms / 1000, 0.001, 0.05); last = t; clock += dt; frames++; if (lost) return;
  for (const k of Object.keys(moves)) { const m = moves[k]; m.t += dt / m.secs; if (m.t >= 1) { val[k] = m.to; delete moves[k]; } else val[k] = m.from + (m.to - m.from) * m.ease(m.t); }

  const away = manual !== null || (mood && mood.hour != null); if (!moves.hour && !away) val.hour = nearest(now());
  const want = clock < storm ? { cloud: 0.85, snow: 1, wind: 0.35 } : { ...live, ...mood }, k = 1 - Math.exp(-dt * 2);
  for (const q of ['cloud', 'snow', 'wind']) val[q] += (want[q] - val[q]) * k;
  if (val.spin && !press && !moves.spin && clock > spinBack) { if (val.spin % 360) move('spin', 360 * Math.round(val.spin / 360), 1.8); else val.spin = 0; }

  const at = midnight + val.hour * HOUR, sun = sunAt(at), home = view !== 'climb';
  const env = { sun, moon: moonPhase(at), cloud: val.cloud, snow: val.snow, wind: val.wind, rise: val.rise, pal: palette(sun.alt, wrap(val.hour) < 11.6, val.cloud), play: home && !calm && !press && !keys.size && clock > quiet };
  if (keys.size && home) steer();
  if (clock < clearing) scene.snow.settle(0.8, scene.snow.h); else if (clock > hold) scene.snow.settle(Math.exp(-0.87 / (60 - 40 * val.snow)), Math.ceil(scene.snow.h * dt / 0.87));

  skier.step(dt, env); topAir = Math.max(topAir, skier.air); if (!skier.air) { if (topAir > 16) sound.thump(clamp(topAir / 90, 0.25, 0.9)); topAir = 0; }
  sound.update(clock, val.wind, val.snow, skier.speed, skier.lean);
  if (film && frames % 3) return;   // leave the phone's effort for the video

  scene.pan = val.pan; scene.trailTo = Math.max(val.skin, val.climb ? val.s : 0); scene.camera(camera());
  scene.step(film ? dt * 3 : dt, env); scene.draw(env); skier.draw(dpr, env.pal, scene.night);
  ui.clock(val.hour, away, sun.alt < -1); climber();
  const l = mix(env.pal.sL, [1, 1, 1], 0.3); if (l.some((v, i) => Math.abs(v - lit[i]) > 0.012)) { lit = l; root.style.setProperty('--lit', css(l)); root.style.setProperty('--shade', css(env.pal.sS)); }
  tune(ms);
}

/** The flag that shows how far up the climb has got. */
function climber() {
  const on = val.climb > 0.5; if (ui.flag.hidden === on) ui.flag.hidden = !on; if (!on) return;
  const p = scene.climber(val.s), [x, y] = scene.project(...p); ui.flag.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; ui.flag.classList.toggle('top', val.s === 1);
  if (ui.altitude) ui.altitude(p[2] + (1898 - scene.climber(1)[2]) * smooth(0.9, 1, val.s));
}

/** If the phone struggles, draw fewer pixels. If that does not help, put them back. */
function tune(ms) {
  if (ms > 0 && ms < 200) pace += (ms - pace) * 0.04; if (!tuneAt || clock < tuneAt || film) return;
  if (before && pace > before.pace * 0.93) { dpr = before.dpr; tuneAt = 0; } else if (pace > 24 && dpr > 1) { before = { pace, dpr }; dpr = Math.max(1, dpr * 0.78); tuneAt = clock + 2; } else { before = null; tuneAt = clock + 2; return; }
  scene.sharpness(dpr);
}

// ---- touch, mouse and keys on the mountain ----
const spot = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
const metres = (px) => Math.round(px * 0.5);
function letterAt(x, y) {
  if (val.rise < 0.95) return -1; const { words, box } = lay, u = box.w / words.w;
  return words.letters.findIndex((l) => x > box.x + (l.x - 4) * u && x < box.x + (l.x + l.w + 4) * u && y > box.y + (l.y - 14) * u && y < box.y + (l.y + 104) * u);
}
function under(x, y) {
  const wy = y + val.pan; if (view === 'climb') return 'sky';
  if (skier.near(x, wy)) return 'skier'; if (wy < scene.ridge(x) + 2 && letterAt(x, y) >= 0) return 'letter'; if (scene.treeAt(x, wy)) return 'tree'; return wy > scene.ridge(x) ? 'snow' : 'sky';
}
function knock(i) {
  if (i < 0 || scene.lettersSnow[i] < 0.2) return;
  const { words, box } = lay, u = box.w / words.w, l = words.letters[i]; scene.lettersSnow[i] = 0; knocked.add(i); sound.thump(0.35);
  scene.puff(box.x + (l.x + l.w / 2) * u, box.y + (l.y + 8) * u + val.pan, 34, { w: l.w * u, h: 16 * u, vy: 0, spread: 46, size: 5 * Math.min(1.4, u + 0.4), g: 260, life: 1 });
  if (knocked.size === words.letters.length) { knocked.clear(); storm = clock + 11; ui.pop(lay.W / 2, lay.ridge - 30, 'Powder day!'); }
}
function shake(t) {
  if (!t) return; t.shake = 1; if (t.snow > 0.3) scene.puff(t.x, t.y - t.h * 0.55, 10 + t.h * 0.3, { w: t.w * 0.6, h: t.h * 0.6, vy: 14, spread: 30, size: 2 + t.h * 0.025, g: 170, life: 1 }); t.snow = 0; sound.thump(0.3);
}
const above = (text) => ui.pop(skier.x, skier.y - val.pan - 84, text);
const lead = (x, y) => skier.chase(clamp(x, 4, lay.W - 4), clamp(y + val.pan, scene.ridge(clamp(x, 0, lay.W)) + 10, lay.H + val.pan - 6));
function finish(dist) { skier.coast(); quiet = clock + 1; if (dist > 90) above(`${metres(dist)} m of fresh tracks`); }

canvas.addEventListener('pointerdown', (e) => {
  if (!scene || press) return; const [x, y] = spot(e); hurry(); canvas.setPointerCapture(e.pointerId); if (ui.typing) ui.name.blur();
  press = { id: e.pointerId, x, y, x0: x, y0: y, dist: 0, spin: val.spin, on: under(x, y), moved: false }; if (press.on === 'letter') knock(letterAt(x, y));
});
canvas.addEventListener('pointermove', (e) => {
  if (!scene) return; const [x, y] = spot(e);
  if (!press) { if (e.pointerType === 'mouse') canvas.style.cursor = { sky: 'ew-resize', snow: 'grab' }[under(x, y)] || 'pointer'; return; }
  if (e.pointerId !== press.id) return; const p = press; if (!p.moved && Math.hypot(x - p.x0, y - p.y0) < 7) return;
  p.moved = true; p.dist += Math.hypot(x - p.x, y - p.y); p.x = x; p.y = y;
  if (p.on === 'letter') knock(letterAt(x, y)); else if (p.on === 'sky') { delete moves.spin; val.spin = p.spin + (x - p.x0) * 0.25; spinBack = clock + 1.2; } else { lead(x, y); seen(); }
});
function release(e) {
  if (!press || e.pointerId !== press.id) return; const p = press, { x, y } = p; press = null;
  if (p.moved) { if (p.on === 'sky') spinBack = clock + 1.2; else if (p.on !== 'letter') finish(p.dist); return; }
  if (e.type === 'pointercancel') return;
  if (view === 'panel' && !lay.wide) app.close();
  else if (p.on === 'skier') { if (skier.trick()) above(skier.jump.flip ? 'Backflip' : '360'); }
  else if (p.on === 'tree') shake(scene.treeAt(x, y + val.pan));
  else if (p.on === 'snow') { skier.coast([x, y + val.pan]); quiet = clock + 1; } else if (p.on === 'sky' && view !== 'climb') summit(x, y);
}
canvas.addEventListener('pointerup', release); canvas.addEventListener('pointercancel', release);

/** Tap the mountain to be told which one it is. */
function summit(x, y) { const [sx, sy] = scene.project(0, 0, 1880); if (y > sy - 20 && Math.abs(x - sx) < (y - sy) * 1.7 + 34) ui.pop(sx, sy - 44, 'Mt. Yotei, 1,898 m'); }

const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
let keyed = 0;
function steer() {
  let dx = 0, dy = 0; for (const k of keys) { dx += ARROWS[k][0]; dy += ARROWS[k][1]; }
  const hidden = skier.x < 0 || skier.y > lay.H + val.pan - 8, x = hidden ? lay.W / 2 : skier.x, y = hidden ? lay.ridge + 40 : skier.y - val.pan; keyed += Math.hypot(dx, dy) * 5; lead(x + dx * 27, y + dy * 24); seen();
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && ui.id) { app.close(); return; }
  if (!scene || e.target !== canvas || e.metaKey || e.ctrlKey || e.altKey) return;
  if (ARROWS[e.key]) { keys.add(e.key); e.preventDefault(); } else if (e.key === ' ') { e.preventDefault(); if (skier.trick()) above(skier.jump.flip ? 'Backflip' : '360'); }
});
document.addEventListener('keyup', (e) => { if (keys.delete(e.key) && !keys.size) { finish(keyed); keyed = 0; } });
canvas.addEventListener('blur', () => { if (keys.size) { keys.clear(); finish(0); } });

// ---- the page around it ----
window.addEventListener('popstate', () => { const id = location.hash.slice(1); if (PANELS[id]) { if (ui.id !== id) ui.open(id); } else if (ui.id) leave(); });
document.addEventListener('visibilitychange', () => { if (sound.on) sound.ctx[document.hidden ? 'suspend' : 'resume'](); });

function size() {
  const W = document.documentElement.clientWidth, H = window.innerHeight;
  if (lay && ((ui.typing && W === lay.W) || (W === lay.W && H === lay.H))) return;   // a phone keyboard opening is not a new screen size
  root.style.height = `${H}px`; lay = layout(W, H); ui.resize(lay);
  if (scene) { scene.resize(W, H, dpr, lay); if (skier.mode !== 'rest') skier.wait(0.6); skier.x = -99; }
  for (const k of ['pan', 'side', 'rise', 'mid']) delete moves[k]; aim(); for (const k of ['pan', 'side', 'mid']) if (moves[k]) { val[k] = moves[k].to; delete moves[k]; }
}
let later = 0; window.addEventListener('resize', () => { clearTimeout(later); later = setTimeout(size, 120); });
if (window.visualViewport) for (const ev of ['resize', 'scroll']) visualViewport.addEventListener(ev, () => { if (ui.typing) ui.lift(Math.max(0, lay.H - visualViewport.height - visualViewport.offsetTop)); });

// ---- opening ----
let opening = false;
/** Touching anything during the opening gets on with it. */
function hurry() { if (!opening) return; opening = false; for (const m of Object.values(moves)) m.secs = Math.min(m.secs, 0.6); }

async function open() {
  const gift = new URLSearchParams(location.search).get('to') || root.dataset.for || '', id = location.hash.slice(1);
  root.classList.add('ready');
  if (calm) { val.hour = nearest(now()); val.rise = 1; splash.remove(); if (gift && !PANELS[id]) app.carve(gift, true); } else {
    const mark = splash.querySelector('svg'), r = mark.getBoundingClientRect(), u = r.width / 512, grow = (lay.ridge - lay.summit) / 223 / u, h = now();
    mark.style.transformOrigin = `${201 * u}px ${62 * u}px`;   // the logo's peak lands on the real one
    mark.animate([{ transform: 'none' }, { transform: `translate(${lay.cam.sx - r.left - 201 * u}px,${lay.summit - r.top - 62 * u}px) scale(${grow * 1.45},${grow})` }], { duration: 950, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'forwards' });
    splash.animate([{ opacity: 1 }, { opacity: 1, offset: 0.42 }, { opacity: 0 }], { duration: 1200, fill: 'forwards' }).onfinish = () => splash.remove(); splash.style.pointerEvents = 'none';
    opening = true; quiet = clock + 5; move('hour', h < 7.2 ? h + 24 : h, 4.4); pause(0.55).then(() => move('rise', 1, 1.5, easeOut)); pause(0.8).then(() => skier.drop(true));
    if (gift && !PANELS[id]) pause(4.4).then(() => { if (!ui.id && !ui.typing) app.carve(gift, true); });
  }
  if (PANELS[id]) pause(calm ? 0 : 1.6).then(() => ui.open(id));
  pause(9).then(() => { opening = false; });
}

/** No WebGL, or the mountain would not load: a picture, and everything else still works. */
function still() {
  scene = null; root.classList.add('still', 'ready'); splash.remove(); const tick = () => ui.clock(now(), false, false); tick(); setInterval(tick, 5000);
  const id = location.hash.slice(1); if (PANELS[id]) ui.open(id);
}

async function start() {
  size(); app.weather.then((w) => { if (w) { live = w.now; ui.weather(w.now); } });
  root.style.setProperty('--day', `linear-gradient(90deg,${Array.from({ length: 25 }, (_, h) => css(palette(sunAt(midnight + h * HOUR).alt, h < 11.6).M)).join(',')})`);
  try {
    const s = new Scene(canvas), fonts = document.fonts ? Promise.all([document.fonts.load('20px Summit'), document.fonts.load('500 16px Zen'), document.fonts.load('900 16px Zen')]).catch(() => {}) : null;
    await Promise.all([s.load(), fonts]); dpr = Math.min(window.devicePixelRatio || 1, 2); s.resize(lay.W, lay.H, dpr, lay); scene = s; skier = new Skier($('skier'), scene); ui.resize(lay); aim(); delete moves.rise; val.rise = 0; val.mid = lay.H / 2;
  } catch (e) { console.warn(e); still(); return; }
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; });
  canvas.addEventListener('webglcontextrestored', async () => { const s = new Scene(canvas); await s.load(); s.resize(lay.W, lay.H, dpr, lay); scene = skier.scene = s; lost = false; });
  if (!calm) await pause(Math.max(0, 1.7 - performance.now() / 1000));
  last = performance.now(); requestAnimationFrame(frame); open();
}
start();
