import { H, soloAudio, W } from "./soloAudio";

/**
 * Rope Candy (Cut the Rope style):
 * Real Verlet rope cutting physics! Swipe/click ropes in sequence to collect 3 stars and feed Buddy!
 */
export function createRopeCandy() {
  const LEVELS = [
    {
      candy: { x: 400, y: 120 },
      ropes: [{ ax: 400, ay: 38, segs: 9 }],
      stars: [{ x: 400, y: 215 }, { x: 400, y: 280 }, { x: 400, y: 340 }],
      buddy: { x: 400, y: 398 },
    },
    {
      candy: { x: 250, y: 140 },
      ropes: [{ ax: 240, ay: 38, segs: 11 }, { ax: 540, ay: 38, segs: 13 }],
      stars: [{ x: 340, y: 225 }, { x: 430, y: 275 }, { x: 480, y: 335 }],
      buddy: { x: 500, y: 398 },
    },
    {
      candy: { x: 540, y: 135 },
      ropes: [{ ax: 560, ay: 40, segs: 11 }, { ax: 310, ay: 45, segs: 13 }],
      stars: [{ x: 455, y: 220 }, { x: 390, y: 290 }, { x: 345, y: 345 }],
      buddy: { x: 335, y: 398 },
    },
    {
      candy: { x: 400, y: 150 },
      ropes: [{ ax: 260, ay: 42, segs: 11 }, { ax: 540, ay: 42, segs: 11 }, { ax: 400, ay: 42, segs: 8 }],
      stars: [{ x: 400, y: 230 }, { x: 340, y: 300 }, { x: 400, y: 350 }],
      buddy: { x: 400, y: 398 },
    },
  ];

  let lvlIdx = 0;
  let totalScore = 0;
  let candy = { x: 400, y: 120, ox: 400, oy: 120 };
  let ropes = [];
  let stars = [];
  let buddy = { x: 400, y: 398 };
  let swiping = false;
  let prevMouse = null;
  let won = false;
  let dead = false;
  let msg = "";

  const loadLevel = (idx) => {
    lvlIdx = idx;
    const spec = LEVELS[idx];
    candy = { x: spec.candy.x, y: spec.candy.y, ox: spec.candy.x, oy: spec.candy.y };
    buddy = { ...spec.buddy };
    stars = spec.stars.map((s) => ({ ...s, got: false }));
    ropes = spec.ropes.map((r) => {
      const pts = [];
      for (let i = 0; i <= r.segs; i++) {
        const t = i / r.segs;
        const x = r.ax + (spec.candy.x - r.ax) * t;
        const y = r.ay + (spec.candy.y - r.ay) * t;
        pts.push({ x, y, ox: x, oy: y });
      }
      const segLen = Math.hypot(spec.candy.x - r.ax, spec.candy.y - r.ay) / r.segs;
      return { pts, segLen, cut: false };
    });
    won = false;
    dead = false;
    msg = "";
  };
  loadLevel(0);

  const segDist = (px, py, x1, y1, x2, y2) => {
    const l2 = (x2 - x1) ** 2 + (y2 - y1) ** 2 || 1;
    const t = Math.max(0, Math.min(1, ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2));
    return Math.hypot(px - (x1 + t * (x2 - x1)), py - (y1 + t * (y2 - y1)));
  };

  const cutAt = (mx, my) => {
    for (const r of ropes) {
      if (r.cut) continue;
      for (let i = 0; i < r.pts.length - 1; i++) {
        if (segDist(mx, my, r.pts[i].x, r.pts[i].y, r.pts[i + 1].x, r.pts[i + 1].y) < 18) {
          r.cut = true;
          soloAudio.cut();
          break;
        }
      }
    }
  };

  return {
    tip: "Click or Swipe Across Ropes to Cut Them · Collect 3 Stars & Drop Candy into Buddy!",
    controls: [
      { label: "✂ Cut Next Rope", onDown: () => { const r = ropes.find((x) => !x.cut); if (r) { r.cut = true; soloAudio.cut(); } } },
    ],
    onPointerDown(x, y) {
      swiping = true;
      prevMouse = { x, y };
      cutAt(x, y);
    },
    onPointerMove(x, y) {
      if (!swiping) return;
      cutAt(x, y);
      prevMouse = { x, y };
    },
    onPointerUp() {
      swiping = false;
      prevMouse = null;
    },
    update(dt) {
      if (dead || won) {
        return { score: totalScore, stat: `Puzzle ${lvlIdx + 1}/${LEVELS.length}`, dead: dead || won, msg };
      }

      const gStep = 640 * dt * dt;
      // Integrate candy
      const vx = (candy.x - candy.ox) * 0.992;
      const vy = (candy.y - candy.oy) * 0.992;
      candy.ox = candy.x;
      candy.oy = candy.y;
      candy.x += vx;
      candy.y += vy + gStep;

      for (const r of ropes) {
        if (r.cut) continue;
        for (let i = 1; i < r.pts.length - 1; i++) {
          const p = r.pts[i];
          const pvx = (p.x - p.ox) * 0.985;
          const pvy = (p.y - p.oy) * 0.985;
          p.ox = p.x;
          p.oy = p.y;
          p.x += pvx;
          p.y += pvy + gStep * 0.7;
        }
      }

      // Satisfy rope constraints iteratively
      for (let iter = 0; iter < 8; iter++) {
        for (const r of ropes) {
          if (r.cut) continue;
          const endIdx = r.pts.length - 1;
          r.pts[endIdx].x = candy.x;
          r.pts[endIdx].y = candy.y;
          for (let i = 0; i < endIdx; i++) {
            const p1 = r.pts[i];
            const p2 = r.pts[i + 1];
            const dx = p2.x - p1.x;
            const dy = p2.y - p1.y;
            const d = Math.hypot(dx, dy) || 1;
            const diff = (d - r.segLen) / d;
            if (i === 0) {
              p2.x -= dx * diff;
              p2.y -= dy * diff;
            } else {
              p1.x += dx * diff * 0.5;
              p1.y += dy * diff * 0.5;
              p2.x -= dx * diff * 0.5;
              p2.y -= dy * diff * 0.5;
            }
          }
          candy.x = r.pts[endIdx].x;
          candy.y = r.pts[endIdx].y;
        }
      }

      for (const s of stars) {
        if (!s.got && Math.hypot(candy.x - s.x, candy.y - s.y) < 30) {
          s.got = true;
          totalScore += 100;
          soloAudio.coin();
        }
      }

      if (Math.hypot(candy.x - buddy.x, candy.y - buddy.y) < 38) {
        won = true;
        totalScore += 200;
        soloAudio.win();
        const gotStars = stars.filter((s) => s.got).length;
        msg = `Yum! Level ${lvlIdx + 1} Cleared (${gotStars}/3 Stars)!`;
      } else if (candy.y > H + 30 || candy.x < -30 || candy.x > W + 30) {
        dead = true;
        soloAudio.hit();
        msg = `Candy Dropped Past Buddy! Try Again`;
      }

      return { score: totalScore, stat: `Puzzle ${lvlIdx + 1}/${LEVELS.length}`, dead: dead || won, msg };
    },
    draw(ctx) {
      ctx.fillStyle = "#fef9c3";
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 14;
      ctx.strokeRect(10, 10, W - 20, H - 20);

      for (const r of ropes) {
        ctx.fillStyle = "#64748b";
        ctx.beginPath();
        ctx.arc(r.pts[0].x, r.pts[0].y, 8, 0, Math.PI * 2);
        ctx.fill();
        if (r.cut) continue;
        ctx.strokeStyle = "#78350f";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(r.pts[0].x, r.pts[0].y);
        for (let i = 1; i < r.pts.length; i++) ctx.lineTo(r.pts[i].x, r.pts[i].y);
        ctx.stroke();
      }

      for (const s of stars) {
        if (s.got) continue;
        ctx.fillStyle = "#facc15";
        ctx.beginPath();
        ctx.arc(s.x, s.y, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#b45309";
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }

      // Cute green buddy waiting below
      ctx.fillStyle = "#22c55e";
      ctx.beginPath();
      ctx.arc(buddy.x, buddy.y, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(buddy.x - 9, buddy.y - 8, 6, 0, Math.PI * 2);
      ctx.arc(buddy.x + 9, buddy.y - 8, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#111827";
      ctx.beginPath();
      ctx.arc(buddy.x, buddy.y + 8, Math.hypot(candy.x - buddy.x, candy.y - buddy.y) < 120 ? 12 : 6, 0, Math.PI);
      ctx.fill();

      // Candy
      ctx.fillStyle = "#ef4444";
      ctx.beginPath();
      ctx.arc(candy.x, candy.y, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 3;
      ctx.stroke();
    },
    reset: () => loadLevel(won ? (lvlIdx + 1) % LEVELS.length : lvlIdx),
  };
}
