// The page around the mountain: top bar, five signs, the name bar and the one panel they open.
import { h, icon, setIcon, snowcap } from './shapes.js';
import { SIGNS } from './content.js';
import { PANELS } from './panels.js';

const TILT = [-2.2, 1.4, -0.9, 1.9, -1.6], DROP = [0, 5, -2, 4, 1];
const clockface = (hour) => { const m = Math.round(((hour % 24) + 24) % 24 * 60) % 1440, a = Math.floor(m / 60); return `${a % 12 || 12}:${String(m % 60).padStart(2, '0')} ${a < 12 ? 'am' : 'pm'}`; };

export class UI {
  constructor(root, app, calm) {
    Object.assign(this, { root, app, calm, id: null, tab: 0, typing: false, minute: -1 });
    const tap = (label, name, onclick) => h('button', { type: 'button', class: 'round', 'aria-label': label, onclick }, icon(name));

    this.when = h('span', { class: 'clock' }); this.sky = h('span', { class: 'words' });
    this.now = h('button', { type: 'button', class: 'now', hidden: true, onclick: () => app.setHour(null) }, 'Now');
    this.day = h('input', { type: 'range', min: 0, max: 1439, value: 390, 'aria-label': 'Time of day in Niseko', oninput: () => app.setHour(this.day.value / 60) });
    this.mute = tap('Turn sound on', 'quiet', () => { const on = app.sound(); setIcon(this.mute, on ? 'loud' : 'quiet'); this.mute.setAttribute('aria-label', on ? 'Turn sound off' : 'Turn sound on'); });
    this.pass = tap('Share this page', 'send', async () => { const r = await app.share(); if (r === 'copied') this.pop(root.clientWidth, 66, 'Link copied'); else if (r) this.offer(r); });
    this.top = h('header', { class: 'top' },
      h('button', { type: 'button', class: 'logo', 'aria-label': 'Love of Powder, back to the mountain', onclick: () => app.home() }, h('img', { src: new URL('../assets/mark.svg', import.meta.url).href, alt: '', width: 56, height: 56 })),
      h('div', { class: 'strip' }, this.day, h('div', { class: 'reading' }, h('span', {}, h('b', {}, 'Niseko '), this.when, this.sky), this.now)), this.mute, this.pass);

    this.signs = h('nav', { class: 'signs', 'aria-label': 'What is Love of Powder?' }, SIGNS.map(([id, name, sub], i) => h('button', { type: 'button', class: 'sign', 'data-id': id, 'aria-expanded': 'false', style: `--i:${i};--tilt:${TILT[i]}deg;--dy:${DROP[i]}px`, onclick: (e) => this.press(e.currentTarget, id) }, h('span', { class: 'board' }, h('b', {}, name), h('small', {}, sub)))));

    this.name = h('input', { type: 'text', maxlength: 14, placeholder: 'Type a name', 'aria-label': 'A name to carve in the snow', autocomplete: 'off', autocapitalize: 'words', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'go',
      oninput: () => this.ready(null), onfocus: () => { this.typing = true; root.classList.add('typing'); }, onblur: () => { this.typing = false; root.classList.remove('typing'); this.lift(0); } });
    this.go = h('button', { type: 'submit', class: 'btn main' }, 'Carve it');
    this.slab = h('form', { class: 'slab', novalidate: true, onsubmit: (e) => { e.preventDefault(); this.submit(); } }, h('div', { class: 'plank' }, this.name, this.go), h('p', { class: 'foot' }, 'Concept site · ', h('button', { type: 'button', onclick: () => app.go('credits') }, 'Credits')));

    this.title = h('h2', { tabindex: -1, id: 'title' }); this.tabs = h('div', { class: 'tabs', role: 'tablist' }); this.body = h('div', { class: 'body' });
    this.panel = h('section', { class: 'panel', role: 'dialog', 'aria-labelledby': 'title', hidden: true }, h('div', { class: 'inner' }, h('div', { class: 'head' }, this.title, tap('Close', 'close', () => app.close())), this.tabs, this.body));

    this.hint = h('p', { class: 'hint' }, 'Drag on the snow to ski');
    this.flag = h('div', { class: 'flag', hidden: true }, h('i'));
    this.status = h('p', { class: 'sr', role: 'status' });
    root.append(this.hint, this.flag, this.signs, this.slab, this.top, this.panel, this.status);
    this.panel.addEventListener('transitionend', (e) => { if (e.target === this.panel && e.propertyName === 'transform') this.empty(); });
  }

  /** Fit everything to the screen. Snow caps are drawn to size, so they are made again here. */
  resize(lay) {
    this.lay = lay; this.root.classList.toggle('wide', lay.wide); this.root.classList.toggle('tiny', lay.H < 600);
    this.root.style.setProperty('--H', `${lay.H}px`);
    const top = (el, deep, seed) => { el.querySelector(':scope > .cap')?.remove(); el.append(snowcap(el.offsetWidth, deep, seed)); };
    [...this.signs.children].forEach((s, i) => top(s, lay.wide ? 17 : 12, i + 3));
    top(this.slab, lay.wide ? 18 : 15, 11);
    if (this.id) { top(this.panel, 18, 21); this.fit(true); }
    this.hint.style.top = `${this.signs.offsetTop - 34}px`;
  }

  /** Room between the trees and the signs, where names are carved. */
  snowRoom() { const { W, ridge, wide } = this.lay, y = ridge + (wide ? 30 : 20), side = wide ? 0.18 : 0.08; return { x: W * side, y, w: W * (1 - side * 2), h: this.signs.offsetTop - 10 - y, max: wide ? 170 : 112 }; }

  // ---- top bar ----
  clock(hour, moved, night) {
    const m = Math.round(((hour % 24) + 24) % 24 * 60) % 1440;
    if (m !== this.minute) { this.minute = m; this.when.textContent = clockface(hour); if (document.activeElement !== this.day || !this.day.matches(':active')) this.day.value = m; this.day.setAttribute('aria-valuetext', clockface(hour)); }
    if (this.night !== night) { this.night = night; this.day.classList.toggle('moon', night); this.root.classList.toggle('night', night); }
    if (this.moved !== moved) { this.moved = moved; this.now.hidden = !moved; this.sky.hidden = moved; }
  }
  weather(now) { this.sky.textContent = ` ${now.temp}°`.replace('-', '−') + (now.words ? ` ${now.words}` : ''); const r = this.sky.parentElement; if (r.scrollWidth > r.clientWidth + 1) this.sky.textContent = ` ${now.temp}°`.replace('-', '−'); }

  // ---- names ----
  submit() {
    if (this.done !== undefined && this.done !== null) { this.pass_on(); return; }
    this.name.blur(); setTimeout(() => this.app.carve(this.name.value), this.calm ? 0 : 260);
  }
  ready(name) { this.done = name; this.go.textContent = name === null ? 'Carve it' : 'Send it'; this.go.classList.toggle('glow', name !== null); }
  async pass_on() {
    const r = await this.app.share(this.done);
    if (r === 'copied') { this.go.textContent = 'Copied!'; this.status.textContent = 'Link copied'; setTimeout(() => { if (this.done !== null) this.go.textContent = 'Send it'; }, 1900); } else if (r) this.offer(r);
  }
  /** Last resort when a browser will neither share nor copy: show the link ready to copy by hand. */
  offer(url) { this.name.value = url; this.name.focus(); this.name.select(); this.ready(null); }
  lift(px) { this.slab.style.transform = px > 1 ? `translateY(${-px}px)` : ''; }

  // ---- signs and panel ----
  press(el, id) {
    if (this.id === id) { this.app.close(); return; }
    this.shake(el); this.app.go(id);
  }
  shake(el) { const r = el.getBoundingClientRect(); this.app.puff(r.left + r.width / 2, r.top + 2, r.width); el.classList.add('bare'); setTimeout(() => el.classList.remove('bare'), 3800); }

  open(id) {
    const p = PANELS[id], first = !this.id; this.id = id; this.title.textContent = p.title; this.panel.hidden = false; this.panel.dataset.id = id;
    this.tabs.hidden = p.tabs.length < 2;
    this.tabs.replaceChildren(...p.tabs.map(([name], i) => h('button', { type: 'button', role: 'tab', onclick: () => this.show(i), onkeydown: (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const n = (i + d + p.tabs.length) % p.tabs.length; this.show(n); this.tabs.children[n].focus(); } } }, name)));
    [...this.signs.children].forEach((s) => s.setAttribute('aria-expanded', s.dataset.id === id));
    if (first) this.panel.style.height = '';
    this.show(0, first); this.root.classList.add('open');
    this.panel.querySelector(':scope > .cap')?.remove(); this.panel.append(snowcap(this.panel.offsetWidth, 18, 21));
    this.title.focus({ preventScroll: true });
  }
  show(i, first) {
    const [, build, view] = PANELS[this.id].tabs[i]; this.tab = i; this.start = this.altitude = null;
    [...this.tabs.children].forEach((t, j) => { t.setAttribute('aria-selected', j === i); t.tabIndex = j === i ? 0 : -1; });
    this.app.watching(false); this.app.mood(null); this.app.view(view || 'panel');
    this.body.replaceChildren(...build(this.app, this)); this.body.scrollTop = 0; if (this.start) this.start(); this.fit(first);
    if (!first && !this.calm) this.body.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 280, easing: 'ease-out' });
  }
  /** Let the panel grow or shrink to what is in it. */
  fit(now) {
    const p = this.panel, was = p.offsetHeight; p.style.transition = 'none'; p.style.height = 'auto'; const want = p.offsetHeight;
    if (!now && was !== want) { p.style.height = `${was}px`; p.getBoundingClientRect(); }
    p.style.transition = ''; p.style.height = `${want}px`; this.app.fitted(want);
  }
  shut() {
    const id = this.id; this.id = null; this.start = this.altitude = null; this.root.classList.remove('open'); [...this.signs.children].forEach((s) => s.setAttribute('aria-expanded', 'false'));
    if (this.panel.contains(document.activeElement)) (this.signs.querySelector(`[data-id="${id}"]`) || this.name).focus({ preventScroll: true });
    if (document.activeElement === this.name) this.name.blur();
    setTimeout(() => this.empty(), this.calm ? 0 : 900);   // in case the slide never reports that it finished
  }
  empty() { if (this.id) return; this.panel.hidden = true; this.body.replaceChildren(); }

  // ---- small moments ----
  pop(x, y, text) {
    const el = h('div', { class: 'pop' }, text); this.root.append(el); const w = el.offsetWidth, W = this.lay.W;
    el.style.left = `${Math.min(W - w - 10, Math.max(10, x - w / 2))}px`; el.style.top = `${Math.max(62, y)}px`; this.status.textContent = text;
    el.animate([{ opacity: 0, transform: 'translateY(8px) scale(.9)' }, { opacity: 1, transform: 'none', offset: 0.12 }, { opacity: 1, transform: 'translateY(-10px)', offset: 0.75 }, { opacity: 0, transform: 'translateY(-22px)' }], { duration: 2100, easing: 'ease-out' }).onfinish = () => el.remove();
  }
  splat() {
    const { W, H } = this.lay;
    for (let i = 0; i < 13; i++) {
      const s = (0.16 + Math.random() * 0.3) * Math.min(W, H), n = 15, r = Array.from({ length: n }, (_, k) => 30 + (k % 2 ? 24 : 4) * Math.random() + 6 * Math.random()), at = (k, m = 1) => [r[k % n] * m * Math.cos(k / n * 6.283), r[k % n] * m * Math.sin(k / n * 6.283)];
      const mid = (k) => { const [a, b] = at(k), [c, d] = at(k + 1); return `${((a + c) / 2).toFixed(1)} ${((b + d) / 2).toFixed(1)}`; };
      const el = h('svg', { class: 'splat', viewBox: '-60 -60 120 120', 'aria-hidden': 'true', style: `width:${s}px;left:${Math.random() * W - s / 2}px;top:${Math.random() * H * 0.72 - s / 3}px` }, h('path', { d: `M${mid(0)}` + r.map((_, k) => `Q${at(k + 1).map((v) => v.toFixed(1)).join(' ')} ${mid(k + 1)}`).join('') + 'Z' }));
      this.root.append(el); const fall = 90 + Math.random() * 220, spin = Math.random() * 360;
      el.animate([{ transform: `rotate(${spin}deg) scale(.15)`, opacity: 1 }, { transform: `rotate(${spin}deg) scale(1.06)`, opacity: 1, offset: 0.035 }, { transform: `rotate(${spin}deg) scale(1)`, opacity: 1, offset: 0.3 }, { transform: `translateY(${fall}px) rotate(${spin}deg) scale(.72)`, opacity: 0 }], { duration: 2300 + Math.random() * 1500, delay: Math.random() * 140, fill: 'backwards', easing: 'ease-in' }).onfinish = () => el.remove();
    }
  }
}
