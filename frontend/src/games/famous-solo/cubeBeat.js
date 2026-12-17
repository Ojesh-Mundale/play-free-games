import { H, soloAudio, W } from "./soloAudio";

/**
 * Cube Beat (Geometry Dash style):
 * Rhythm-locked geometric cube & rocket-portal obstacle course with crisp square-jump physics!
 */
export function createCubeBeat() {
  const GROUND_Y = 365;
  let py = GROUND_Y - 34;
  let vy = 0;
  let rot = 0;
  let dist = 0;
  let attempt = 1;
  let shipMode = false;
  let holding = false;
  let obstacles = [];
  let nextSpawnX = 520;
  let dead = false;
  let msg = "";

  const reset = (keepAttempt = false) => {
    py = GROUND_Y - 34;
    vy = 0;
    rot = 0;
    dist = 0;
    if (!keepAttempt) attempt = 1;
    shipMode = false;
    holding = false;
    obstacles = [];
    nextSpawnX = 480;
    dead = false;
    msg = "";
  };

  const populate = () => {
    while (nextSpawnX < dist + W + 400) {
      const idx = Math.floor(nextSpawnX / 240);
      if (idx > 0 && idx % 14 === 0) {
        obstacles.push({ kind: "portal", x: nextSpawnX, y: GROUND_Y - 120, h: 120 });
      } else {
        const r = Math.random();
        if (r < 0.4) {
          obstacles.push({ kind: "spike", x: nextSpawnX, y: GROUND_Y, w: 30, h: 34 });
          if (Math.random() < 0.45) obstacles.push({ kind: "spike", x: nextSpawnX + 32, y: GROUND_Y, w: 30, h: 34 });
        } else if (r < 0.75) {
          obstacles.push({ kind: "block", x: nextSpawnX, y: GROUND_Y - 40, w: 40, h: 40 });
          obstacles.push({ kind: "spike", x: nextSpawnX + 95, y: GROUND_Y, w: 30, h: 34 });
        } else {
          obstacles.push({ kind: "ceilingSpike", x: nextSpawnX, y: 120, w: 32, h: 38 });
          obstacles.push({ kind: "spike", x: nextSpawnX + 20, y: GROUND_Y, w: 30, h: 34 });
        }
      }
      nextSpawnX += 210 + Math.random() * 110;
    }
  };

  return {
    tip: "Hold Space / Click / Up to Jump (or Fly in Ship Portals!)",
    controls: [
      {
        label: "Hold: Jump / Fly",
        onDown: () => { holding = true; },
        onUp: () => { holding = false; },
      },
    ],
    onKeyDown(k) {
      if (k === " " || k === "arrowup" || k === "w") holding = true;
    },
    onKeyUp(k) {
      if (k === " " || k === "arrowup" || k === "w") holding = false;
    },
    onPointerDown() { holding = true; },
    onPointerUp() { holding = false; },
    update(dt) {
      if (dead) return { score: Math.floor(dist * 0.1), stat: `Attempt #${attempt}`, dead, msg };
      const sp = 365;
      dist += sp * dt;
      populate();

      if (shipMode) {
        vy += (holding ? -980 : 780) * dt;
        vy = Math.max(-340, Math.min(340, vy));
        py = Math.max(40, Math.min(GROUND_Y - 34, py + vy * dt));
        rot = vy * 0.0014;
      } else {
        vy += 1780 * dt;
        py += vy * dt;
        let onSolid = false;

        if (py >= GROUND_Y - 34) {
          py = GROUND_Y - 34;
          vy = 0;
          onSolid = true;
        }
        // Check block tops
        const pxWorld = dist + 140;
        for (const o of obstacles) {
          if (o.kind === "block" && pxWorld + 30 > o.x && pxWorld < o.x + o.w) {
            if (py + 34 <= o.y + 14 && vy >= 0) {
              py = o.y - 34;
              vy = 0;
              onSolid = true;
            } else if (py + 30 > o.y + 8) {
              dead = true;
              soloAudio.hit();
              attempt++;
              msg = `Crashed! Score ${Math.floor(dist * 0.1)}`;
            }
          }
        }
        if (onSolid) {
          rot = Math.round(rot / (Math.PI / 2)) * (Math.PI / 2);
          if (holding) {
            vy = -610;
            soloAudio.jump();
          }
        } else {
          rot += 6.2 * dt;
        }
      }

      const pxW = dist + 140;
      for (const o of obstacles) {
        if (o.kind === "portal" && !o.used && Math.abs(pxW - o.x) < 22) {
          o.used = true;
          shipMode = !shipMode;
          soloAudio.win();
        } else if (o.kind === "spike" && pxW + 24 > o.x + 6 && pxW + 8 < o.x + o.w - 6 && py + 32 > o.y - o.h + 8) {
          dead = true;
          soloAudio.hit();
          attempt++;
          msg = `Spiked! Score ${Math.floor(dist * 0.1)}`;
        } else if (o.kind === "ceilingSpike" && shipMode && pxW + 24 > o.x + 6 && pxW + 8 < o.x + o.w - 6 && py < o.y + o.h) {
          dead = true;
          soloAudio.hit();
          attempt++;
          msg = `Hit Roof Spike! Score ${Math.floor(dist * 0.1)}`;
        }
      }
      obstacles = obstacles.filter((o) => o.x > dist - 120);

      return {
        score: Math.floor(dist * 0.1),
        stat: `Attempt #${attempt} · ${shipMode ? "🚀 Ship" : "🟦 Cube"}`,
        dead,
        msg,
      };
    },
    draw(ctx) {
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, shipMode ? "#3b0764" : "#0f172a");
      grad.addColorStop(1, shipMode ? "#1e1b4b" : "#1d4ed8");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Floor grid
      ctx.fillStyle = "#020617";
      ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, GROUND_Y);
      ctx.lineTo(W, GROUND_Y);
      ctx.stroke();

      for (const o of obstacles) {
        const sx = o.x - dist;
        if (o.kind === "spike") {
          ctx.fillStyle = "#ef4444";
          ctx.beginPath();
          ctx.moveTo(sx, o.y);
          ctx.lineTo(sx + o.w / 2, o.y - o.h);
          ctx.lineTo(sx + o.w, o.y);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 2;
          ctx.stroke();
        } else if (o.kind === "ceilingSpike") {
          ctx.fillStyle = "#f43f5e";
          ctx.beginPath();
          ctx.moveTo(sx, o.y);
          ctx.lineTo(sx + o.w / 2, o.y + o.h);
          ctx.lineTo(sx + o.w, o.y);
          ctx.closePath();
          ctx.fill();
        } else if (o.kind === "block") {
          ctx.fillStyle = "#1e293b";
          ctx.fillRect(sx, o.y, o.w, o.h);
          ctx.strokeStyle = "#38bdf8";
          ctx.lineWidth = 2;
          ctx.strokeRect(sx, o.y, o.w, o.h);
        } else if (o.kind === "portal") {
          ctx.strokeStyle = "#ec4899";
          ctx.lineWidth = 6;
          ctx.strokeRect(sx - 10, o.y, 20, o.h);
        }
      }

      // Rotating Neon Cube / Ship
      ctx.save();
      ctx.translate(157, py + 17);
      ctx.rotate(rot);
      ctx.fillStyle = "#a3e635";
      ctx.fillRect(-17, -17, 34, 34);
      ctx.strokeStyle = "#111827";
      ctx.lineWidth = 3;
      ctx.strokeRect(-17, -17, 34, 34);
      ctx.fillStyle = "#111827";
      ctx.fillRect(-9, -7, 6, 6);
      ctx.fillRect(3, -7, 6, 6);
      ctx.fillRect(-8, 5, 16, 4);
      ctx.restore();
    },
    reset: () => reset(true),
  };
}
