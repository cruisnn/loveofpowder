// The wordmark. Same drawings as the Summit typeface, with the logo's jagged snow caps on top.
// Each letter: width, outline shapes, and the edges that catch snow. 100 units is capital height.
const GLYPHS = {
  L: [58, '0,7 14,0 28,8 28,75 58,75 58,100 0,100', '0,7 14,0 28,8'],
  O: [74, '37,0 74,26 74,78 54,100 20,100 0,78 0,26|37,28 27,37 27,68 33,75 41,75 47,68 47,37', '0,26 37,0 74,26'],
  V: [82, '0,7 14,0 28,8 41,58 54,8 68,0 82,7 56,100 26,100', '0,7 14,0 28,8|54,8 68,0 82,7'],
  E: [60, '0,7 18,0 60,8 58,29 28,25 28,39 53,39 53,60 28,60 28,76 60,76 60,100 0,100', '0,7 18,0 60,8'],
  F: [58, '0,7 18,0 58,8 56,29 28,25 28,42 52,42 52,64 28,64 28,100 0,100', '0,7 18,0 58,8'],
  P: [68, '0,7 18,0 50,5 68,22 68,48 50,68 28,68 28,100 0,100|28,25 28,45 36,45 41,40 41,30 36,26', '0,7 18,0 50,5 68,22'],
  W: [112, '0,7 14,0 28,8 37,56 48,18 56,8 64,18 75,56 84,8 98,0 112,7 92,100 67,100 56,64 45,100 20,100', '0,7 14,0 28,8|48,18 56,8 64,18|84,8 98,0 112,7'],
  D: [70, '0,7 18,0 47,5 70,28 70,74 48,100 0,100|28,26 28,75 35,75 42,67 42,35 36,27', '0,7 18,0 47,5 70,28'],
  R: [72, '0,7 18,0 50,5 68,22 68,44 56,58 72,100 43,100 32,67 28,67 28,100 0,100|28,25 28,44 36,44 41,39 41,30 36,26', '0,7 18,0 50,5 68,22'],
};
const GAP = 9, SPACE = 36, LEAD = 122, PAD = 14;
const pts = (s) => s.split(' ').map((q) => q.split(',').map(Number));

/** Lay the words out in drawing units. */
export function setWords(lines) {
  const rows = lines.map((line) => {
    let x = 0; const row = [];
    for (const ch of line) {
      if (ch === ' ') { x += SPACE; continue; }
      row.push({ ch, x, w: GLYPHS[ch][0] }); x += GLYPHS[ch][0] + GAP;
    }
    return { row, w: x - GAP };
  });
  const w = Math.max(...rows.map((r) => r.w));
  const letters = rows.flatMap((r, i) => r.row.map((g) => ({ ...g, x: g.x + (w - r.w) / 2 + PAD, y: i * LEAD + PAD })));
  return { letters, w: w + PAD * 2, h: (rows.length - 1) * LEAD + 100 + PAD * 2 };
}

/** Red: letter. Green: how much snow has to have settled before this spot turns white. Blue: letter number. */
export function drawWords(canvas, words, scale) {
  canvas.width = Math.min(2048, Math.ceil(words.w * scale));
  canvas.height = Math.ceil(words.h * canvas.width / words.w);
  const c = canvas.getContext('2d'), k = canvas.width / words.w;
  c.fillStyle = '#000'; c.fillRect(0, 0, canvas.width, canvas.height);
  c.globalCompositeOperation = 'lighter';
  words.letters.forEach((l, n) => {
    c.setTransform(k, 0, 0, k, l.x * k, l.y * k);
    c.fillStyle = `rgb(0 0 ${(n + 1) * 16})`; c.fillRect(-GAP / 2, -PAD, l.w + GAP, 100 + PAD + 8);
    c.fillStyle = '#f00'; c.beginPath();
    for (const shape of GLYPHS[l.ch][1].split('|')) { pts(shape).forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.closePath(); }
    c.fill('evenodd');
  });
  c.globalCompositeOperation = 'lighten';
  words.letters.forEach((l, n) => {
    c.setTransform(k, 0, 0, k, l.x * k, l.y * k);
    GLYPHS[l.ch][2].split('|').forEach((edge, e) => {
      for (let step = 10; step >= 1; step--) {
        const f = step / 10;
        c.fillStyle = `rgb(0 ${Math.round(255 * (1 - 0.9 * f))} 0)`;
        c.beginPath(); cap(c, pts(edge), f, n * 7 + e * 3); c.fill();
      }
    });
  });
}

/** One snow cap: a soft mound above the edge, three-fang zigzag below it, like the logo. */
function cap(c, edge, f, seed) {
  const x0 = edge[0][0] - 2.5, x1 = edge[edge.length - 1][0] + 2.5, len = x1 - x0;
  const top = (x) => {
    for (let i = 1; i < edge.length; i++) if (x <= edge[i][0] || i === edge.length - 1) {
      const [ax, ay] = edge[i - 1], [bx, by] = edge[i]; return ay + (by - ay) * (x - ax) / (bx - ax);
    }
    return 0;
  };
  for (let i = 0; i <= 16; i++) {
    const u = i / 16, x = x0 + len * u, y = top(x) - f * 7.5 * Math.pow(Math.sin(Math.PI * u), 0.45);
    c[i ? 'lineTo' : 'moveTo'](x, y);
  }
  const fangs = Math.max(3, Math.round(len / 13)), deep = [27, 17, 31, 15, 24, 19, 33];
  for (let i = fangs * 2; i >= 0; i--) {
    const x = x0 + len * i / (fangs * 2), low = i % 2 ? deep[(i + seed) % 7] : (i === 0 || i === fangs * 2 ? 5 : 9 + ((i * 5 + seed) % 5));
    c.lineTo(x, top(x) + f * low);
  }
  c.closePath();
}
