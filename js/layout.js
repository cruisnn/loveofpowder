// Where everything sits for a given screen. All values are page pixels.
import { setWords } from './letters.js';

const TWO = setWords(['LOVE OF', 'POWDER']), ONE = setWords(['LOVE OF POWDER']);

export function layout(W, H) {
  const wide = W >= 600 && W > H * 1.05;
  const words = wide ? ONE : TWO, top = wide ? 74 : Math.min(58, H * 0.092);
  const ridge = Math.round(H * (wide ? 0.55 : 0.525));
  const bw = wide ? Math.min(W * 0.84, (ridge - top) * 3.4) : Math.min(W * 0.88, (ridge - top) * 1.22);
  const box = { w: bw, h: bw * words.h / words.w, x: (W - bw) / 2, y: top };
  const summit = box.y + box.h * (wide ? 0.7 : 0.85);
  const f = 624 * (ridge - summit) / 148;
  return {
    W, H, wide, words, box, ridge, summit, top,
    ridgeAmp: wide ? 15 : 9, ridgeTilt: wide ? 20 : 10, haze: ridge - summit - f * 0.21406, pan: wide ? 0 : Math.round(summit - Math.max(74, H * 0.125)),
    moon: wide ? [W * 0.905, box.y + box.h + 34] : [W * 0.86, box.y + box.h + 18],
    cam: { bearing: 294, dist: 9600, eye: 500, look: 1870, f, sx: W * 0.5, sy: summit },
  };
}
