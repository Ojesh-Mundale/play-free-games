import { H, soloAudio, W } from "./soloAudio";

/**
 * Crossy Hop (Crossy Road style):
 * Hop across multi-lane highways, bell-warning express trains, and flowing log rivers!
 */
export function createCrossyHop() {
  const CELL = 46;
  const COLS = 15;
  let rows = new Map();
  let pCol = 7;
  let pRow = 0;
  let visX = 7 * CELL;
  let visY = 0;
  let hopTimer = 0;
  let bestRow = 0;
  let dead = false;
  let msg = "";

  const makeRow = (rIdx) => {
    if (rIdx <= 1) return { idx: rIdx, type: "grass", trees: new Set(), items: [] };
    const rnd = Math.random();
    if (rnd < 0.32) {
      const trees = new Set();
      for (let c = 0; c < COLS; c++) {
        if ((c === 0 || c === COLS - 1 || Math.random() < 0.22) && c !== 7) trees.add(c);
      }
      return { idx: rIdx, type: "grass", trees, items: [] };
    }
    if (rnd < 0.68) {
      const dir = Math.random() < 0.5 ? 1 : -1;
      const speed = (75 + Math.random() * 115) * dir;
      const carColor = ["#ef4444", "#3b82f6", "#facc15", "#f97316"][Math.floor(Math.random() * 4)];
      const items = [];
      for (let i = 0; i < 3; i++) {
        items.push({ x: i * 240 + Math.random() * 70, w: Math.random() < 0.35 ? 88 : 54, color: carColor });
      }
      return { idx: rIdx, type: "road", speed, items };
    }
    if (rnd < 0.88) {
      const dir = Math.random() < 0.5 ? 1 : -1;
      const speed = (55 + Math.random() * 50) * dir;
      const items = [];
      for (let i = 0; i < 3; i++) {
        items.push({ x: i * 245 + Math.random() * 40, w: 112 });
      }
      return { idx: rIdx, type: "river", speed, items };
    }
    // Rail track with periodic express train
    return { idx: rIdx, type: "rail", timer: Math.random() * 3.5, trainX: -500, active: false };
  };

  const reset = () => {
    rows = new Map();
    for (let i = -3; i < 20; i++) rows.set(i, makeRow(i));
    pCol = 7;
    pRow = 0;
    visX = 7 * CELL;
    visY = 0;
    hopTimer = 0;
    bestRow = 0;
    dead = false;
    msg = "";
  };
  reset();

  const tryHop = (dc, dr) => {
    if (dead) return;
    const nc = Math.max(0, Math.min(COLS - 1, pCol + dc));
    const nr = Math.max(bestRow - 4, pRow + dr);
    const targetRow = rows.get(nr);
    if (targetRow?.type === "grass" && targetRow.trees.has(nc)) return;
    pCol = nc;
    pRow = nr;
    hopTimer = 0.14;
    if (pRow > bestRow) {
      bestRow = pRow;
      soloAudio.jump();
    }
    for (let k = bestRow + 15; k > bestRow - 6; k--) {
      if (!rows.has(k)) rows.set(k, makeRow(k));
    }
  };

  return {
    tip: "Arrows / WASD: Hop Forward, Back & Sideways · Avoid Cars, Trains & Water!",
    controls: [
      { label: "◀", onDown: () => tryHop(-1, 0) },
      { label: "▲ Hop", onDown: () => tryHop(0, 1) },
      { label: "▼", onDown: () => tryHop(0, -1) },
      { label: "▶", onDown: () => tryHop(1, 0) },
    ],
    onKeyDown(k) {
      if (k === "arrowup" || k === "w" || k === " ") tryHop(0, 1);
      else if (k === "arrowdown" || k === "s") tryHop(0, -1);
      else if (k === "arrowleft" || k === "a") tryHop(-1, 0);
      else if (k === "arrowright" || k === "d") tryHop(1, 0);
    },
    update(dt) {
      if (dead) return { score: bestRow, stat: `Best Row ${bestRow}`, dead, msg };
      if (hopTimer > 0) hopTimer = Math.max(0, hopTimer - dt);

      const totalW = COLS * CELL;
      for (const r of rows.values()) {
        if (r.type === "road" || r.type === "river") {
          for (const it of r.items) {
            it.x += r.speed * dt;
            if (r.speed > 0 && it.x > totalW + 40) it.x = -it.w - 40;
            if (r.speed < 0 && it.x + it.w < -40) it.x = totalW + 40;
          }
        } else if (r.type === "rail") {
          r.timer -= dt;
          if (!r.active && r.timer <= 0) {
            r.active = true;
            r.trainX = -280;
            r.timer = 4.2 + Math.random() * 2.5;
          }
          if (r.active) {
            r.trainX += 680 * dt;
            if (r.trainX > totalW + 140) r.active = false;
          }
        }
      }

      const curRow = rows.get(pRow);
      let ridingLog = false;
      if (curRow?.type === "river") {
        const pxCenter = visX + CELL * 0.5;
        for (const lg of curRow.items) {
          if (pxCenter > lg.x - 4 && pxCenter < lg.x + lg.w + 4) {
            ridingLog = true;
            visX += curRow.speed * dt;
            pCol = Math.round(visX / CELL);
            break;
          }
        }
        if (!ridingLog && hopTimer <= 0) {
          dead = true;
          soloAudio.hit();
          msg = `Splash! Reached row ${bestRow}`;
        }
      } else {
        visX += (pCol * CELL - visX) * Math.min(1, 20 * dt);
      }

      if (curRow?.type === "road") {
        for (const c of curRow.items) {
          if (visX + CELL * 0.72 > c.x && visX + CELL * 0.28 < c.x + c.w) {
            dead = true;
            soloAudio.hit();
            msg = `Traffic Hit! Reached row ${bestRow}`;
          }
        }
      } else if (curRow?.type === "rail" && curRow.active) {
        if (visX + CELL * 0.7 > curRow.trainX && visX + CELL * 0.3 < curRow.trainX + 260) {
          dead = true;
          soloAudio.hit();
          msg = `Express Train! Reached row ${bestRow}`;
        }
      }

      if (visX < -24 || visX > totalW - 18) {
        dead = true;
        soloAudio.hit();
        msg = `Swept off screen at row ${bestRow}`;
      }

      visY += (pRow * CELL - visY) * Math.min(1, 14 * dt);
      return { score: bestRow, stat: `Distance ${bestRow}m`, dead, msg };
    },
    draw(ctx) {
      ctx.fillStyle = "#4ade80";
      ctx.fillRect(0, 0, W, H);
      const xShift = (W - COLS * CELL) / 2;
      const baseScreenY = H - 110 + visY;

      for (let rIdx = Math.floor(bestRow) - 5; rIdx <= Math.floor(bestRow) + 12; rIdx++) {
        const r = rows.get(rIdx);
        if (!r) continue;
        const y = baseScreenY - rIdx * CELL;
        if (y > H + CELL || y < -CELL * 2) continue;

        if (r.type === "grass") {
          ctx.fillStyle = rIdx % 2 === 0 ? "#86efac" : "#4ade80";
          ctx.fillRect(xShift, y, COLS * CELL, CELL);
          for (const tc of r.trees) {
            const tx = xShift + tc * CELL + 8;
            ctx.fillStyle = "#78350f";
            ctx.fillRect(tx + 10, y + 24, 10, 14);
            ctx.fillStyle = "#15803d";
            ctx.fillRect(tx, y + 4, 30, 24);
          }
        } else if (r.type === "road") {
          ctx.fillStyle = "#334155";
          ctx.fillRect(xShift, y, COLS * CELL, CELL);
          ctx.fillStyle = "#94a3b8";
          for (let x = xShift; x < xShift + COLS * CELL; x += 36) ctx.fillRect(x + 8, y + CELL / 2 - 1, 16, 2);
          for (const c of r.items) {
            ctx.fillStyle = c.color;
            ctx.fillRect(xShift + c.x, y + 8, c.w, CELL - 16);
            ctx.fillStyle = "#bae6fd";
            ctx.fillRect(xShift + c.x + 8, y + 12, c.w - 16, CELL - 24);
          }
        } else if (r.type === "river") {
          ctx.fillStyle = "#38bdf8";
          ctx.fillRect(xShift, y, COLS * CELL, CELL);
          for (const lg of r.items) {
            ctx.fillStyle = "#b45309";
            ctx.fillRect(xShift + lg.x, y + 7, lg.w, CELL - 14);
            ctx.fillStyle = "#d97706";
            ctx.fillRect(xShift + lg.x + 4, y + 11, lg.w - 8, CELL - 22);
          }
        } else if (r.type === "rail") {
          ctx.fillStyle = "#475569";
          ctx.fillRect(xShift, y, COLS * CELL, CELL);
          ctx.fillStyle = "#cbd5e1";
          ctx.fillRect(xShift, y + 10, COLS * CELL, 4);
          ctx.fillRect(xShift, y + CELL - 14, COLS * CELL, 4);
          if (r.timer < 0.9 || r.active) {
            ctx.fillStyle = "#ef4444";
            ctx.beginPath();
            ctx.arc(xShift + 18, y + CELL / 2, 8, 0, Math.PI * 2);
            ctx.fill();
          }
          if (r.active) {
            ctx.fillStyle = "#ef4444";
            ctx.fillRect(xShift + r.trainX, y + 6, 260, CELL - 12);
            ctx.fillStyle = "#fef08a";
            ctx.fillRect(xShift + r.trainX + 240, y + 10, 14, CELL - 20);
          }
        }
      }

      // Voxel Chicken Player
      const bounce = Math.sin((hopTimer / 0.14) * Math.PI) * 14;
      const cx = xShift + visX + CELL * 0.2;
      const cy = H - 110 + (visY - pRow * CELL) + 6 - bounce;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(cx, cy, CELL * 0.6, CELL * 0.65);
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(cx + 8, cy - 6, 12, 8);
      ctx.fillStyle = "#f97316";
      ctx.fillRect(cx + 10, cy + 8, 10, 6);
    },
    reset,
  };
}
