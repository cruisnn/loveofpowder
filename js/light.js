// Where the sun really is over Niseko, and the colours that go with it.

const RAD = Math.PI / 180;
export const NISEKO = { lat: 42.86, lon: 140.7 };

/** Sun altitude and compass bearing in degrees. */
export function sunAt(ms, { lat, lon } = NISEKO) {
  const d = ms / 86400000 + 2440587.5 - 2451545;
  const g = RAD * (357.529 + 0.98560028 * d);
  const L = RAD * (280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g));
  const e = RAD * 23.439;
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L));
  const dec = Math.asin(Math.sin(e) * Math.sin(L));
  const ha = RAD * ((18.697374558 + 24.06570982441908 * d) * 15 + lon) - ra;
  const alt = Math.asin(Math.sin(RAD * lat) * Math.sin(dec) + Math.cos(RAD * lat) * Math.cos(dec) * Math.cos(ha));
  const az = Math.atan2(-Math.sin(ha), Math.tan(dec) * Math.cos(RAD * lat) - Math.sin(RAD * lat) * Math.cos(ha));
  return { alt: alt / RAD, az: ((az / RAD) % 360 + 360) % 360 };
}

/** 0 new, 0.5 full. Good enough to draw a moon by. */
export const moonPhase = (ms) => (((ms / 86400000 - 10962.76) / 29.530588853) % 1 + 1) % 1;

// Sky top, middle, horizon; mountain light to dark; snow light, shade, deep; trees; mist
const NAMES = ['T', 'M', 'H', 'mL', 'mM', 'mS', 'mD', 'sL', 'sS', 'sD', 'tree', 'mist'];
const NIGHT = '0b2058 2b5fb2 93c0ec dfecff a3c2f2 4c78bd 14295a d6e6ff 83a5e0 3f66ad 0a1a3b 93b8e6';
const DAY = '0a62da 45a2f6 d8efff ffffff d6e8fb 5c95dc 10316e ffffff bcd6f5 6f9fdd 0d2148 e9f5ff';
const EVENING = [
  [-13, NIGHT],
  [-6, '1c2f7e 6d64bd f4a3b0 e8d8f8 ada0e1 6865b5 2a2c69 e4dbf9 9890d3 5a57a4 151a45 c7abd8'],
  [0, '3b56b4 d997bb ffc49b ffd2c4 f59ba7 8c68b4 38306f ffe8e0 c5a4d2 8068b0 201b44 f7c3ba'],
  [6, '1f6fd6 88bef3 ffe9c8 fff2e0 f8d2c3 7b93d5 20397a fffaf3 c5d2ef 7f97d0 122448 fbe7d6'],
  [15, DAY],
];
const MORNING = [
  [-13, NIGHT],
  [-6, '20397f 7d85cc ffd0b0 e4dcf6 a8a8e0 6169b4 272f6b e2def8 9097d3 5560a6 141c46 cdb9da'],
  [0, '4a7ad2 f1b2bb ffe5b8 ffe2d2 ebb3bf 7a78c0 2f3478 fff1e8 cbb8dd 8b82c0 1f2650 fdd7c7'],
  [6, '2b7de0 9ccbf6 fff0d2 fff6ea e9d9e4 7299da 1c3f80 fffcf7 c4d6f2 7b9bd6 112650 f6ecdf'],
  [15, DAY],
];
const parse = (row) => row.split(' ').map((h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255));
for (const set of [EVENING, MORNING]) for (const k of set) k[1] = parse(k[1]);

export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const css = (c) => `rgb(${c.map((v) => Math.round(clamp(v) * 255)).join(' ')})`;

/** Full palette for a sun altitude. `cloud` 0..1 flattens it towards an overcast day. */
export function palette(alt, morning, cloud = 0) {
  const set = morning ? MORNING : EVENING;
  let i = 0;
  while (i < set.length - 2 && alt > set[i + 1][0]) i++;
  const t = smooth(set[i][0], set[i + 1][0], alt);
  const p = {};
  NAMES.forEach((n, k) => { p[n] = mix(set[i][1][k], set[i + 1][1][k], t); });
  const o = Math.pow(clamp(cloud), 1.6);
  const veil = mix(p.M, p.H, 0.55);
  p.T = mix(p.T, mix(p.T, veil, 0.75), o);
  p.M = mix(p.M, veil, o * 0.8);
  p.mL = mix(p.mL, p.mist, o * 0.35);
  p.mD = mix(p.mD, p.mS, o * 0.35);
  p.sS = mix(p.sS, p.sL, o * 0.25);
  return p;
}
