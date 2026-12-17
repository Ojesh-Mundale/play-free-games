import { H, soloAudio, W } from "./soloAudio";

/**
 * Moto Stunt X (Moto X3M style):
 * Physics dirtbike stunts with wheelies, 360 air flips (-1s time bonus), ramps, TNT barrels & saws!
 */
export function createMotoStuntX() {
  let dist = 0;
  let speed = 0;
  let by = 260;
  let vy = 0;
  let angle = 0;
  let angVel = 0;
  let airtime = 0;
  let flipAccum = 0;
  let flips = 0;
  let timer = 0;
  let dead = false;
  let won = false;
  let msg = "";
  let level = 1;
  let hazards = [];
  const finishX = 3200;
  const keys = {};
  const touch = { gas: false, brake: false, back: false, fwd: false };

  const terrainY = (x) => {
    const base = 310 + Math.sin(x * 0.0055 * (1 + level * 0.1)) * 45 + Math.cos(x * 0.013) * 26;
    if (x < 160) return 310;
    return base;
  };
  const terrainSlope = (x) => (terrainY(x + 8) - terrainY(x - 8)) / 16;

  const setupLevel = (lvl) => {
    level = lvl;
    dist = 60;
    speed = 0;
    by = terrainY(60) - 20;
    vy = 0;
    angle = 0;
    angVel = 0;
    airtime = 0;
    flipAccum = 0;
    flips = 0;
    timer = 0;
    dead = false;
    won = false;
    msg = "";
    hazards = [];
    for (let x = 580; x < finishX - 240; x += 420) {
      hazards.push({
        x,
        kind: (x / 420) % 2 === 0 ? "tnt" : "saw",
        hit: false,
      });
    }
  };
  setupLevel(1);

  return {
    tip: "Up/W: Gas · Down/S: Brake · Left/Right (A/D): Wheelie & Air Flips · Cross Finish!",
    controls: [
      { label: "⟲ Flip", onDown: () => { touch.back = true; }, onUp: () => { touch.back = false; } },
      { label: "Brake", onDown: () => { touch.brake = true; }, onUp: () => { touch.brake = false; } },
      { label: "Gas ▲", onDown: () => { touch.gas = true; }, onUp: () => { touch.gas = false; } },
      { label: "⟳ Tilt", onDown: () => { touch.fwd = true; }, onUp: () => { touch.fwd = false; } },
    ],
    onKeyDown(k) { keys[k] = true; },
    onKeyUp(k) { keys[k] = false; },
    update(dt) {
      if (dead || won) {
        return {
          score: Math.max(0, Math.floor((dist / 10) + flips * 150 + (won ? 400 : 0))),
          stat: `Lvl ${level} · Flips ${flips} · ${timer.toFixed(1)}s`,
          dead: dead || won,
          msg,
        };
      }
      timer += dt;
      const gas = keys.arrowup || keys.w || touch.gas;
      const brk = keys.arrowdown || keys.s || touch.brake;
      const leanBack = keys.arrowleft || keys.a || touch.back;
      const leanFwd = keys.arrowright || keys.d || touch.fwd;

      if (gas) speed += 280 * dt;
      else if (brk) speed -= 310 * dt;
      else speed *= Math.pow(0.5, dt);
      speed = Math.max(-120, Math.min(430, speed));

      dist += speed * dt;
      if (dist < 20) { dist = 20; speed = 0; }

      const gY = terrainY(dist) - 20;
      const slope = Math.atan(terrainSlope(dist));
      const grounded = by >= gY - 2;

      if (grounded) {
        // Check head-crash upside down on landing
        let normA = ((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        if (normA > Math.PI) normA -= Math.PI * 2;
        if (airtime > 0.25 && Math.abs(normA) > 1.85) {
          dead = true;
          soloAudio.hit();
          msg = `Wiped Out on Landing! Distance ${Math.floor(dist)}m`;
        }
        if (flips > 0 && airtime > 0.2) {
          soloAudio.win();
        }
        by = gY;
        vy = Math.min(0, speed * Math.sin(slope));
        angle += (slope - angle) * Math.min(1, 14 * dt);
        if (leanBack) angVel -= 4.2 * dt;
        if (leanFwd) angVel += 4.2 * dt;
        angVel *= Math.pow(0.05, dt);
        airtime = 0;
        flipAccum = 0;
      } else {
        airtime += dt;
        vy += 680 * dt;
        by += vy * dt;
        if (leanBack) angVel -= 7.2 * dt;
        else if (leanFwd) angVel += 7.2 * dt;
        else angVel *= Math.pow(0.6, dt);
        const da = angVel * dt;
        angle += da;
        flipAccum += Math.abs(da);
        if (flipAccum >= Math.PI * 1.85) {
          flips++;
          flipAccum -= Math.PI * 2;
          soloAudio.coin();
        }
      }

      if (by >= gY) { by = gY; }

      for (const hz of hazards) {
        if (hz.hit) continue;
        const hy = terrainY(hz.x) - 18;
        if (Math.hypot(dist - hz.x, by - hy) < 34) {
          if (hz.kind === "tnt") {
            hz.hit = true;
            vy = -340;
            speed += 140;
            soloAudio.hit();
          } else {
            dead = true;
            soloAudio.hit();
            msg = `Hit Spinning Saw at ${Math.floor(dist)}m!`;
          }
        }
      }

      if (dist >= finishX) {
        won = true;
        soloAudio.win();
        msg = `Stage ${level} Complete in ${timer.toFixed(1)}s! (${flips} Flips)`;
      }

      return {
        score: Math.floor(dist / 10) + flips * 150 + (won ? 400 : 0),
        stat: `Lvl ${level} · Flips ${flips} · ${timer.toFixed(1)}s`,
        dead: dead || won,
        msg,
      };
    },
    draw(ctx) {
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, "#38bdf8");
      sky.addColorStop(1, "#e0f2fe");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      const camX = dist - 220;
      ctx.fillStyle = "#b45309";
      ctx.beginPath();
      ctx.moveTo(0, H);
      for (let sx = 0; sx <= W; sx += 16) {
        ctx.lineTo(sx, terrainY(camX + sx));
      }
      ctx.lineTo(W, H);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "#22c55e";
      ctx.lineWidth = 8;
      ctx.beginPath();
      for (let sx = 0; sx <= W; sx += 16) {
        const y = terrainY(camX + sx);
        if (sx === 0) ctx.moveTo(sx, y);
        else ctx.lineTo(sx, y);
      }
      ctx.stroke();

      // Finish arch
      const fx = finishX - camX;
      if (fx > -40 && fx < W + 60) {
        const fy = terrainY(finishX);
        ctx.fillStyle = "#111827";
        ctx.fillRect(fx - 6, fy - 95, 12, 95);
        ctx.fillStyle = "#ffda57";
        ctx.fillRect(fx - 26, fy - 95, 52, 22);
      }

      for (const hz of hazards) {
        if (hz.hit) continue;
        const sx = hz.x - camX;
        const sy = terrainY(hz.x) - 16;
        if (hz.kind === "tnt") {
          ctx.fillStyle = "#ef4444";
          ctx.fillRect(sx - 13, sy - 13, 26, 26);
          ctx.fillStyle = "#fff";
          ctx.font = "bold 10px Inter, sans-serif";
          ctx.fillText("TNT", sx - 10, sy + 4);
        } else {
          ctx.fillStyle = "#cbd5e1";
          ctx.beginPath();
          ctx.arc(sx, sy, 16, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#ef4444";
          ctx.lineWidth = 3;
          ctx.stroke();
        }
      }

      // Dirtbike & Rider
      ctx.save();
      ctx.translate(dist - camX, by);
      ctx.rotate(angle);
      ctx.fillStyle = "#111827";
      ctx.beginPath();
      ctx.arc(-18, 12, 11, 0, Math.PI * 2);
      ctx.arc(18, 12, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(-18, -4, 38, 10);
      ctx.fillStyle = "#f97316";
      ctx.fillRect(-6, -24, 14, 18);
      ctx.fillStyle = "#f8fafc";
      ctx.beginPath();
      ctx.arc(4, -29, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    },
    reset: () => setupLevel(won ? Math.min(3, level + 1) : 1),
  };
}
