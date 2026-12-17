import { H, soloAudio, W } from "./soloAudio";

/**
 * Metro Surfer (Subway Surfers style):
 * 3-lane train corridor with oncoming metro trains, walkable train roofs, coins, magnet & jetpack!
 */
export function createMetroSurfer() {
  let lane = 1;
  let visLane = 1;
  let yOff = 0; // height above ground
  let vy = 0;
  let slideTimer = 0;
  let jetpackTimer = 0;
  let magnetTimer = 0;
  let hoverboardTimer = 0;
  let shield = false;
  let dist = 0;
  let coins = 0;
  let speed = 1.0;
  let entities = [];
  let spawnTimer = 0;
  let dead = false;
  let msg = "";

  const reset = () => {
    lane = 1;
    visLane = 1;
    yOff = 0;
    vy = 0;
    slideTimer = 0;
    jetpackTimer = 0;
    magnetTimer = 0;
    hoverboardTimer = 0;
    shield = false;
    dist = 0;
    coins = 0;
    speed = 1.0;
    entities = [];
    spawnTimer = 0.25;
    dead = false;
    msg = "";
  };

  const laneXAt = (l, z) => W / 2 + (l - 1) * (58 + (1 - z) * 165);

  const jump = () => {
    if (dead || jetpackTimer > 0) return;
    if (vy === 0) {
      vy = 480;
      slideTimer = 0;
      soloAudio.jump();
    }
  };
  const slide = () => {
    if (dead) return;
    if (yOff > 5) vy = -580;
    slideTimer = 0.65;
  };
  const board = () => {
    if (dead || shield) return;
    shield = true;
    hoverboardTimer = 12;
    soloAudio.coin();
  };

  return {
    tip: "Arrows / A,D: Lanes · Space/Up: Jump onto Trains · Down/S: Roll · B: Hoverboard Shield",
    controls: [
      { label: "◀ Left", onDown: () => !dead && (lane = Math.max(0, lane - 1)) },
      { label: "▲ Jump", onDown: jump },
      { label: "▼ Roll", onDown: slide },
      { label: "Hoverboard", onDown: board },
      { label: "Right ▶", onDown: () => !dead && (lane = Math.min(2, lane + 1)) },
    ],
    onKeyDown(k) {
      if (k === "arrowleft" || k === "a") lane = Math.max(0, lane - 1);
      else if (k === "arrowright" || k === "d") lane = Math.min(2, lane + 1);
      else if (k === "arrowup" || k === "w" || k === " ") jump();
      else if (k === "arrowdown" || k === "s") slide();
      else if (k === "b") board();
    },
    update(dt) {
      if (dead) return { score: Math.floor(dist) + coins * 10, stat: `Coins ${coins}`, dead, msg };
      speed = Math.min(2.35, 1.0 + dist * 0.00075);
      dist += dt * 16 * speed;
      visLane += (lane - visLane) * Math.min(1, 14 * dt);
      if (slideTimer > 0) slideTimer -= dt;
      if (jetpackTimer > 0) jetpackTimer -= dt;
      if (magnetTimer > 0) magnetTimer -= dt;
      if (hoverboardTimer > 0) {
        hoverboardTimer -= dt;
        if (hoverboardTimer <= 0) shield = false;
      }

      // Check if standing on a train roof beneath player
      let floorY = 0;
      for (const e of entities) {
        if ((e.kind === "train" || e.kind === "rampTrain") && Math.abs(e.z - 0.88) < 0.09 && Math.abs(e.lane - visLane) < 0.45) {
          if (yOff >= 48 || (e.kind === "rampTrain" && e.z > 0.8)) {
            floorY = 58;
          }
        }
      }

      if (jetpackTimer > 0) {
        yOff += (115 - yOff) * Math.min(1, 8 * dt);
        vy = 0;
      } else {
        vy -= 1320 * dt;
        yOff += vy * dt;
        if (yOff <= floorY) {
          yOff = floorY;
          vy = 0;
        }
      }

      spawnTimer -= dt * speed;
      if (spawnTimer <= 0) {
        spawnTimer = 0.72;
        const r = Math.random();
        const ln = Math.floor(Math.random() * 3);
        if (r < 0.28) {
          entities.push({ kind: "train", lane: ln, z: 0.02, sp: 0.42 });
          entities.push({ kind: "coin", lane: ln, z: 0.02, y: 74 });
        } else if (r < 0.48) {
          entities.push({ kind: "rampTrain", lane: ln, z: 0.02, sp: 0.28 });
          entities.push({ kind: "coin", lane: ln, z: 0.02, y: 74 });
        } else if (r < 0.7) {
          entities.push({ kind: Math.random() < 0.5 ? "barrier" : "highBarrier", lane: ln, z: 0.02, sp: 0.28 });
        } else {
          for (let c = 0; c < 3; c++) {
            entities.push({ kind: "coin", lane: ln, z: 0.02 - c * 0.04, y: jetpackTimer > 0 ? 115 : 18 });
          }
          if (Math.random() < 0.25) {
            entities.push({ kind: Math.random() < 0.5 ? "jetpack" : "magnet", lane: (ln + 1) % 3, z: 0.02, y: 22 });
          }
        }
      }

      for (let i = entities.length - 1; i >= 0; i--) {
        const e = entities[i];
        e.z += dt * (e.sp || 0.28) * speed;

        if (magnetTimer > 0 && e.kind === "coin" && e.z > 0.55) {
          e.lane += (visLane - e.lane) * Math.min(1, 10 * dt);
        }

        if (e.z > 0.83 && e.z < 0.93 && Math.abs(e.lane - visLane) < 0.42) {
          if (e.kind === "coin" && Math.abs((e.y || 18) - (yOff + 18)) < 38) {
            coins++;
            soloAudio.coin();
            entities.splice(i, 1);
            continue;
          }
          if (e.kind === "jetpack" && yOff < 45) {
            jetpackTimer = 6.5;
            soloAudio.win();
            entities.splice(i, 1);
            continue;
          }
          if (e.kind === "magnet" && yOff < 45) {
            magnetTimer = 9.0;
            soloAudio.coin();
            entities.splice(i, 1);
            continue;
          }
          if ((e.kind === "barrier" && yOff < 28) || (e.kind === "highBarrier" && slideTimer <= 0 && yOff < 25) || (e.kind === "train" && yOff < 45)) {
            if (shield) {
              shield = false;
              hoverboardTimer = 0;
              soloAudio.cut();
              entities.splice(i, 1);
              continue;
            }
            dead = true;
            soloAudio.hit();
            msg = `Busted! Ran ${Math.floor(dist)}m & grabbed ${coins} coins`;
          }
        }
        if (e.z > 1.15) entities.splice(i, 1);
      }

      return {
        score: Math.floor(dist) + coins * 10,
        stat: `🪙 ${coins}${jetpackTimer > 0 ? " · 🚀 JETPACK" : ""}${shield ? " · 🛹 BOARD" : ""}`,
        dead,
        msg,
      };
    },
    draw(ctx) {
      // Sky + station arches
      const sky = ctx.createLinearGradient(0, 0, 0, 140);
      sky.addColorStop(0, "#0284c7");
      sky.addColorStop(1, "#bae6fd");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, 140);

      // Rail bed
      ctx.fillStyle = "#334155";
      ctx.beginPath();
      ctx.moveTo(W / 2 - 90, 125);
      ctx.lineTo(W / 2 + 90, 125);
      ctx.lineTo(W, H);
      ctx.lineTo(0, H);
      ctx.closePath();
      ctx.fill();

      // 3 pairs of rails
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 3;
      for (const l of [0, 1, 2]) {
        for (const rOff of [-16, 16]) {
          ctx.beginPath();
          ctx.moveTo(laneXAt(l, 0) + rOff * 0.25, 125);
          ctx.lineTo(laneXAt(l, 1) + rOff * 1.4, H);
          ctx.stroke();
        }
      }

      // Draw entities back-to-front
      const sorted = [...entities].sort((a, b) => a.z - b.z);
      for (const e of sorted) {
        if (e.z < 0) continue;
        const sc = 0.25 + e.z * 0.95;
        const x = laneXAt(e.lane, e.z);
        const yBase = 125 + e.z * (H - 125);

        if (e.kind === "train" || e.kind === "rampTrain") {
          const tw = 88 * sc;
          const th = 72 * sc;
          ctx.fillStyle = e.kind === "train" ? "#eab308" : "#2563eb";
          ctx.fillRect(x - tw / 2, yBase - th, tw, th);
          ctx.fillStyle = "#0f172a";
          ctx.fillRect(x - tw * 0.36, yBase - th * 0.78, tw * 0.72, th * 0.32);
          ctx.fillStyle = "#fef08a";
          ctx.beginPath();
          ctx.arc(x - tw * 0.25, yBase - th * 0.22, 5 * sc, 0, Math.PI * 2);
          ctx.arc(x + tw * 0.25, yBase - th * 0.22, 5 * sc, 0, Math.PI * 2);
          ctx.fill();
        } else if (e.kind === "barrier" || e.kind === "highBarrier") {
          const bw = 82 * sc;
          const bh = 28 * sc;
          const lift = e.kind === "highBarrier" ? 32 * sc : 0;
          ctx.fillStyle = "#ef4444";
          ctx.fillRect(x - bw / 2, yBase - bh - lift, bw, bh);
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(x - bw / 2, yBase - bh * 0.6 - lift, bw, bh * 0.25);
        } else if (e.kind === "coin") {
          ctx.fillStyle = "#ffda57";
          ctx.beginPath();
          ctx.arc(x, yBase - (e.y || 18) * sc, 11 * sc, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#b45309";
          ctx.lineWidth = 2;
          ctx.stroke();
        } else if (e.kind === "jetpack" || e.kind === "magnet") {
          ctx.fillStyle = e.kind === "jetpack" ? "#f97316" : "#ec4899";
          ctx.fillRect(x - 14 * sc, yBase - 32 * sc, 28 * sc, 28 * sc);
        }
      }

      // Surfer Character
      const px = laneXAt(visLane, 0.88);
      const py = 125 + 0.88 * (H - 125) - yOff * 0.95;
      if (shield) {
        ctx.fillStyle = "#22c55e";
        ctx.fillRect(px - 28, py - 4, 56, 10);
      }
      if (jetpackTimer > 0) {
        ctx.fillStyle = "#f97316";
        ctx.beginPath();
        ctx.arc(px - 10, py - 10, 8, 0, Math.PI * 2);
        ctx.arc(px + 10, py - 10, 8, 0, Math.PI * 2);
        ctx.fill();
      }
      const chH = slideTimer > 0 ? 22 : 44;
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(px - 14, py - chH, 28, chH);
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(px - 16, py - chH - 16, 32, 16);
    },
    reset,
  };
}
