class DesiAudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.ambientTimer = 0;
  }

  ensure() {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== "undefined") {
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        return null;
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  tone(freq, duration = 0.14, type = "sine", vol = 0.06, slideTo = null) {
    const ctx = this.ensure();
    if (!ctx) return;
    try {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, ctx.currentTime);
      if (slideTo) {
        o.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), ctx.currentTime + duration);
      }
      g.gain.setValueAtTime(vol, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
      o.connect(g);
      g.connect(ctx.destination);
      o.start();
      o.stop(ctx.currentTime + duration + 0.02);
    } catch {}
  }

  coin() {
    this.tone(880, 0.09, "triangle", 0.07);
    setTimeout(() => this.tone(1320, 0.14, "triangle", 0.06), 60);
  }

  jump() {
    this.tone(240, 0.15, "sine", 0.06, 480);
  }

  horn(baseHz = 420) {
    if (baseHz > 900) {
      // Bicycle bell
      this.tone(1180, 0.12, "sine", 0.07);
      setTimeout(() => this.tone(1420, 0.14, "sine", 0.05), 80);
    } else {
      this.tone(baseHz, 0.22, "sawtooth", 0.05);
      this.tone(baseHz * 1.25, 0.22, "triangle", 0.04);
    }
  }

  success() {
    this.tone(523, 0.11, "triangle", 0.07);
    setTimeout(() => this.tone(659, 0.12, "triangle", 0.07), 90);
    setTimeout(() => this.tone(784, 0.2, "triangle", 0.07), 180);
  }

  photo() {
    this.tone(920, 0.05, "square", 0.04, 300);
  }

  thunder() {
    this.tone(72, 0.65, "sawtooth", 0.07, 42);
  }

  tickAmbient(dt, inRain = false, district = "") {
    if (this.muted) return;
    this.ambientTimer -= dt;
    if (this.ambientTimer <= 0) {
      this.ambientTimer = inRain ? 2.4 : 3.6 + Math.random() * 2.5;
      if (inRain) {
        // Soft rain patter note
        this.tone(260 + Math.random() * 140, 0.22, "sine", 0.015, 180);
      } else if (district.includes("Park") || district.includes("Village") || district.includes("Forest")) {
        // Bird chirp
        const f = 1400 + Math.random() * 600;
        this.tone(f, 0.08, "sine", 0.02, f * 1.3);
      } else if (district.includes("Market") || district.includes("Neighbourhood")) {
        // Distant cheerful street bell / vendor chime
        this.tone(660 + Math.random() * 180, 0.11, "triangle", 0.016);
      }
    }
  }
}

export const desiAudio = new DesiAudioEngine();
