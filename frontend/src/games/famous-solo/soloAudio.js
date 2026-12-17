class SoloAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }
  tone(hz = 440, dur = 0.09, type = "triangle", vol = 0.07, endHz = null) {
    if (this.muted) return;
    try {
      this.ctx ??= new AudioContext();
      this.ctx.resume();
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(hz, now);
      if (endHz) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endHz), now + dur);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur);
    } catch {}
  }
  coin() { this.tone(840, 0.07, "sine", 0.08, 1240); }
  jump() { this.tone(280, 0.11, "triangle", 0.07, 560); }
  hit() { this.tone(150, 0.15, "sawtooth", 0.09, 50); }
  cut() { this.tone(620, 0.06, "square", 0.06, 290); }
  win() {
    this.tone(523, 0.09, "triangle", 0.08);
    setTimeout(() => this.tone(659, 0.09, "triangle", 0.08), 80);
    setTimeout(() => this.tone(784, 0.14, "triangle", 0.08), 160);
  }
}

export const soloAudio = new SoloAudio();
export const W = 800;
export const H = 460;
