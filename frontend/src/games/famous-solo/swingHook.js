import { H, soloAudio, W } from "./soloAudio";

/**
 * Swing Hook (Stickman Hook style):
 * Grapple onto ceiling pegs, build circular swing momentum, release to soar through finish gates!
 */
export function createSwingHook() {
  let px = 80;
  let py = 210;
  let vx = 180;
  let vy = 0;
  let ropePeg = null;
  let ropeLen = 120;
  let pegs = [];
  let pads = [];
  let finishX = 2200;
  let level = 1;
  let won = false;
  let dead = false;
  let msg = "";
  let holding = false;

  const setup = (lvl) => {
    level = lvl;
    px = 80;
    py = 200;
    vx = 200;
    vy = -60;
    ropePeg = null;
    won = false;
    dead = false;
    msg = "";
    finishX = 2100 + lvl * 350;
    pegs = [];
    pads = [];
    for (let x = 220; x < finishX - 160; x += 225) {
      pegs.push({ x, y: 85 + ((x / 225) % 2) * 35 });
      if ((x / 225) % 2 === 1) {
        pads.push({ x: x + 90, y: H - 28, w: 72 });
      }
    }
  };
  setup(1);

  const attachNearest = () => {
    holding = true;
    if (ropePeg) return;
    let best = null;
    let bestD = 320;
    for (const p of pegs) {
      if (p.x < px - 90) continue;
      const d = Math.hypot(p.x - px, p.y - py);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    if (best) {
      ropePeg = best;
      ropeLen = Math.max(60, Math.min(240, bestD));
      soloAudio.cut();
    }
  };
  const detach = () => {
    holding = false;
    ropePeg = null;
  };

  return {
    tip: "Hold Space / Click to Grapple Nearest Ceiling Peg · Release to Fly Forward!",
    controls: [
      { label: "🪝 Hold to Swing", onDown: attachNearest, onUp: detach },
    ],
    onKeyDown(k) {
      if (k === " " || k === "arrowup" || k === "w") attachNearest();
    },
    onKeyUp(k) {
      if (k === " " || k === "arrowup" || k === "w") detach();
    },
    onPointerDown: attachNearest,
    onPointerUp: detach,
    update(dt) {
      if (dead || won) {
        return { score: (level - 1) * 300 + Math.floor(px / 8), stat: `Stage ${level}`, dead: dead || won, msg };
      }

      vy += 820 * dt;
      px += vx * dt;
      py += vy * dt;

      if (ropePeg) {
        const dx = px - ropePeg.x;
        const dy = py - ropePeg.y;
        const dist = Math.hypot(dx, dy) || 1;
        if (dist > ropeLen) {
          const nx = dx / dist;
          const ny = dy / dist;
          px = ropePeg.x + nx * ropeLen;
          py = ropePeg.y + ny * ropeLen;
          const radVel = vx * nx + vy * ny;
          if (radVel > 0) {
            vx -= radVel * nx;
            vy -= radVel * ny;
          }
          // Subtle swing pump forward
          vx += 95 * dt;
        }
      } else if (holding) {
        attachNearest();
      }

      for (const pd of pads) {
        if (Math.abs(px - pd.x) < pd.w / 2 + 12 && py > pd.y - 20 && vy > 0) {
          vy = -610;
          vx = Math.max(vx, 280);
          soloAudio.jump();
        }
      }

      if (py > H + 50) {
        dead = true;
        soloAudio.hit();
        msg = `Fell Below Arena on Stage ${level}!`;
      } else if (px >= finishX) {
        won = true;
        soloAudio.win();
        msg = `Stage ${level} Cleared!`;
      }

      return { score: (level - 1) * 300 + Math.floor(px / 8), stat: `Stage ${level}`, dead: dead || won, msg };
    },
    draw(ctx) {
      ctx.fillStyle = "#e0f2fe";
      ctx.fillRect(0, 0, W, H);
      const camX = Math.max(0, px - 220);

      for (const pd of pads) {
        ctx.fillStyle = "#ec4899";
        ctx.fillRect(pd.x - pd.w / 2 - camX, pd.y, pd.w, 16);
      }
      for (const p of pegs) {
        ctx.fillStyle = p === ropePeg ? "#facc15" : "#475569";
        ctx.beginPath();
        ctx.arc(p.x - camX, p.y, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#25221f";
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      if (ropePeg) {
        ctx.strokeStyle = "#25221f";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(ropePeg.x - camX, ropePeg.y);
        ctx.lineTo(px - camX, py);
        ctx.stroke();
      }

      // Checkered Finish Line
      ctx.fillStyle = "#22c55e";
      ctx.fillRect(finishX - camX, 0, 12, H);

      // Acro Stickman Ball
      ctx.fillStyle = "#ef4444";
      ctx.beginPath();
      ctx.arc(px - camX, py, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#25221f";
      ctx.lineWidth = 3;
      ctx.stroke();
    },
    reset: () => setup(won ? level + 1 : 1),
  };
}
