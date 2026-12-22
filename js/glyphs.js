// A one-line alphabet a skier can follow. Each letter sits on a grid 6 high; "|" means lift off and hop.
const A = {
  A: '0,6 2,0 4,6|0.7,4 3.3,4', B: '0,0 0,6|0,0 2.6,0 3.6,0.8 3.6,2.2 2.6,3 0,3|2.6,3 4,3.9 4,5.1 2.8,6 0,6', C: '4,1 3,0 1.2,0 0,1.4 0,4.6 1.2,6 3,6 4,5',
  D: '0,0 0,6 2.2,6 4,4.4 4,1.6 2.2,0 0,0', E: '4,0 0,0 0,6 4,6|0,3 3,3', F: '4,0 0,0 0,6|0,3 3,3', G: '4,1 3,0 1.2,0 0,1.4 0,4.6 1.2,6 2.8,6 4,4.8 4,3.2 2.4,3.2',
  H: '0,0 0,6|4,0 4,6|0,3 4,3', I: '0,0 0,6', J: '3,0 3,4.6 2,6 0.8,6 0,5', K: '0,0 0,6|3.8,0 0,3.4|1.2,2.5 4,6', L: '0,0 0,6 3.6,6', M: '0,6 0,0 2.5,3.6 5,0 5,6', N: '0,6 0,0 4,6 4,0',
  O: '2,0 0.6,0.6 0,2 0,4 0.6,5.4 2,6 3.4,5.4 4,4 4,2 3.4,0.6 2,0', P: '0,6 0,0 2.6,0 4,1 4,2.4 2.6,3.4 0,3.4', S: '3.8,1 2.8,0 1.2,0 0.1,1 0.3,2.2 2,3 3.7,3.8 3.9,5 2.8,6 1.1,6 0,5',
  T: '0,0 4,0|2,0 2,6', U: '0,0 0,4.4 1.2,6 2.8,6 4,4.4 4,0', V: '0,0 2,6 4,0', W: '0,0 1.4,6 3,1.6 4.6,6 6,0', X: '0,0 4,6|4,0 0,6', Y: '0,0 2,3 4,0|2,3 2,6', Z: '0,0 4,0 0,6 4,6',
  1: '0.4,1.2 1.8,0 1.8,6', 2: '0.1,1.4 1,0.1 3,0.1 3.9,1.4 3.4,2.9 0,6 4,6', 3: '0.2,0.6 1.4,0 3,0.2 3.6,1.4 2.8,2.7 1.5,2.9 2.9,3.1 4,4.4 3,5.8 1.2,6 0,5.2', 4: '3,6 3,0 0,4.2 4.2,4.2',
  5: '3.6,0 0.5,0 0.2,2.8 2,2.3 3.7,3.1 3.9,4.6 2.8,6 1,6 0,5.2', 6: '3.4,0.2 1.4,1 0.2,3 0.1,4.8 1.4,6 3,5.8 3.9,4.4 3,3 1.4,2.9 0.2,4', 7: '0,0 4,0 1.4,6',
  8: '2,2.8 0.5,1.9 0.6,0.5 2,0 3.4,0.5 3.5,1.9 2,2.8 0.2,4 0.4,5.5 2,6 3.6,5.5 3.8,4 2,2.8', 9: '3.9,2 3,3.1 1.2,3.1 0.1,1.8 1,0.2 2.8,0.1 3.9,1.4 3.7,4 2.4,6',
  '&': '4,6 0.9,1.8 1,0.5 2,0 2.9,0.6 2.7,1.9 0.4,3.4 0.1,5 1.4,6 2.8,5.4 4,3.4', '!': '0,0 0,4|0,5.7 0,6', '?': '0,1.3 1,0 2.6,0 3.6,1.2 3,2.6 1.8,3.3 1.8,4.2|1.8,5.7 1.8,6',
  "'": '0,0 0,1.4', '-': '0,3.2 2.4,3.2', '.': '0,5.7 0,6', '♥': '2.5,1.5 1.8,0.4 0.8,0.4 0,1.6 0.2,3 2.5,6 4.8,3 5,1.6 4.2,0.4 3.2,0.4 2.5,1.5',
};
A.Q = A.O + '|2.6,4.4 4.2,6.2'; A.R = A.P + '|1.8,3.4 4,6'; A[0] = A.O;
const pts = (s) => s.split('|').map((l) => l.split(' ').map((q) => q.split(',').map(Number)));
const widest = (ls) => Math.max(...ls.flat().map((p) => p[0]));

/** Tidy a typed name into something the skier can write. Returns '' if nothing is left. */
export function clean(text, max = 14) {
  return (text || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\u2018\u2019`]/g, "'").replace(/ß/g, 'ss').replace(/[øØ]/g, 'o').replace(/[æÆ]/g, 'ae').replace(/[❤♡💙💛💚🤍🖤💜🧡]\ufe0f?/gu, '♥')
    .toUpperCase().replace(/[^A-Z0-9&!?'\-.♥ ]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, max).trim();
}

/** Turn a name into runs through the snow, fitted into a box. */
export function runs(text, box) {
  const words = text.split(' '), tries = [[text]];
  for (let i = 1; i < words.length; i++) tries.push([words.slice(0, i).join(' '), words.slice(i).join(' ')]);
  let best = null;
  for (const lines of tries) {
    const set = lines.map((line) => {
      let x = 0; const out = [];
      for (const ch of line) { if (ch === ' ') { x += 1.7; continue; } const g = pts(A[ch] || A['♥']); out.push({ g, x }); x += widest(g) + 1.55; }
      return { out, w: x - 1.55 };
    });
    const w = Math.max(...set.map((l) => l.w), 1), h = lines.length * 6 + (lines.length - 1) * 2;
    const u = Math.min(box.w / w, box.h / h, box.max / 6);
    if (!best || u > best.u * 1.04) best = { u, set, w, h };
  }
  const { u, set, h } = best, half = Math.min(11, Math.max(3, u * 0.56)), all = [];
  set.forEach((l, i) => {
    const x0 = box.x + (box.w - l.w * u) / 2, y0 = box.y + (box.h - h * u) / 2 + i * 8 * u;
    for (const { g, x } of l.out) for (const s of g) all.push(curve(s).map(([a, b]) => [x0 + (x + a) * u + (b - 3) * u * -0.02, y0 + b * u]));
  });
  return { strokes: all, half, size: u * 6 };
}

/** Round the corners by the same small radius everywhere, the way a ski would. */
function curve(p) {
  const out = [], n = p.length, loop = n > 3 && p[0][0] === p[n - 1][0] && p[0][1] === p[n - 1][1];
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  for (let i = 0; i < n; i++) {
    if (!loop && (i === 0 || i === n - 1)) { out.push(p[i]); continue; }
    if (loop && i === n - 1) { out.push(out[0]); continue; }
    const a = p[i ? i - 1 : n - 2], c = p[i + 1], b = p[i];
    const s = lerp(b, a, Math.min(0.5, 0.75 / gap(a, b))), e = lerp(b, c, Math.min(0.5, 0.75 / gap(b, c)));
    for (let k = 0; k <= 6; k++) { const t = k / 6; out.push(lerp(lerp(s, b, t), lerp(b, e, t), t)); }
  }
  return out;
}
