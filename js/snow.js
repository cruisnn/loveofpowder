// The powder: a height map you can ski through. Values are heights around 0, negative is carved.
const N = 64, rough = new Float32Array(N * N);
for (let i = 0; i < N * N; i++) rough[i] = Math.random() - 0.5;

export class Snow {
  constructor(gl) {
    this.gl = gl; this.tex = gl.createTexture(); this.row = 0; this.dirty = null; this.band = null;
  }

  resize(x, y, w, h) {
    const gl = this.gl;
    Object.assign(this, { x, y, w: Math.ceil(w), h: Math.ceil(h) });
    this.f = new Float32Array(this.w * this.h);
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, this.w, this.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    this.touch(0, 0, this.w, this.h);
  }

  touch(x0, y0, x1, y1) {
    const d = this.dirty;
    this.dirty = d ? [Math.min(d[0], x0), Math.min(d[1], y0), Math.max(d[2], x1), Math.max(d[3], y1)] : [x0, y0, x1, y1];
  }

  /** Cut a trench from a to b in page pixels. w is its half width, deep its depth. */
  cut(ax, ay, bx, by, w, deep = 1) {
    const { f, w: W, h: H } = this;
    ax -= this.x; bx -= this.x; ay -= this.y; by -= this.y;
    const m = w * 2.9 + 2, dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy || 1e-6;
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx) - m)), x1 = Math.min(W, Math.ceil(Math.max(ax, bx) + m));
    const y0 = Math.max(0, Math.floor(Math.min(ay, by) - m)), y1 = Math.min(H, Math.ceil(Math.max(ay, by) + m));
    if (x0 >= x1 || y0 >= y1) return;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const t = ((x - ax) * dx + (y - ay) * dy) / len2, k = t < 0 ? 0 : t > 1 ? 1 : t;
      const ex = x - ax - dx * k, ey = y - ay - dy * k;
      const d = Math.sqrt(ex * ex + ey * ey) / w + rough[(y & 63) * N + (x & 63)] * 0.14, i = y * W + x;
      if (d < 1.45) {
        const g = (d - 0.42) / 0.2, v = -deep * (Math.exp(-d * d * 1.05) + 0.16 * Math.exp(-g * g));
        if (v < f[i]) f[i] = v;
      } else if (d < 2.8) {
        const g = (d - 1.8) / 0.52, v = deep * 0.36 * Math.exp(-g * g);
        if (v > f[i] && f[i] > -0.09) f[i] = v;
      }
    }
    this.touch(x0 - 1, y0 - 1, x1 + 1, y1 + 1);
  }

  clear() { this.f.fill(0); this.touch(0, 0, this.w, this.h); }

  /** Fresh snow slowly fills everything back in, a few rows at a time. */
  settle(keep, rows = 6) {
    const { f, w: W, h: H } = this, y0 = this.row, y1 = Math.min(H, y0 + rows);
    for (let i = y0 * W; i < y1 * W; i++) f[i] *= keep;
    this.band = [0, y0, W, y1]; this.row = y1 >= H ? 0 : y1;
  }

  /** Send only the part that changed to the graphics card. */
  flush() {
    for (const d of [this.band, this.dirty]) if (d) this.send(d);
    this.dirty = this.band = null;
  }

  send(d) {
    const gl = this.gl, { f, w: W, h: H } = this;
    const x0 = Math.max(0, d[0]), y0 = Math.max(0, d[1]), x1 = Math.min(W, d[2]), y1 = Math.min(H, d[3]);
    const w = x1 - x0, h = y1 - y0;
    if (w <= 0 || h <= 0) return;
    if (!this.buf || this.buf.length < w * h * 4) this.buf = new Uint8Array(Math.min(W * H, Math.ceil(w * h * 1.5)) * 4);
    const b = this.buf; let o = 0;
    const byte = (v) => (v < -127 ? 1 : v > 127 ? 255 : 128 + v) | 0;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const i = y * W + x, c = f[i];
      const l = x > 0 ? f[i - 1] : c, r = x < W - 1 ? f[i + 1] : c, u = y > 0 ? f[i - W] : c, d = y < H - 1 ? f[i + W] : c;
      b[o++] = byte((r - l) * 190); b[o++] = byte((d - u) * 190); b[o++] = byte(c * 100); b[o++] = 255;
    }
    gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, x0, y0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b.subarray(0, w * h * 4));
  }
}
