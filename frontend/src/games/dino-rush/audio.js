import { prefs } from "../../storage";

class DinoAudio {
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

  tone(freq, endFreq, dur = 0.14, type = "triangle", vol = 0.08, delay = 0) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + dur);
    }
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  jump(doubleJump = false) {
    if (doubleJump) {
      this.tone(420, 760, 0.14, "sine", 0.08);
      this.tone(620, 940, 0.1, "triangle", 0.05, 0.03);
    } else {
      this.tone(280, 560, 0.13, "triangle", 0.08);
    }
  }

  land() {
    this.tone(130, 65, 0.08, "sine", 0.05);
  }

  slide() {
    this.tone(240, 110, 0.1, "sawtooth", 0.035);
  }

  coin() {
    this.tone(740, 988, 0.07, "sine", 0.07);
    this.tone(1108, 1318, 0.09, "sine", 0.06, 0.05);
  }

  egg() {
    this.tone(523, 659, 0.09, "triangle", 0.08);
    this.tone(659, 784, 0.09, "triangle", 0.08, 0.06);
    this.tone(784, 1046, 0.15, "triangle", 0.08, 0.12);
  }

  powerup() {
    this.tone(440, 880, 0.12, "square", 0.05);
    this.tone(660, 1180, 0.16, "triangle", 0.07, 0.07);
  }

  zap() {
    this.tone(920, 180, 0.18, "sawtooth", 0.07);
  }

  shieldBreak() {
    this.tone(480, 140, 0.22, "sawtooth", 0.08);
  }

  biomeShift(index) {
    const base = 320 + index * 32;
    this.tone(base, base * 1.25, 0.18, "sine", 0.05);
    this.tone(base * 1.5, base * 2, 0.24, "triangle", 0.04, 0.09);
  }

  thunder() {
    this.tone(110, 42, 0.36, "sawtooth", 0.08);
  }

  hit() {
    this.tone(190, 58, 0.26, "sawtooth", 0.1);
  }

  bounce() {
    this.tone(240, 690, 0.18, "sine", 0.08);
  }
}

export const dinoAudio = new DinoAudio();
