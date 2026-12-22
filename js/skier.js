// The skier: how they move, the tracks they leave and how they are drawn.
import { clamp, mix } from './light.js';

const TAU = Math.PI * 2, BOX = [168, 222], FEET = [84, 158];
const INK = '#080c18', JACKET = '#66763f', JACKET_LIT = '#8b9c58', PACK = '#e3372c', PACK_LIT = '#ff7a62', PANTS = '#161b28', PANTS_LIT = '#343d52', SKI = '#ff6b35', GOGGLE = '#ff62ab', SKIN = '#eebb97';
const turn = (a, b) => ((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI;

export class Skier {
  constructor(canvas, scene) {
    this.el = canvas; this.c = canvas.getContext('2d'); this.scene = scene;
    Object.assign(this, { x: -99, y: -99, heading: Math.PI / 2, lean: 0, air: 0, vz: 0, flip: 0, spin: 0, size: 1, speed: 0, mode: 'rest', rest: 0, plan: null, last: null, tuck: 0, fall: 0, runsDone: 0 });
  }

  depth(y) { const { ridge, H } = this.scene.lay; return clamp((y - ridge) / (H - ridge)); }
  /** Track width at this height on the page: thin up by the trees, wide close to us, like the tracks in the logo. */
  girth(y) { return (0.5 + 0.7 * this.depth(y)) * (this.scene.lay.wide ? 1.2 : 1); }

  // ---- what the skier is doing ----
  drop(first) {
    const { W, H, wide } = this.scene.lay, s = this.scene, side = Math.random() < 0.5 ? -1 : 1;
    let c;
    if (first) c = [[0.79, 0], [0.6, 0.13], [0.27, 0.3], [0.3, 0.46], [0.6, 0.62], [0.66, 0.78], [0.5, 1.12]].map(([u, v]) => [0.5 + (u - 0.5) * (wide ? 0.8 : 1), v]);
    else {
      const mid = 0.3 + Math.random() * 0.4, n = 4 + Math.floor(Math.random() * 2), a = (wide ? 0.11 : 0.2) * (0.7 + Math.random() * 0.6); c = [[mid - side * a * 0.6, 0]];
      for (let i = 1; i <= n; i++) c.push([clamp(mid + side * (i % 2 ? a : -a) * (0.75 + 0.35 * i / n), 0.06, 0.94), 1.12 * Math.pow(i / n, 1.12)]);
    }
    const p = c.map(([u, v]) => { const r = s.ridge(u * W); return [u * W, r + v * (H - r)]; });
    this.follow([spline(p)], { twin: true, pace: wide ? 250 : 175, done: () => this.wait(1.6 + Math.random() * 1.6) });
    this.x = p[0][0]; this.y = p[0][1]; this.plan.hop = null; this.runsDone++;
  }

  wait(t) { this.mode = 'rest'; this.rest = t; this.plan = null; this.last = null; }

  /** Ski a list of lines, hopping between them. */
  follow(lines, o) {
    this.mode = 'plan'; this.last = null;
    this.plan = { ...o, i: 0, d: 0, lines: lines.map((p) => { const at = [0]; for (let i = 1; i < p.length; i++) at.push(at[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return { p, at, len: at[at.length - 1] }; }) };
    this.leap(lines[0][0]);
  }

  leap([x, y], big) {
    const d = Math.hypot(x - this.x, y - this.y), hidden = this.x < 0 || this.y > this.scene.H;
    if (hidden) { this.x = x; this.y = y - 90; }
    this.plan.hop = { x0: this.x, y0: this.y, x1: x, y1: y, t: 0, T: hidden ? 0.4 : clamp(d / 620, 0.13, 0.62), h: clamp(d * 0.24, 9, 84), flip: big || d > 130 };
    this.last = null;
  }

  /** Ski a name, then jump clear of it at `out` and carry on down. */
  carve(strokes, half, out, done) {
    const len = strokes.reduce((n, p) => n + p.reduce((m, q, i) => m + (i ? Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), 0), 0);
    this.follow(strokes, { half, pace: clamp(len / 5.2, 210, 640), done: () => { this.coast(out); done && done(); }, name: true });
  }

  /** Follow a finger. */
  chase(x, y) {
    if (this.mode !== 'chase') { this.mode = 'chase'; this.plan = { hop: null }; this.leap([x, y]); }
    this.goal = [x, y];
  }

  /** Carry on down the hill from wherever we are. */
  coast(from) {
    const { W, H } = this.scene.lay, x = clamp(from ? from[0] : this.x, 0, W), y = from ? from[1] : this.y, s = x > W / 2 ? -1 : 1, dy = H + 60 - y, a = Math.min(W * 0.13, 90);
    this.follow([spline([[x, y], [x + s * a * 0.8, y + dy * 0.3], [x - s * a * 0.3, y + dy * 0.65], [x + s * a * 0.4, H + 60]])], { twin: true, pace: 235, done: () => this.wait(2.2) });
    if (from) Object.assign(this.plan.hop, { T: 0.8, h: 74, flip: true }); else this.plan.hop = null;
  }

  trick() { if (this.air > 0 || this.fall) return false; this.vz = 330; this.air = 0.1; this.jump = { flip: Math.random() < 0.65 ? -TAU : 0, spin: 0, T: 0.94, t: 0 }; if (!this.jump.flip) this.jump.spin = TAU; this.last = null; return true; }

  /** Everything the skier owns goes everywhere. */
  yardSale(low, done) {
    const { W, ridge } = this.scene.lay; if (this.x < 40 || this.x > W - 40 || this.y > low || this.y < ridge + 20) { this.x = W * 0.42; this.y = ridge + (low - ridge) * 0.7; }
    this.fall = 3.4; this.fallDone = done; this.mode = 'fall'; this.last = null; this.air = 0; this.flip = 0; this.spin = 0;
    this.scatter = Array.from({ length: 7 }, (_, i) => { const a = i / 7 * TAU + Math.random() * 0.6; return [Math.cos(a) * (1.1 + Math.random() * 1.1), Math.sin(a) * (0.7 + Math.random() * 0.8), 1.7 + Math.random() * 1.6, (Math.random() - 0.5) * 9]; });
    this.scene.puff(this.x, this.y - 8, 90, { spread: 150, vy: -90, size: 7, life: 1.1 });
  }

  step(dt, env) {
    const s = this.scene, x0 = this.x, y0 = this.y, p = this.plan;
    let cutting = false;
    if (this.fall > 0) { this.fall -= dt; if (this.fall <= 0) { this.fall = 0; this.scatter = null; const d = this.fallDone; this.coast(); d && d(); } }
    else if (this.mode === 'rest') { this.rest -= dt; if (this.rest <= 0 && env.play) this.drop(); }
    else if (p && p.hop) {
      const h = p.hop; h.t = Math.min(1, h.t + dt / h.T); const e = h.t;
      this.x = h.x0 + (h.x1 - h.x0) * e; this.y = h.y0 + (h.y1 - h.y0) * e; this.air = Math.sin(Math.PI * e) * h.h; this.flip = h.flip ? -TAU * (e * e * (3 - 2 * e)) : 0;
      if (e >= 1) { p.hop = null; this.air = 0; this.flip = 0; this.last = null; s.puff(this.x, this.y, h.h > 30 ? 26 : 8, { vy: -46, spread: 60, size: 3.6 * this.girth(this.y) + 1 }); }
    } else if (this.mode === 'plan') {
      const l = p.lines[p.i], v = p.name ? p.pace : p.pace * (0.5 + 0.9 * this.depth(this.y)); p.d += v * dt; cutting = true;
      const q = along(l, Math.min(p.d, l.len)); this.x = q[0]; this.y = q[1];
      if (p.d >= l.len) { this.mark(p); p.i++; p.d = 0; this.last = null; cutting = false; if (p.i >= p.lines.length) { this.plan = null; this.mode = 'rest'; this.rest = 1; p.done && p.done(); } else this.leap(p.lines[p.i].p[0]); }
    } else if (this.mode === 'chase') {
      const k = 1 - Math.exp(-dt * 13); this.x += (this.goal[0] - this.x) * k; this.y += (this.goal[1] - this.y) * k; cutting = true;
    }
    if (this.jump) {   // a trick on the way down
      const j = this.jump; j.t += dt; this.vz -= 700 * dt; this.air = Math.max(0, this.air + this.vz * dt); const e = clamp(j.t / j.T), k = e * e * (3 - 2 * e); this.flip = j.flip * k; this.spin = j.spin * k;
      if (this.air <= 0) { this.jump = null; this.flip = 0; this.spin = 0; this.vz = 0; this.last = null; s.puff(this.x, this.y, 30, { spread: 90, vy: -60, size: 5 }); }
    }

    const dx = this.x - x0, dy = this.y - y0, move = Math.hypot(dx, dy); this.speed = move / Math.max(dt, 0.001);
    if (move > 0.35 && this.speed < 3000) {
      const want = Math.atan2(dy, dx), d = turn(this.heading, want), k = 1 - Math.exp(-dt * (p && p.name ? 26 : 15));
      this.heading += d * k; this.lean += (clamp(d * 1.9, -0.75, 0.75) - this.lean) * (1 - Math.exp(-dt * 10));
    } else this.lean *= Math.exp(-dt * 5);
    this.tuck += ((this.air > 4 ? 0.9 : clamp(Math.abs(this.lean) * 0.9 + 0.2)) - this.tuck) * (1 - Math.exp(-dt * 9));
    if (cutting && this.air <= 0 && !this.fall) this.mark(p, dt); else if (this.air > 0) this.last = null;
    const { wide } = s.lay, big = (0.46 + 0.62 * this.depth(this.y)) * (wide ? 1.25 : 1), want = p && p.name ? Math.min(big, 0.62) : big; this.size += (want - this.size) * Math.min(1, dt * 6);
  }

  mark(p, dt = 0.016) {
    const s = this.scene, g = this.girth(this.y), nx = -Math.sin(this.heading), ny = Math.cos(this.heading), power = clamp(this.speed / 240);
    const now = p && p.half ? [[this.x, this.y]] : [[this.x + nx * 4.5 * g, this.y + ny * 4.5 * g], [this.x - nx * 4.5 * g, this.y - ny * 4.5 * g]];
    if (this.last) now.forEach((q, i) => { const o = this.last[i]; if (o && Math.hypot(q[0] - o[0], q[1] - o[1]) > 0.3) s.snow.cut(o[0], o[1], q[0], q[1], p && p.half ? p.half : 2.6 * g, 1); });
    this.last = now;
    const n = (p && p.half ? 95 : 40 + 330 * Math.abs(this.lean)) * power * dt, c = Math.floor(n + Math.random());
    if (c) { const o = -Math.sign(this.lean || 1); s.puff(this.x + nx * 6 * g * o, this.y + ny * 6 * g * o, c, { vx: nx * o * 95 * power * g + Math.cos(this.heading) * 50, vy: ny * o * 60 * power - 44 * g, spread: 42, size: 3.4 * g + 0.6, life: 0.62 }); }
  }

  near(x, y) { const h = 48 * this.size + 12; return this.x > 0 && Math.abs(x - this.x) < 30 && y < this.y + 18 && y > this.y - this.air - h; }

  // ---- drawing ----
  draw(dpr, pal, night) {
    const { el, c } = this, [w, h] = BOX;
    if (el.width !== Math.round(w * dpr)) { el.width = Math.round(w * dpr); el.height = Math.round(h * dpr); }
    const off = this.x < -40 || this.y > this.scene.H + 50 || (this.mode === 'rest' && !this.air && this.y > this.scene.H - 4);
    el.style.visibility = off ? 'hidden' : 'visible'; if (off) return;
    el.style.transform = `translate3d(${(this.x - FEET[0]).toFixed(2)}px,${(this.y - FEET[1] - this.scene.pan).toFixed(2)}px,0)`;
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h); c.translate(FEET[0], FEET[1]);
    const S = 25 * this.size, up = this.air;
    const yaw = Math.atan2(Math.sin(this.heading) / 0.55, Math.cos(this.heading)) + this.spin, cy = Math.cos(yaw), sy = Math.sin(yaw), lying = this.fall ? Math.min(1, (3.4 - this.fall) * 4, this.fall * 2.5) : 0;
    const roll = this.lean + lying * 1.35, cl = Math.cos(roll), sl = Math.sin(roll), cf = Math.cos(this.flip), sf = Math.sin(this.flip);
    const put = ([x, y, z], t) => {
      [x, z] = [x * cl + z * sl, z * cl - x * sl];
      if (this.flip) { const q = z - 0.85; [y, z] = [y * cf - q * sf, 0.85 + q * cf + y * sf]; }
      let gx = -x * sy + y * cy, gy = x * cy + y * sy;
      if (t) { gx += t[0]; gy += t[1]; z = Math.max(0.05, z + t[2]); }
      return [gx * S, gy * S * 0.55 - z * S * 0.88 - up, gy * 0.84 + z * 0.5];
    };
    // shadow
    c.fillStyle = `rgb(${mix(pal.sD, pal.sS, 0.3).map((v) => Math.round(v * 255)).join(' ')} / ${clamp(0.5 - up * 0.004)})`; c.beginPath(); c.ellipse(0, 1, S * 0.62 * (1 + up * 0.006), S * 0.26, 0, 0, TAU); c.fill();
    if (night > 0.05 && !this.fall) {   // headlamp
      const z = 0.5 + this.size * 0.5; c.save(); c.translate(Math.cos(this.heading) * 38 * z, Math.sin(this.heading) * 26 * z); c.scale(z, 0.62 * z); const g = c.createRadialGradient(0, 0, 2, 0, 0, 42); g.addColorStop(0, `rgb(255 243 205 / ${0.75 * night})`); g.addColorStop(0.5, `rgb(255 241 200 / ${0.3 * night})`); g.addColorStop(1, 'rgb(255 240 190 / 0)');
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, 42, 0, TAU); c.fill(); c.restore();
    }
    const k = this.tuck, hip = 0.86 - 0.2 * k, ch = 1.34 - 0.27 * k, f = 0.1 + 0.12 * k, parts = [];
    const loose = (i) => { if (!lying || !this.scatter) return null; const t = 3.4 - this.fall, v = this.scatter[i], e = Math.min(1, t * 1.6) * Math.min(1, this.fall * 2.2); return [v[0] * e * 1.25, v[1] * e * 1.2, Math.max(0, v[2] * t * 1.7 - 4.2 * t * t) * (this.fall > 0.5 ? 1 : 0)]; };
    const add = (a, b, r, col, lit, g) => { const t = g === undefined ? null : loose(g), p = put(a, t), q = put(b, t); parts.push([p, q, r * S * 2, col, lit, (p[2] + q[2]) / 2]); };
    for (const s of [-1, 1]) {
      const g = s < 0 ? 0 : 1; add([s * 0.15, -0.72, 0.03], [s * 0.15, 0.86, 0.03], 0.058, SKI, null, g); add([s * 0.15, 0.86, 0.03], [s * 0.15, 1.1, 0.17], 0.052, SKI, null, g);
      add([s * 0.14, 0, 0.13], [s * 0.14, 0.05, 0.26], 0.105, PANTS); add([s * 0.14, 0.03, 0.26], [s * 0.17, 0.13 + 0.16 * k, 0.5 - 0.06 * k], 0.11, PANTS, PANTS_LIT); add([s * 0.17, 0.13 + 0.16 * k, 0.5 - 0.06 * k], [s * 0.1, -0.08 - 0.12 * k, hip], 0.13, PANTS, PANTS_LIT);
      const hand = [s * (0.5 + 0.12 * k), 0.38 + 0.1 * k, 0.94 - 0.16 * k + (up > 4 ? 0.3 : 0)];
      add([s * 0.21, f, ch - 0.02], [s * 0.4, f + 0.08, ch - 0.24], 0.085, JACKET, JACKET_LIT); add([s * 0.4, f + 0.08, ch - 0.24], hand, 0.08, JACKET, JACKET_LIT); add(hand, [hand[0], hand[1] + 0.03, hand[2]], 0.095, PANTS);
      add([hand[0], hand[1], hand[2] + 0.1], [s * 0.66, -0.32, 0.16 + (up > 4 ? 0.5 : 0)], 0.022, INK, null, s < 0 ? 2 : 3);
    }
    add([0, -0.08 - 0.1 * k, hip + 0.02], [0, f, ch - 0.05], 0.2, JACKET, JACKET_LIT); add([0, -0.27 - 0.1 * k, hip + 0.16], [0, f - 0.22, ch - 0.02], 0.155, PACK, PACK_LIT, 4);
    add([0, f + 0.05, ch + 0.2], [0, f + 0.1, ch + 0.21], 0.135, SKIN); add([0, f + 0.01, ch + 0.3], [0, f + 0.02, ch + 0.3], 0.19, PANTS, PANTS_LIT); add([-0.09, f + 0.19, ch + 0.26], [0.09, f + 0.19, ch + 0.26], 0.078, GOGGLE, '#ffc4e0');
    parts.sort((a, b) => a[5] - b[5]); c.lineCap = 'round'; c.lineJoin = 'round';
    const line = ([p, q], width, col, ox = 0) => { c.strokeStyle = col; c.lineWidth = width; c.beginPath(); c.moveTo(p[0] + ox, p[1] + ox); c.lineTo(q[0] + ox + 0.01, q[1] + ox); c.stroke(); };
    for (const q of parts) line(q, q[2] + (q[2] > 2 ? 2.4 : 0.8), INK);
    for (const q of parts) { line(q, q[2] + 0.6, INK); line(q, q[2], q[3]); if (q[4]) line(q, q[2] * 0.42, q[4], -q[2] * 0.16); }
  }
}

function spline(p) {
  const out = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
    for (let k = 0; k < 22; k++) { const t = k / 22, t2 = t * t, t3 = t2 * t; out.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3))); }
  }
  out.push(p[p.length - 1]); return out;
}
function along(l, d) {
  let i = 1; while (i < l.at.length - 1 && l.at[i] < d) i++;
  const t = (d - l.at[i - 1]) / Math.max(1e-6, l.at[i] - l.at[i - 1]), a = l.p[i - 1], b = l.p[i]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}
