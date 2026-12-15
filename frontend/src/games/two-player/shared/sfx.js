import { prefs } from "../../../storage";

class TwoPlayerSfx {
  constructor() {
    this.ctx = null;
  }
  ensure() {
    if (prefs.mute) return null;
    try {
      this.ctx ??= new AudioContext();
      if (this.ctx.state === "suspended") this.ctx.resume();
      return this.ctx;
    } catch {
      return null;
    }
  }
  play(freq = 440, end = 300, dur = 0.09, type = "triangle", vol = 0.07, delay = 0) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (end && end !== freq) o.frequency.exponentialRampToValueAtTime(Math.max(20, end), t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(ctx.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  }
  hit() { this.play(260, 140, 0.07, "triangle", 0.08); }
  clack() { this.play(520, 240, 0.06, "square", 0.045); }
  score() { this.play(523, 659, 0.11, "sine", 0.08); this.play(784, 988, 0.14, "sine", 0.08, 0.08); }
  win() {
    this.play(523, 523, 0.1, "triangle", 0.08, 0);
    this.play(659, 659, 0.1, "triangle", 0.08, 0.09);
    this.play(784, 1046, 0.22, "triangle", 0.09, 0.18);
  }
  foul() { this.play(180, 90, 0.2, "sawtooth", 0.08); }
}

export const sfx2p = new TwoPlayerSfx();
