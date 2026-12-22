// Small building blocks for the page: an element maker, and drawings cut in the style of the logo.
const SVG = /^(svg|path|g|circle|defs|clipPath|text|line)$/;

/** h('button', { class: 'x', onclick: fn }, 'text', child) */
export function h(tag, props = {}, ...kids) {
  const el = SVG.test(tag) ? document.createElementNS('http://www.w3.org/2000/svg', tag) : document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat().filter((k) => k !== null && k !== undefined && k !== false));
  return el;
}

/** A link that opens in its own tab. */
export const link = (href, cls, ...kids) => h('a', { href, class: cls, target: '_blank', rel: 'noopener' }, ...kids);

const dice = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/** Snow lying along the top of a sign or panel: soft on top, jagged underneath, like the caps in the logo. */
export function snowcap(w, deep = 16, seed = 7) {
  const r = dice(seed * 7919 + 13), n = Math.max(2, Math.round(w / 74)), t = [`M-4 5Q-5 ${-deep * 0.3} 4 ${-deep * 0.38}`];
  for (let i = 0; i < n; i++) { const a = 4 + (w - 8) * i / n, b = 4 + (w - 8) * (i + 1) / n; t.push(`Q${((a + b) / 2 + (r() - 0.5) * 12).toFixed(1)} ${(-deep * (0.55 + r() * 0.4)).toFixed(1)} ${b.toFixed(1)} ${(-deep * (0.3 + r() * 0.16)).toFixed(1)}`); }
  t.push(`Q${w + 5} ${-deep * 0.3} ${w + 4} 5`);
  let x = w + 4, low = true;
  while (x > 6) { x -= (low ? 0.28 : 0.36) * deep * (0.75 + r() * 0.9); if (x < 4) break; t.push(`L${x.toFixed(1)} ${(low ? deep * (0.5 + r() * 0.62) : deep * (0.1 + r() * 0.2)).toFixed(1)}`); low = !low; }
  return h('svg', { class: 'cap', width: w, height: deep, 'aria-hidden': 'true' }, h('path', { d: t.join('') + 'Z' }));
}

/** Mountains drawn like the logo: black rock, white zigzag snow. Each peak is [x, top, half width] on a 208 by 84 grid. */
export function peaks(list) {
  const kids = [...list].sort((a, b) => b[1] - a[1]).map(([x, y, w], i) => {
    const slope = (84 - y) / w, r = dice(i * 131 + Math.round(x) + 5), a = y + 7, b = y + (84 - y) * (0.42 + r() * 0.1), hw = (d) => (d - y) / slope, z = [];
    const l = x - hw(b) + 5, e = x + hw(b) - 5, k = Math.max(4, Math.round((e - l) / 9));
    for (let j = 0; j <= k; j++) z.push(`L${(e + (l - e) * j / k).toFixed(1)} ${(j % 2 ? b + 6 + r() * 7 - Math.abs(j / k - 0.5) * 6 : b - 7 * r() - (j && j < k ? 4 : 0)).toFixed(1)}`);
    return h('g', {}, h('path', { class: 'rock', d: `M${x} ${y}L${x + w} 84H${x - w}Z` }), h('path', { class: 'snow', d: `M${x} ${a}${z.join('')}Z` }));
  });
  return h('svg', { class: 'peaks', viewBox: '0 0 208 84', preserveAspectRatio: 'xMidYMax meet', 'aria-hidden': 'true' }, ...kids);
}

const ICONS = {
  close: 'M5 5L19 19M19 5L5 19',
  prev: 'M15 4L7 12L15 20', next: 'M9 4L17 12L9 20',
  quiet: 'M4 9H8L13 5V19L8 15H4ZM17 9.5L22 14.5M22 9.5L17 14.5',
  loud: 'M4 9H8L13 5V19L8 15H4ZM16.5 9Q18.6 12 16.5 15M19 6.5Q23 12 19 17.5',
  send: 'M12 15V3M7.5 7L12 2.6L16.5 7M5 11V20H19V11',
};
export const icon = (name) => h('svg', { class: 'icon', viewBox: '0 0 24 24', 'aria-hidden': 'true' }, h('path', { d: ICONS[name] }));
export const setIcon = (button, name) => button.querySelector('path').setAttribute('d', ICONS[name]);
