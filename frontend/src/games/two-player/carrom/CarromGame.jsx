import React, { useEffect, useRef, useState } from "react";
import { sfx2p } from "../shared/sfx";

const SIZE = 560;
const BOARD_PAD = 42;
const PLAY = SIZE - BOARD_PAD * 2;
const POCKETS = [
  [BOARD_PAD + 20, BOARD_PAD + 20],
  [SIZE - BOARD_PAD - 20, BOARD_PAD + 20],
  [BOARD_PAD + 20, SIZE - BOARD_PAD - 20],
  [SIZE - BOARD_PAD - 20, SIZE - BOARD_PAD - 20],
];

function createCarromCoins() {
  const cx = SIZE / 2;
  const cy = SIZE / 2;
  const coins = [{ id: "queen", kind: "queen", x: cx, y: cy, vx: 0, vy: 0, r: 12, color: "#ef4444" }];
  // Inner ring of 6 + outer ring of 12 alternating white (P1) & black (P2)
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const kind = i % 2 === 0 ? "w" : "b";
    coins.push({
      id: `i-${i}`,
      kind,
      x: cx + Math.cos(a) * 26,
      y: cy + Math.sin(a) * 26,
      vx: 0,
      vy: 0,
      r: 12,
      color: kind === "w" ? "#fff8e7" : "#25221f",
    });
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    const kind = i % 2 === 0 ? "w" : "b";
    coins.push({
      id: `o-${i}`,
      kind,
      x: cx + Math.cos(a) * 51,
      y: cy + Math.sin(a) * 51,
      vx: 0,
      vy: 0,
      r: 12,
      color: kind === "w" ? "#fff8e7" : "#25221f",
    });
  }
  return coins;
}

export default function CarromGame({ onMatchEnd, onRematch }) {
  const cvRef = useRef(null);
  const [hud, setHud] = useState({
    turn: 1,
    p1Score: 0,
    p2Score: 0,
    queenOwner: 0,
    queenPending: false,
    msg: "P1 (White): Position striker & drag back to shoot!",
    winner: null,
  });
  const [strikerX, setStrikerX] = useState(SIZE / 2);

  const simRef = useRef({
    coins: createCarromCoins(),
    striker: { x: SIZE / 2, y: SIZE - BOARD_PAD - 64, vx: 0, vy: 0, r: 16, active: false, pocketed: false },
    turn: 1,
    p1Score: 0,
    p2Score: 0,
    queenOwner: 0, // 0=on board, 1=P1 covered, 2=P2 covered
    queenPendingFor: 0, // player who pocketed queen & must cover it
    moving: false,
    aiming: false,
    aimPt: { x: SIZE / 2, y: SIZE / 2 },
    pocketedThisShot: [],
    winner: null,
  });

  useEffect(() => {
    const s = simRef.current;
    const baselineY = (t) => (t === 1 ? SIZE - BOARD_PAD - 64 : BOARD_PAD + 64);
    if (!s.moving && !s.winner) {
      s.striker.x = Math.max(BOARD_PAD + 76, Math.min(SIZE - BOARD_PAD - 76, strikerX));
      s.striker.y = baselineY(s.turn);
    }
  }, [strikerX]);

  useEffect(() => {
    let raf = 0;
    const baselineY = (t) => (t === 1 ? SIZE - BOARD_PAD - 64 : BOARD_PAD + 64);

    const resolveShot = (s) => {
      const pocketed = s.pocketedThisShot;
      const pKind = s.turn === 1 ? "w" : "b";
      const oppKind = s.turn === 1 ? "b" : "w";
      const foul = s.striker.pocketed;
      let keepTurn = false;
      let msg = "";

      const ownPocketed = pocketed.filter((c) => c.kind === pKind);
      const oppPocketed = pocketed.filter((c) => c.kind === oppKind);
      const queenPocketed = pocketed.some((c) => c.kind === "queen");

      if (foul) {
        sfx2p.foul();
        // Return 1 pocketed own coin or reset pending queen
        if (s.queenPendingFor === s.turn) {
          s.coins.push({ id: "queen", kind: "queen", x: SIZE / 2, y: SIZE / 2, vx: 0, vy: 0, r: 12, color: "#ef4444" });
          s.queenPendingFor = 0;
        }
        if (s.turn === 1 && s.p1Score > 0) {
          s.p1Score -= 1;
          s.coins.push({ id: `ret-${Date.now()}`, kind: "w", x: SIZE / 2 + 10, y: SIZE / 2, vx: 0, vy: 0, r: 12, color: "#fff8e7" });
        } else if (s.turn === 2 && s.p2Score > 0) {
          s.p2Score -= 1;
          s.coins.push({ id: `ret-${Date.now()}`, kind: "b", x: SIZE / 2 + 10, y: SIZE / 2, vx: 0, vy: 0, r: 12, color: "#25221f" });
        }
        msg = `Foul! P${s.turn} pocketed striker.`;
      } else {
        s.p1Score += s.turn === 1 ? ownPocketed.length : oppPocketed.length;
        s.p2Score += s.turn === 2 ? ownPocketed.length : oppPocketed.length;

        if (s.queenPendingFor === s.turn) {
          if (ownPocketed.length > 0) {
            s.queenOwner = s.turn;
            if (s.turn === 1) s.p1Score += 3;
            else s.p2Score += 3;
            s.queenPendingFor = 0;
            msg = `P${s.turn} covered the Queen (+3)!`;
          } else {
            // Queen returns to center
            s.coins.push({ id: "queen", kind: "queen", x: SIZE / 2, y: SIZE / 2, vx: 0, vy: 0, r: 12, color: "#ef4444" });
            s.queenPendingFor = 0;
            msg = "Queen not covered — returned to center!";
          }
        }
        if (queenPocketed) {
          if (ownPocketed.length > 0) {
            s.queenOwner = s.turn;
            if (s.turn === 1) s.p1Score += 3;
            else s.p2Score += 3;
            msg = `P${s.turn} pocketed & covered Queen (+3)!`;
          } else {
            s.queenPendingFor = s.turn;
            keepTurn = true;
            msg = `P${s.turn} pocketed Queen! Pocket a coin now to cover!`;
          }
        }
        if (ownPocketed.length > 0) {
          keepTurn = true;
          if (!msg) msg = `Nice shot! P${s.turn} continues.`;
        }
      }

      const wLeft = s.coins.some((c) => c.kind === "w");
      const bLeft = s.coins.some((c) => c.kind === "b");
      if (!wLeft || !bLeft) {
        s.winner = s.p1Score >= s.p2Score ? 1 : 2;
        sfx2p.win();
        onMatchEnd?.(s.winner);
        msg = `Player ${s.winner} Wins (${s.p1Score} - ${s.p2Score})!`;
      } else {
        if (!keepTurn || foul) s.turn = s.turn === 1 ? 2 : 1;
        if (!msg) msg = `P${s.turn} (${s.turn === 1 ? "White" : "Black"}): Aim & shoot!`;
      }

      s.striker.pocketed = false;
      s.striker.active = false;
      s.striker.vx = 0;
      s.striker.vy = 0;
      s.striker.x = SIZE / 2;
      s.striker.y = baselineY(s.turn);
      s.pocketedThisShot = [];
      setStrikerX(SIZE / 2);

      setHud({
        turn: s.turn,
        p1Score: s.p1Score,
        p2Score: s.p2Score,
        queenOwner: s.queenOwner,
        queenPending: s.queenPendingFor > 0,
        msg,
        winner: s.winner,
      });
    };

    const tick = () => {
      const s = simRef.current;
      const cv = cvRef.current;
      const ctx = cv?.getContext("2d");
      if (ctx) {
        if (s.moving) {
          const all = s.striker.pocketed ? [...s.coins] : [...s.coins, s.striker];
          const subSteps = 3;
          for (let step = 0; step < subSteps; step++) {
            for (const d of all) {
              d.x += d.vx / subSteps;
              d.y += d.vy / subSteps;
              d.vx *= 0.992;
              d.vy *= 0.992;

              const minB = BOARD_PAD + d.r;
              const maxB = SIZE - BOARD_PAD - d.r;
              if (d.x < minB) { d.x = minB; d.vx = Math.abs(d.vx) * 0.85; sfx2p.clack(); }
              if (d.x > maxB) { d.x = maxB; d.vx = -Math.abs(d.vx) * 0.85; sfx2p.clack(); }
              if (d.y < minB) { d.y = minB; d.vy = Math.abs(d.vy) * 0.85; sfx2p.clack(); }
              if (d.y > maxB) { d.y = maxB; d.vy = -Math.abs(d.vy) * 0.85; sfx2p.clack(); }
            }

            // Disc-to-disc elastic collisions
            for (let i = 0; i < all.length; i++) {
              for (let j = i + 1; j < all.length; j++) {
                const a = all[i];
                const b = all[j];
                const dx = b.x - a.x;
                const dy = b.y - a.y;
                const dist = Math.hypot(dx, dy);
                const minD = a.r + b.r;
                if (dist > 0 && dist < minD) {
                  const nx = dx / dist;
                  const ny = dy / dist;
                  const overlap = (minD - dist) * 0.5;
                  a.x -= nx * overlap;
                  a.y -= ny * overlap;
                  b.x += nx * overlap;
                  b.y += ny * overlap;
                  const dvx = a.vx - b.vx;
                  const dvy = a.vy - b.vy;
                  const vn = dvx * nx + dvy * ny;
                  if (vn > 0) {
                    const impulse = vn * 0.92;
                    a.vx -= impulse * nx;
                    a.vy -= impulse * ny;
                    b.vx += impulse * nx;
                    b.vy += impulse * ny;
                    sfx2p.hit();
                  }
                }
              }
            }
          }

          // Pocket checks
          s.coins = s.coins.filter((c) => {
            const hit = POCKETS.some(([px, py]) => Math.hypot(c.x - px, c.y - py) < 22);
            if (hit) {
              s.pocketedThisShot.push(c);
              sfx2p.score();
              return false;
            }
            return true;
          });
          if (!s.striker.pocketed && POCKETS.some(([px, py]) => Math.hypot(s.striker.x - px, s.striker.y - py) < 22)) {
            s.striker.pocketed = true;
            s.striker.vx = 0;
            s.striker.vy = 0;
          }

          const stillMoving = all.some((d) => Math.hypot(d.vx, d.vy) > 0.14);
          if (!stillMoving) {
            for (const d of all) { d.vx = 0; d.vy = 0; }
            s.moving = false;
            resolveShot(s);
          }
        }

        // Draw wooden Carrom board
        ctx.fillStyle = "#7c421d";
        ctx.fillRect(0, 0, SIZE, SIZE);
        ctx.strokeStyle = "#25221f";
        ctx.lineWidth = 4;
        ctx.strokeRect(2, 2, SIZE - 4, SIZE - 4);

        // Playing surface
        ctx.fillStyle = "#f9e3be";
        ctx.fillRect(BOARD_PAD, BOARD_PAD, PLAY, PLAY);
        ctx.strokeRect(BOARD_PAD, BOARD_PAD, PLAY, PLAY);

        // Center rose circle & baselines
        ctx.strokeStyle = "#b91c1c";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(SIZE / 2, SIZE / 2, 62, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(SIZE / 2, SIZE / 2, 16, 0, Math.PI * 2);
        ctx.stroke();

        // Top & bottom striker lines
        for (const by of [BOARD_PAD + 64, SIZE - BOARD_PAD - 64]) {
          ctx.strokeStyle = "#25221f";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(BOARD_PAD + 70, by - 12);
          ctx.lineTo(SIZE - BOARD_PAD - 70, by - 12);
          ctx.moveTo(BOARD_PAD + 70, by + 12);
          ctx.lineTo(SIZE - BOARD_PAD - 70, by + 12);
          ctx.stroke();
          ctx.fillStyle = "#ef4444";
          for (const bx of [BOARD_PAD + 70, SIZE - BOARD_PAD - 70]) {
            ctx.beginPath();
            ctx.arc(bx, by, 10, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
        }

        // Corner pockets
        for (const [px, py] of POCKETS) {
          ctx.fillStyle = "#1c1917";
          ctx.beginPath();
          ctx.arc(px, py, 20, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#25221f";
          ctx.stroke();
        }

        // Coins
        for (const c of s.coins) {
          ctx.fillStyle = c.color;
          ctx.strokeStyle = c.kind === "b" ? "#ffda57" : "#25221f";
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(c.x, c.y, c.r * 0.55, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Striker & aim sling line
        if (!s.striker.pocketed) {
          if (s.aiming) {
            const dx = s.striker.x - s.aimPt.x;
            const dy = s.striker.y - s.aimPt.y;
            const len = Math.min(130, Math.hypot(dx, dy));
            const ang = Math.atan2(dy, dx);
            ctx.strokeStyle = "#3b82f6";
            ctx.lineWidth = 4;
            ctx.setLineDash([7, 5]);
            ctx.beginPath();
            ctx.moveTo(s.striker.x, s.striker.y);
            ctx.lineTo(s.striker.x + Math.cos(ang) * len * 1.4, s.striker.y + Math.sin(ang) * len * 1.4);
            ctx.stroke();
            ctx.setLineDash([]);
          }
          ctx.fillStyle = "#ffda57";
          ctx.strokeStyle = "#25221f";
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.arc(s.striker.x, s.striker.y, s.striker.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [onMatchEnd]);

  const toCanvasPt = (e) => {
    const r = cvRef.current.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) * SIZE) / r.width,
      y: ((e.clientY - r.top) * SIZE) / r.height,
    };
  };

  const onDown = (e) => {
    const s = simRef.current;
    if (s.moving || s.winner) return;
    const pt = toCanvasPt(e);
    if (Math.hypot(pt.x - s.striker.x, pt.y - s.striker.y) < 34) {
      cvRef.current.setPointerCapture(e.pointerId);
      s.aiming = true;
      s.aimPt = pt;
    }
  };

  const onMove = (e) => {
    const s = simRef.current;
    if (!s.aiming) return;
    s.aimPt = toCanvasPt(e);
  };

  const onUp = () => {
    const s = simRef.current;
    if (!s.aiming) return;
    s.aiming = false;
    const dx = s.striker.x - s.aimPt.x;
    const dy = s.striker.y - s.aimPt.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 10) {
      const power = Math.min(18.5, dist * 0.16);
      const ang = Math.atan2(dy, dx);
      s.striker.vx = Math.cos(ang) * power;
      s.striker.vy = Math.sin(ang) * power;
      s.moving = true;
      sfx2p.hit();
    }
  };

  return (
    <div className="tp-board-card" style={{ textAlign: "center" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 8, flexWrap: "wrap" }}>
        <span className={`tp-pill p1 ${hud.turn === 1 && !hud.winner ? "active-turn" : ""}`}>P1 White: {hud.p1Score}</span>
        <strong style={{ fontSize: 13 }}>{hud.msg}</strong>
        <span className={`tp-pill p2 ${hud.turn === 2 && !hud.winner ? "active-turn" : ""}`}>P2 Black: {hud.p2Score}</span>
      </div>

      <canvas
        ref={cvRef}
        className="tp-canvas"
        width={SIZE}
        height={SIZE}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      />

      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10, marginTop: 10, flexWrap: "wrap" }}>
        <label style={{ fontSize: 13, fontWeight: 700, display: "flex", alignItems: "center", gap: 8 }}>
          Slide Striker:
          <input
            type="range"
            min={BOARD_PAD + 76}
            max={SIZE - BOARD_PAD - 76}
            value={strikerX}
            onChange={(e) => setStrikerX(Number(e.target.value))}
          />
        </label>
        {hud.winner && (
          <button className="tp-btn tp-btn-yellow" onClick={onRematch}>
            Play Rematch
          </button>
        )}
      </div>
    </div>
  );
}
