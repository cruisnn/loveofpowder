// What each sign opens. Every tab has a builder that gets the app and the page frame and returns its contents.
import { h, link, icon, peaks } from './shapes.js';
import { LINKS, STORY, BLAIZE, FILM, SNOW, LINGO } from './content.js';

const p = (text, cls) => h('p', { class: cls }, text);
const btn = (label, onclick, cls = '', more = {}) => h('button', { type: 'button', class: 'btn ' + cls, onclick, ...more }, label);
const out = (href, label, cls = '') => link(href, 'btn ' + cls, label);
const still = (id, size = 'hqdefault') => `https://i.ytimg.com/vi/${id}/${size}.jpg`;

/** Back, forward, and a row of marks showing how far along you are. */
function stepper(n, label, show, what) {
  const dots = h('span', { class: 'dots', 'aria-hidden': 'true' }, Array.from({ length: n }, () => h('i'))), mid = h('b', { 'aria-live': 'polite' });
  const st = { i: 0, to(k, way) { st.i = (k + n) % n; [...dots.children].forEach((d, j) => d.classList.toggle('on', j === st.i)); mid.textContent = label(st.i); show(st.i, way); } };
  st.el = h('div', { class: 'stepper' }, h('button', { type: 'button', class: 'round', 'aria-label': `Previous ${what}`, onclick: () => st.to(st.i - 1, -1) }, icon('prev')), h('div', {}, mid, dots), h('button', { type: 'button', class: 'round', 'aria-label': `Next ${what}`, onclick: () => st.to(st.i + 1, 1) }, icon('next')));
  return st;
}

/** A YouTube film that only loads once you press play. */
function player(id, title, start = 0) {
  return h('iframe', { src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0&start=${start}`, title, allow: 'autoplay; encrypted-media; fullscreen; picture-in-picture', allowfullscreen: true, referrerpolicy: 'strict-origin-when-cross-origin' });
}
function poster(id, title, onclick) {
  const img = h('img', { src: still(id, 'maxresdefault'), alt: '', onerror: () => { if (!img.src.includes('hqdefault')) img.src = still(id); } });
  return h('button', { type: 'button', class: 'poster', 'aria-label': `Play ${title}`, onclick }, img, h('span', { class: 'play' }));
}

// ---- story ----
const began = () => [
  p(STORY.lead, 'lead'), p(STORY.began), p(STORY.wherever),
  h('div', { class: 'row' }, out(LINKS.instagram, 'Instagram', 'main'), out(LINKS.facebook, 'Facebook'), out(LINKS.threads, 'Threads')),
];
const vision = () => STORY.vision.map((t) => p(t));
function people(app, ui) {
  const P = STORY.people, hook = h('div', { class: 'hook' });
  const st = stepper(P.length, (i) => P[i].name, (i, way) => {
    const q = P[i], t = h('article', { class: 'ticket', 'data-sky': i % 3 },
      h('div', { class: 'view' }, h('h3', {}, q.place), h('span', {}, q.land), peaks(q.peaks)),
      h('div', { class: 'who' }, h('b', {}, q.name), h('span', {}, q.at), h('time', {}, q.day), q.says ? h('q', {}, q.says) : null, out(q.url, 'See the post', 'dark')));
    hook.replaceChildren(t);
    if (way) t.animate([{ transform: `translateX(${way * 40}px) rotate(${way * 7}deg)`, opacity: 0 }, { transform: `rotate(${way * -3}deg)`, opacity: 1, offset: 0.4 }, { transform: 'rotate(1.4deg)', offset: 0.7 }, { transform: 'none' }], { duration: ui.calm ? 1 : 620, easing: 'ease-out' });
  }, 'person');
  let x = null, swiped = false;   // swipe for the next one, without opening the link you swiped across
  hook.addEventListener('pointerdown', (e) => { x = e.clientX; swiped = false; });
  hook.addEventListener('pointerup', (e) => { const d = x === null ? 0 : e.clientX - x; x = null; if (Math.abs(d) > 36) { swiped = true; st.to(st.i - Math.sign(d), -Math.sign(d)); } });
  hook.addEventListener('click', (e) => { if (swiped) e.preventDefault(); }, true);
  st.to(0);
  return [p('Some of the people shared this winter.', 'soft'), hook, st.el];
}

// ---- Blaize ----
function climb(app, ui) {
  const C = BLAIZE.climb, alt = h('strong', { class: 'alt' }), when = h('span', { class: 'when' }), say = h('blockquote'), note = p('', 'soft'), act = h('div', { class: 'row' }), marks = h('span', { class: 'dots', 'aria-hidden': 'true' }, C.map(() => h('i')));
  let i = -1;
  const step = (n) => {
    i = n; const c = C[i], last = i === C.length - 1;
    when.textContent = c.when; say.textContent = c.says; note.textContent = c.note || ''; note.hidden = !c.note;
    [...marks.children].forEach((d, j) => d.classList.toggle('on', j <= i));
    act.replaceChildren(...(last ? [out(LINKS.yoteiStory, 'Read his whole story', 'main'), btn('Ski down', () => app.skiDown())] : [btn(i ? 'Keep climbing' : 'Start climbing', () => step(i + 1), 'main wide')]));
    if (n) say.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'ease-out' });
    app.climb(c); ui.fit();
  };
  ui.altitude = (m) => { const t = `${Math.round(m).toLocaleString('en-AU')} m`; if (alt.textContent !== t) alt.textContent = t; };
  ui.start = () => step(0);
  return [h('div', { class: 'gauge' }, alt, when, marks), h('div', { 'aria-live': 'polite' }, say, note), act];
}
const follow = () => [
  p(BLAIZE.joins), p(BLAIZE.bio, 'says'),
  h('div', { class: 'row' }, out(LINKS.blaizeYouTube, 'YouTube', 'main'), out(LINKS.blaizeInstagram, 'Instagram'), out(LINKS.blaizeTikTok, 'TikTok')),
  h('div', { class: 'links' }, link(LINKS.blaizeKit, '', 'The gear he skis with'), link(LINKS.blaizeAll, '', 'All his links')),
];

// ---- film ----
function utsuroi(app) {
  const box = h('div', { class: 'player' }); let playing = false;
  const play = () => { playing = true; app.watching(true); box.replaceChildren(player(FILM.id, FILM.title, FILM.chapters[st.i].at)); };
  const st = stepper(FILM.chapters.length, (i) => FILM.chapters[i].name, (i) => { app.mood(FILM.chapters[i].mood); if (playing) play(); }, 'chapter');
  box.append(poster(FILM.id, FILM.title, play)); st.to(0);
  return [box, st.el, p('Filmed by Blaize Kelly, 55 minutes. Pick a chapter and the mountain changes with it.', 'soft')];
}
const about = () => [
  ...FILM.about.map((t) => h('p', {}, t.map((x) => (/^[\u3040-\u30ff]/.test(x) ? h('span', { lang: 'ja' }, x) : x)))),
  p(FILM.places, 'soft'), h('div', { class: 'row' }, out(LINKS.utsuroi, 'Watch it on YouTube', 'main')),
];
function latest(app, ui) {
  const box = h('div', { class: 'latest' });
  const all = () => {
    app.watching(false);
    box.replaceChildren(h('div', { class: 'films' }, FILM.latest.map(([id, name]) => h('button', { type: 'button', onclick: () => one(id, name) }, h('span', { class: 'shot' }, h('img', { src: still(id, 'mqdefault'), alt: '' }), h('span', { class: 'play' })), h('b', {}, name)))), h('div', { class: 'row' }, out(LINKS.blaizeYouTube, 'More from Blaize on YouTube')));
    ui.fit();
  };
  const one = (id, name) => { app.watching(true); box.replaceChildren(h('div', { class: 'player' }, player(id, name)), h('b', { class: 'name' }, name), h('div', { class: 'row' }, btn('All films', all))); ui.fit(); };
  all(); return [box];
}

// ---- snow ----
function today(app, ui) {
  const box = h('div', { class: 'report' }, p('Checking the snow…', 'soft'));
  app.weather.then((w) => {
    if (!w) { box.replaceChildren(p('The snow report is not answering right now. Have another look in a few minutes.'), h('div', { class: 'row' }, out(LINKS.avalanche, 'Niseko’s own daily report', 'main'))); ui.fit(); return; }
    const chart = h('ol', { class: 'days' }), temp = h('span', { class: 'soft' });
    const tabs = w.places.map((q, i) => h('button', { type: 'button', class: 'pick', onclick: () => pick(i) }, q.name));
    const pick = (i) => {
      const q = w.places[i], max = Math.max(6, ...q.days.map((d) => d.cm)), sum = (a, b) => q.days.slice(a, b).reduce((n, d) => n + d.cm, 0);
      tabs.forEach((t, j) => t.setAttribute('aria-pressed', j === i));
      temp.replaceChildren(h('b', {}, `${sum(0, 3)} cm`), ' in the last three days, ', h('b', {}, `${sum(3, 7)} cm`), ` forecast from today to ${q.days[6].full}. `, `${q.temp}°`.replace('-', '−'), ' there now.');
      chart.replaceChildren(...q.days.map((d, k) => h('li', { class: k === 3 ? 'today' : k > 3 ? 'next' : null }, h('b', {}, String(d.cm)), h('i', { style: `--v:${(d.cm / max).toFixed(3)};--k:${k}` }), h('span', {}, d.day))));
    };
    box.replaceChildren(h('div', { class: 'picks' }, tabs), chart, temp); pick(0); ui.fit();
  });
  return [box, h('p', { class: 'fine' }, 'Centimetres of new snow each day, from the ', link(LINKS.weather, '', 'Open-Meteo'), ' forecast model. A good guide, not a promise.')];
}
function why() {
  const say = h('p', { class: 'big', 'aria-live': 'polite' }), art = h('div', { class: 'why' });
  const wave = (y, k) => 'M' + Array.from({ length: 14 }, (_, i) => `${96 + i * 9.6} ${y + (i % 2 ? -3.2 : 1.4) * k}`).join('L');
  art.append(h('svg', { viewBox: '0 0 340 128', 'aria-hidden': 'true' },
    h('path', { class: 'ice', d: 'M0 92L22 87L40 91L64 86L88 95L100 108L100 128H0Z' }), h('path', { class: 'sea', d: 'M92 104H226V128H92Z' }), h('path', { class: 'wave', d: wave(105, 1) }), h('path', { class: 'wave', d: wave(114, 0.8) }),
    h('path', { class: 'rock', d: 'M206 128L240 92L252 100L284 52L306 84L318 74L340 98V128Z' }), h('path', { class: 'snowy', d: 'M284 52L262 85L270 82L276 92L283 80L290 96L296 82L303 88L306 84ZM240 92L226 107L234 104L240 111L246 103L252 100ZM318 74L309 82L315 90L320 84L326 92L331 88Z' }),
    h('g', { class: 'wind' }, h('path', { d: 'M8 36H70M22 42H88M2 62H54M14 68H72' })),
    h('g', { class: 'vapour' }, h('path', { d: 'M122 98q-5 -8 0 -15t0 -15M150 98q-5 -8 0 -15t0 -15M178 98q-5 -8 0 -15t0 -15' })),
    h('g', { class: 'flakes' }, Array.from({ length: 16 }, (_, i) => h('circle', { cx: 236 + (i * 37) % 96, cy: 42, r: 1.7, style: `--k:${i}` }))),
    h('g', { class: 'cloud' }, h('path', { d: 'M-46 4Q-54 -14 -34 -16Q-28 -32 -10 -26Q4 -40 20 -26Q38 -28 38 -14Q54 -10 46 4L38 1L33 9L25 2L17 12L9 3L0 10L-8 2L-17 11L-25 3L-33 9L-38 1Z' }))));
  const tabs = SNOW.why.map(([name], i) => h('button', { type: 'button', class: 'pick', onclick: () => pick(i) }, name));
  const pick = (i) => { art.dataset.step = i; say.textContent = SNOW.why[i][1]; tabs.forEach((t, j) => t.setAttribute('aria-pressed', j === i)); };
  pick(0);
  return [art, h('div', { class: 'picks three' }, tabs), say, h('p', { class: 'fine' }, 'Read more from ', link(LINKS.whyNiseko, '', 'Niseko United'), ' and the ', link(LINKS.whyJapan, '', 'Japan Weather Association'), '.')];
}
const safe = (app, ui) => [
  h('blockquote', {}, SNOW.safe.quote, h('cite', {}, SNOW.safe.who)),
  h('div', {}, p('From the Niseko Rules:', 'soft'), h('ul', { class: 'rules' }, SNOW.safe.rules.map((r) => h('li', {}, r)))),
  h('div', { class: 'row' }, out(LINKS.avalanche, 'Today’s avalanche report', 'main'), out(LINKS.nisekoRules, 'All the rules')),
  h('div', { class: 'links' }, link('https://youtu.be/7uJZti4IbE4', '', 'Blaize on why carrying avalanche gear isn’t enough')),
];

// ---- lingo ----
function lingo(app, ui) {
  const say = h('p', { class: 'big', 'aria-live': 'polite' }, 'Pick a word and watch the mountain.');
  const words = LINGO.map(([id, name, means]) => h('button', { type: 'button', class: 'pick', 'aria-pressed': 'false', onclick: (e) => { words.forEach((w) => w.setAttribute('aria-pressed', w === e.currentTarget)); say.textContent = means; ui.fit(); app.lingo(id); } }, name));
  return [h('div', { class: 'picks words' }, words), say];
}

const credits = () => [
  p('A concept site for Love of Powder. The Love of Powder story is told in its own words, and quotes come from public posts by the people named.'),
  h('p', {}, 'The mountain is the real Mt. Yotei, made from ', link(LINKS.elevation, '', 'elevation data'), ' by the Geospatial Information Authority of Japan. The pink climbing line is drawn for fun. It is not a route to follow.'),
  h('p', {}, 'Weather by ', link(LINKS.weather, '', 'Open-Meteo'), ' (CC BY 4.0). Text set in ', link(LINKS.typeface, '', 'Zen Kaku Gothic New'), ' (SIL Open Font License). The big letters were drawn for this site.'),
  p('Films play from YouTube in its privacy mode. This page sets no cookies and does not track you.'),
];

export const PANELS = {
  story: { title: 'Story', tabs: [['How it began', began], ['The vision', vision], ['The people', people]] },
  blaize: { title: 'Blaize', tabs: [['The climb', climb, 'climb'], ['Follow Blaize', follow]] },
  film: { title: 'Film', tabs: [['Utsuroi', utsuroi], ['About it', about], ['Latest', latest]] },
  snow: { title: 'Snow', tabs: [['Right now', today], ['Why so deep', why], ['Stay safe', safe]] },
  lingo: { title: 'Lingo', tabs: [['', lingo, 'low']] },
  credits: { title: 'Credits', tabs: [['', credits]] },
};
