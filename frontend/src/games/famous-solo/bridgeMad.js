import { H, soloAudio, W } from "./soloAudio";

/**
 * Bridge Mad (Drive Mad style):
 * Chunky blocky monster-truck driving across wobbling plank bridges, bumps & seesaws!
 */
export function createBridgeMad() {
  let x = 70;
  let y = 260;
  let vx = 0;
  let vy = 0;
  let angle = 0;
  let angVel = 0;
  let stage = 1;
  let planks = [];
  let finishX = 1650;
  let dead = false;
  let won = false;
  let msg = "";
  const keys = {};
  const touch = { gas: false, rev: false };

  const buildStage = (st) => {
    stage = st;
    x = 70;
    y = 260;
    vx = 0;
    vy = 0;
    angle = 0;
    angVel = 0;
    dead = false;
    won = false;
    msg = "";
    finishX = 1450 + st * 250;
    planks = [];
    // Solid start island
    planks.push({ x1: 0, x2: 240, y: 310, kind: "solid", drop: 0 });
    let cx = 240;
    for (let i = 0; i < 6 + st * 2; i++) {
      if (i % 3 === 1) {
        // Collapsing wooden bridge slats
        for (let p = 0; p < 4; p++) {
          planks.push({ x1: cx, x2: cx + 44, y: 310, kind: "bridge", touched: false, drop: 0, timer: 0 });
          cx += 46;
        }
      } else if (i % 3 === 2) {
        // Steep bump hill
        planks.push({ x1: cx, x2: cx + 130, y: 278, kind: "hill", drop: 0 });
        cx += 130;
      } else {
        planks.push({ x1: cx, x2: cx + 140, y: 310, kind: "solid", drop: 0 });
        cx += 140;
      }
      if (st >= 2 && i % 2 === 0) cx += 24; // Small jump gap on higher stages
    }
    planks.push({ x1: cx, x2: cx + 320, y: 310, kind: "solid", drop: 0 });
    finishX = cx + 180;
  };
  buildStage(1);

  const surfaceAt = (wx) => {
    for (const p of planks) {
      if (wx >= p.x1 - 8 && wx <= p.x2 + 8) {
        return { p, y: p.y + p.drop };
      }
    }
    return null;
  };

  return {
    tip: "Right/W/D: Drive Forward · Left/S/A: Reverse & Balance · Cross Bridges Before Planks Drop!",
    controls: [
      { label: "◀ Reverse", onDown: () => { touch.rev = true; }, onUp: () => { touch.rev = false; } },
      { label: "Gas ▶", onDown: () => { touch.gas = true; }, onUp: () => { touch.gas = false; } },
    ],
    onKeyDown(k) { keys[k] = true; },
    onKeyUp(k) { keys[k] = false; },
    update(dt) {
      if (dead || won) {
        return { score: stage * 300 + Math.floor(x / 5), stat: `Stage ${stage}`, dead: dead || won, msg };
      }
      const gas = keys.arrowright || keys.d || keys.arrowup || keys.w || touch.gas;
      const rev = keys.arrowleft || keys.a || keys.arrowdown || keys.s || touch.rev;

      if (gas) vx += 290 * dt;
      else if (rev) vx -= 240 * dt;
      else vx *= Math.pow(0.45, dt);
      vx = Math.max(-180, Math.min(310, vx));
      x += vx * dt;
      if (x < 24) { x = 24; vx = 0; }

      for (const p of planks) {
        if (p.kind === "bridge" && p.touched) {
          p.timer += dt;
          if (p.timer > 0.28) p.drop += 240 * dt;
        }
      }

      const sup = surfaceAt(x);
      vy += 760 * dt;
      y += vy * dt;

      if (sup && y >= sup.y - 22 && y <= sup.y + 18 && vy >= -40) {
        if (sup.p.kind === "bridge") sup.p.touched = true;
        y = sup.y - 22;
        vy = 0;
        const targetAng = sup.p.kind === "hill" ? -0.18 : 0;
        angle += (targetAng - angle) * Math.min(1, 10 * dt);
        if (gas) angle -= 0.08 * dt * 6;
      } else {
        if (gas) angVel -= 3.2 * dt;
        if (rev) angVel += 3.2 * dt;
        angVel *= Math.pow(0.4, dt);
        angle += angVel * dt;
      }

      if (y > H + 40) {
        dead = true;
        soloAudio.hit();
        msg = `Truck Fell into the Canyon on Stage ${stage}!`;
      } else if (Math.abs(angle) > 2.2) {
        dead = true;
        soloAudio.hit();
        msg = `Flipped Upside Down on Stage ${stage}!`;
      } else if (x >= finishX) {
        won = true;
        soloAudio.win();
        msg = `Stage ${stage} Cleared!`;
      }

      return { score: (stage - 1) * 300 + Math.floor(x / 5), stat: `Stage ${stage}`, dead: dead || won, msg };
    },
    draw(ctx) {
      ctx.fillStyle = "#bae6fd";
      ctx.fillRect(0, 0, W, H);
      const camX = Math.max(0, x - 240);

      for (const p of planks) {
        const sx = p.x1 - camX;
        const pw = p.x2 - p.x1;
        const sy = p.y + p.drop;
        if (sx + pw < 0 || sx > W) continue;
        ctx.fillStyle = p.kind === "bridge" ? "#d97706" : p.kind === "hill" ? "#4ade80" : "#64748b";
        ctx.fillRect(sx, sy, pw, p.kind === "bridge" ? 18 : H - sy + 20);
        if (p.kind !== "bridge") {
          ctx.fillStyle = "#22c55e";
          ctx.fillRect(sx, sy, pw, 10);
        }
      }

      // Finish Flag
      const fx = finishX - camX;
      ctx.fillStyle = "#25221f";
      ctx.fillRect(fx, 210, 8, 100);
      ctx.fillStyle = "#ffda57";
      ctx.fillRect(fx - 26, 210, 32, 22);

      // Blocky Monster Truck
      ctx.save();
      ctx.translate(x - camX, y);
      ctx.rotate(angle);
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(-30, -18, 60, 22);
      ctx.fillStyle = "#93c5fd";
      ctx.fillRect(-10, -32, 26, 16);
      ctx.fillStyle = "#111827";
      ctx.beginPath();
      ctx.arc(-20, 10, 13, 0, Math.PI * 2);
      ctx.arc(20, 10, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    },
    reset: () => buildStage(won ? stage + 1 : 1),
  };
}
