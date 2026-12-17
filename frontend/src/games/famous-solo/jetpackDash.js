import { H, soloAudio, W } from "./soloAudio";

/**
 * Jetpack Dash (Jetpack Joyride style):
 * Hold to fire your bullet-stream jetpack upward, dodge rotating zappers & homing missiles, collect coins!
 */
export function createJetpackDash() {
  const FLOOR = 408;
  const CEIL = 42;
  let py = FLOOR - 36;
  let vy = 0;
  let thrust = false;
  let dist = 0;
  let coins = 0;
  let zappers = [];
  let missiles = [];
  let items = [];
  let shells = [];
  let spawnZap = 0.6;
  let spawnMis = 3.5;
  let dead = false;
  let msg = "";

  const reset = () => {
    py = FLOOR - 36;
    vy = 0;
    thrust = false;
    dist = 0;
    coins = 0;
    zappers = [];
    missiles = [];
    items = [];
    shells = [];
    spawnZap = 0.6;
    spawnMis = 3.5;
    dead = false;
    msg = "";
  };

  return {
    tip: "Hold Space / Up / Click to Fire Jetpack! Dodge Electric Zappers & Warning Missiles!",
    controls: [
      {
        label: "🔥 Hold Jetpack",
        onDown: () => { thrust = true; },
        onUp: () => { thrust = false; },
      },
    ],
    onKeyDown(k) {
      if (k === " " || k === "arrowup" || k === "w") thrust = true;
    },
    onKeyUp(k) {
      if (k === " " || k === "arrowup" || k === "w") thrust = false;
    },
    onPointerDown() { thrust = true; },
    onPointerUp() { thrust = false; },
    update(dt) {
      if (dead) return { score: Math.floor(dist) + coins * 5, stat: `🪙 ${coins}`, dead, msg };
      const speed = Math.min(480, 290 + dist * 0.08);
      dist += speed * 0.04 * dt;

      if (thrust) {
        vy -= 1350 * dt;
        if (Math.random() < 0.65) {
          shells.push({ x: 112, y: py + 32, vx: -80 - Math.random() * 80, vy: 280 + Math.random() * 120, life: 0.35 });
          soloAudio.tone(180, 0.04, "sawtooth", 0.03, 90);
        }
      } else {
        vy += 1250 * dt;
      }
      vy = Math.max(-440, Math.min(460, vy));
      py += vy * dt;
      if (py < CEIL) { py = CEIL; vy = 0; }
      if (py > FLOOR - 36) { py = FLOOR - 36; vy = 0; }

      spawnZap -= dt;
      if (spawnZap <= 0) {
        spawnZap = Math.max(0.85, 1.45 - dist * 0.001);
        const zy = CEIL + 45 + Math.random() * (FLOOR - CEIL - 120);
        zappers.push({ x: W + 60, y: zy, len: 90, ang: Math.random() * Math.PI, spin: Math.random() < 0.4 ? 1.8 : 0 });
        const cy = CEIL + 40 + Math.random() * (FLOOR - CEIL - 90);
        for (let c = 0; c < 5; c++) items.push({ x: W + 210 + c * 30, y: cy + Math.sin(c * 0.7) * 24 });
      }

      spawnMis -= dt;
      if (spawnMis <= 0) {
        spawnMis = Math.max(1.8, 3.8 - dist * 0.002);
        missiles.push({ warn: 1.0, x: W + 40, y: py + 18, launched: false });
      }

      // Update zappers
      for (let i = zappers.length - 1; i >= 0; i--) {
        const z = zappers[i];
        z.x -= speed * dt;
        z.ang += z.spin * dt;
        const x1 = z.x - Math.cos(z.ang) * (z.len / 2);
        const y1 = z.y - Math.sin(z.ang) * (z.len / 2);
        const x2 = z.x + Math.cos(z.ang) * (z.len / 2);
        const y2 = z.y + Math.sin(z.ang) * (z.len / 2);
        for (let t = 0; t <= 1; t += 0.25) {
          const sx = x1 + (x2 - x1) * t;
          const sy = y1 + (y2 - y1) * t;
          if (Math.hypot(sx - 124, sy - (py + 18)) < 20) {
            dead = true;
            soloAudio.hit();
            msg = `Zapped! Distance ${Math.floor(dist)}m · ${coins} Coins`;
          }
        }
        if (z.x < -120) zappers.splice(i, 1);
      }

      // Missiles
      for (let i = missiles.length - 1; i >= 0; i--) {
        const m = missiles[i];
        if (!m.launched) {
          m.warn -= dt;
          m.y += (py + 18 - m.y) * Math.min(1, 4 * dt);
          if (m.warn <= 0) {
            m.launched = true;
            soloAudio.cut();
          }
        } else {
          m.x -= speed * 1.9 * dt;
          if (Math.hypot(m.x - 124, m.y - (py + 18)) < 22) {
            dead = true;
            soloAudio.hit();
            msg = `Missile Hit! Distance ${Math.floor(dist)}m`;
          }
        }
        if (m.x < -60) missiles.splice(i, 1);
      }

      for (let i = items.length - 1; i >= 0; i--) {
        const c = items[i];
        c.x -= speed * dt;
        if (Math.hypot(c.x - 124, c.y - (py + 18)) < 25) {
          coins++;
          soloAudio.coin();
          items.splice(i, 1);
        } else if (c.x < -20) items.splice(i, 1);
      }

      for (let i = shells.length - 1; i >= 0; i--) {
        const s = shells[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.life -= dt;
        if (s.life <= 0) shells.splice(i, 1);
      }

      return { score: Math.floor(dist) + coins * 5, stat: `🪙 ${coins} · ${Math.floor(dist)}m`, dead, msg };
    },
    draw(ctx) {
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#334155";
      for (let x = -((dist * 18) % 140); x < W; x += 140) {
        ctx.fillRect(x, CEIL, 6, FLOOR - CEIL);
        ctx.fillRect(x + 28, 120, 74, 52);
      }
      ctx.fillStyle = "#475569";
      ctx.fillRect(0, 0, W, CEIL);
      ctx.fillRect(0, FLOOR, W, H - FLOOR);

      for (const s of shells) {
        ctx.fillStyle = "#facc15";
        ctx.fillRect(s.x, s.y, 4, 8);
      }
      for (const c of items) {
        ctx.fillStyle = "#ffda57";
        ctx.beginPath();
        ctx.arc(c.x, c.y, 8, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const z of zappers) {
        const x1 = z.x - Math.cos(z.ang) * (z.len / 2);
        const y1 = z.y - Math.sin(z.ang) * (z.len / 2);
        const x2 = z.x + Math.cos(z.ang) * (z.len / 2);
        const y2 = z.y + Math.sin(z.ang) * (z.len / 2);
        ctx.strokeStyle = "#facc15";
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.fillStyle = "#ef4444";
        ctx.beginPath();
        ctx.arc(x1, y1, 8, 0, Math.PI * 2);
        ctx.arc(x2, y2, 8, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const m of missiles) {
        if (!m.launched) {
          ctx.fillStyle = "#ef4444";
          ctx.font = "bold 24px Inter, sans-serif";
          ctx.fillText("⚠", W - 38, m.y + 8);
        } else {
          ctx.fillStyle = "#ef4444";
          ctx.fillRect(m.x - 16, m.y - 7, 32, 14);
          ctx.fillStyle = "#ffda57";
          ctx.fillRect(m.x + 14, m.y - 4, 10, 8);
        }
      }

      // Hero + Jetpack
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(102, py + 8, 12, 22);
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(114, py + 4, 22, 30);
      ctx.fillStyle = "#fed7aa";
      ctx.fillRect(116, py - 6, 18, 14);
    },
    reset,
  };
}
