// Wind, skis on snow and the odd soft thump, all made on the spot from noise. Silent until asked.
export class Sound {
  constructor() { this.on = false; }

  toggle() {
    if (!this.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx) return false;
      const c = this.ctx = new Ctx(), n = c.sampleRate * 3, b = this.noise = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
      let low = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; low += (w - low) * 0.12; d[i] = w * 0.35 + low * 1.5; }
      for (let i = 0; i < 4000; i++) { const t = i / 4000; d[i] = d[i] * t + d[n - 4000 + i] * (1 - t); }   // so the loop has no click
      this.out = c.createGain(); this.out.gain.value = 0; this.out.connect(c.destination);
      this.wind = this.layer('bandpass', 420, 0.7); this.gust = this.layer('bandpass', 900, 2.2); this.skis = this.layer('bandpass', 2300, 0.8);
    }
    this.on = !this.on; this.ctx.resume();
    this.out.gain.setTargetAtTime(this.on ? 0.9 : 0, this.ctx.currentTime, 0.25);
    return this.on;
  }

  layer(type, hz, q) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; s.loop = true; f.type = type; f.frequency.value = hz; f.Q.value = q; g.gain.value = 0;
    s.connect(f); f.connect(g); g.connect(this.out); s.start(0, Math.random() * 2.5); return { f, g };
  }

  /** Called every frame: wind and snowfall 0..1, ski speed in px/s, lean of the turn. */
  update(time, wind, snow, speed, lean) {
    if (!this.on) return;
    const t = this.ctx.currentTime, w = Math.min(1, Math.abs(wind) + snow * 0.4), sway = 0.6 + 0.4 * Math.sin(time * 0.45) * Math.sin(time * 0.17 + 1), v = Math.min(1, speed / 420);
    this.wind.g.gain.setTargetAtTime((0.1 + 0.34 * w) * sway, t, 0.4); this.wind.f.frequency.setTargetAtTime(330 + 330 * w * sway, t, 0.5);
    this.gust.g.gain.setTargetAtTime(0.1 * w * Math.max(0, Math.sin(time * 0.31)), t, 0.6);
    this.skis.g.gain.setTargetAtTime(v * (0.1 + 0.3 * Math.min(1, Math.abs(lean) * 1.6)), t, 0.05); this.skis.f.frequency.setTargetAtTime(1700 + 1500 * v, t, 0.06);
  }

  /** Snow landing on snow. */
  thump(size = 1) {
    if (!this.on) return;
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime;
    s.buffer = this.noise; f.type = 'lowpass'; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(130, t + 0.35);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.55 * size, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
    s.connect(f); f.connect(g); g.connect(this.out); s.start(t, Math.random() * 2, 0.5);
  }
}
