import React, { useEffect, useRef, useState } from "react";
import { sfx2p } from "../shared/sfx";

const W = 740;
const H = 430;
const GOAL_H = 140;

function resetPositions() {
  return [
    { id: "p1-0", team: 1, x: 110, y: H / 2, vx: 0, vy: 0, r: 22 },
    { id: "p1-1", team: 1, x: 220, y: 125, vx: 0, vy: 0, r: 22 },
    { id: "p1-2", team: 1, x: 220, y: H - 125, vx: 0, vy: 0, r: 22 },
    { id: "p2-0", team: 2, x: W - 110, y: H / 2, vx: 0, vy: 0, r: 22 },
    { id: "p2-1", team: 2, x: W - 220, y: 125, vx: 0, vy: 0, r: 22 },
    { id: "p2-2", team: 2, x: W - 220, y: H - 125, vx: 0, vy: 0, r: 22 },
  ];
}

export default function FingerFootballGame({ onMatchEnd, onRematch }) {
  const cvRef = useRef(null);
  const [hud, setHud] = useState({ p1: 0, p2: 0, turn: 1, timeLeft: 90, msg: "P1: Drag & flick a blue disc!", winner: null });

  const simRef = useRef({
    discs: resetPositions(),
    ball: { x: W / 2, y: H / 2, vx: 0, vy: 0, r: 14 },
    turn: 1,
    p1: 0,
    p2: 0,
    timeLeft: 90,
    moving: false,
    selected: null,
    aimPt: { x: 0, y: 0 },
    shotCommitted: false,
    winner: null,
  });

  useEffect(() => {
    let raf = 0;
    let last = performance.now();

    const syncHud = (s, msg) => {
      setHud({ p1: s.p1, p2: s.p2, turn: s.turn, timeLeft: Math.ceil(s.timeLeft), msg, winner: s.winner });
    };

    const tick = (now) => {
      const dt = Math.min(0.03, (now - last) / 1000);
      last = now;
      const s = simRef.current;
      const cv = cvRef.current;
      const ctx = cv?.getContext("2d");

      if (!s.winner) {
        s.timeLeft -= dt;
        if (s.timeLeft <= 0) {
          s.timeLeft = 0;
          s.winner = s.p1 > s.p2 ? 1 : s.p2 > s.p1 ? 2 : "draw";
          sfx2p.win();
          onMatchEnd?.(s.winner);
          syncHud(s, s.winner === "draw" ? "Full Time — Draw!" : `Full Time! Player ${s.winner} Wins!`);
        }
      }

      if (s.moving && !s.winner) {
        const all = [...s.discs, s.ball];
        for (let step = 0; step < 3; step++) {
          for (const d of all) {
            d.x += (d.vx * dt) / 3;
            d.y += (d.vy * dt) / 3;
            d.vx *= 0.99;
            d.vy *= 0.99;

            if (d.y < d.r + 16) { d.y = d.r + 16; d.vy = Math.abs(d.vy) * 0.85; }
            if (d.y > H - d.r - 16) { d.y = H - d.r - 16; d.vy = -Math.abs(d.vy) * 0.85; }

            const inGoal = Math.abs(d.y - H / 2) < GOAL_H / 2 - 4;
            if (d === s.ball && inGoal) {
              if (d.x < 14) {
                s.p2 += 1;
                sfx2p.score();
                s.discs = resetPositions();
                s.ball = { x: W / 2, y: H / 2, vx: 0, vy: 0, r: 14 };
                s.moving = false;
                s.turn = 1;
                syncHud(s, "GOAL for Player 2!");
                break;
              } else if (d.x > W - 14) {
                s.p1 += 1;
                sfx2p.score();
                s.discs = resetPositions();
                s.ball = { x: W / 2, y: H / 2, vx: 0, vy: 0, r: 14 };
                s.moving = false;
                s.turn = 2;
                syncHud(s, "GOAL for Player 1!");
                break;
              }
            }
            if (d.x < d.r + 16) { d.x = d.r + 16; d.vx = Math.abs(d.vx) * 0.85; }
            if (d.x > W - d.r - 16) { d.x = W - d.r - 16; d.vx = -Math.abs(d.vx) * 0.85; }
          }

          for (let i = 0; i < all.length; i++) {
            for (let j = i + 1; j < all.length; j++) {
              const a = all[i], b = all[j];
              const dx = b.x - a.x, dy = b.y - a.y;
              const dist = Math.hypot(dx, dy);
              const minD = a.r + b.r;
              if (dist > 0 && dist < minD) {
                const nx = dx / dist, ny = dy / dist;
                const ov = (minD - dist) * 0.5;
                a.x -= nx * ov; a.y -= ny * ov;
                b.x += nx * ov; b.y += ny * ov;
                const vn = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
                if (vn > 0) {
                  a.vx -= vn * 0.92 * nx; a.vy -= vn * 0.92 * ny;
                  b.vx += vn * 0.92 * nx; b.vy += vn * 0.92 * ny;
                  sfx2p.hit();
                }
              }
            }
          }
        }

        if (s.moving && all.every((d) => Math.hypot(d.vx, d.vy) < 12)) {
          for (const d of all) { d.vx = 0; d.vy = 0; }
          s.moving = false;
          s.turn = s.turn === 1 ? 2 : 1;
          syncHud(s, `P${s.turn}: Flick your ${s.turn === 1 ? "Blue" : "Coral"} disc!`);
        }
      }

      if (ctx) {
        // Soccer pitch
        ctx.fillStyle = "#22c55e";
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = "#16a34a";
        for (let x = 0; x < W; x += 74) {
          if ((x / 74) % 2 === 0) ctx.fillRect(x, 0, 74, H);
        }
        ctx.strokeStyle = "#fffdf6";
        ctx.lineWidth = 4;
        ctx.strokeRect(16, 16, W - 32, H - 32);
        ctx.beginPath();
        ctx.moveTo(W / 2, 16);
        ctx.lineTo(W / 2, H - 16);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(W / 2, H / 2, 58, 0, Math.PI * 2);
        ctx.stroke();

        // Goals
        ctx.fillStyle = "rgba(59, 130, 246, 0.45)";
        ctx.fillRect(2, (H - GOAL_H) / 2, 14, GOAL_H);
        ctx.fillStyle = "rgba(239, 68, 68, 0.45)";
        ctx.fillRect(W - 16, (H - GOAL_H) / 2, 14, GOAL_H);

        // Aim arrow
        if (s.selected) {
          const d = s.selected;
          const dx = d.x - s.aimPt.x;
          const dy = d.y - s.aimPt.y;
          const len = Math.min(130, Math.hypot(dx, dy));
          const ang = Math.atan2(dy, dx);
          ctx.strokeStyle = "#ffda57";
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(d.x, d.y);
          ctx.lineTo(d.x + Math.cos(ang) * len * 1.3, d.y + Math.sin(ang) * len * 1.3);
          ctx.stroke();
        }

        // Team discs
        for (const d of s.discs) {
          ctx.fillStyle = d.team === 1 ? "#3b82f6" : "#ef4444";
          ctx.strokeStyle = d.team === s.turn && !s.moving ? "#ffda57" : "#25221f";
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        // Football
        ctx.fillStyle = "#fffdf6";
        ctx.strokeStyle = "#25221f";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(s.ball.x, s.ball.y, s.ball.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [onMatchEnd]);

  const toPt = (e) => {
    const r = cvRef.current.getBoundingClientRect();
    return { x: ((e.clientX - r.left) * W) / r.width, y: ((e.clientY - r.top) * H) / r.height };
  };

  return (
    <div className="tp-board-card" style={{ textAlign: "center" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 8, flexWrap: "wrap" }}>
        <span className={`tp-pill p1 ${hud.turn === 1 ? "active-turn" : ""}`}>P1 Blue: {hud.p1}</span>
        <strong>{hud.timeLeft}s · {hud.msg}</strong>
        <span className={`tp-pill p2 ${hud.turn === 2 ? "active-turn" : ""}`}>P2 Red: {hud.p2}</span>
      </div>

      <canvas
        ref={cvRef}
        className="tp-canvas"
        width={W}
        height={H}
        onPointerDown={(e) => {
          const s = simRef.current;
          if (s.moving || s.winner) return;
          const pt = toPt(e);
          const hit = s.discs.find((d) => d.team === s.turn && Math.hypot(d.x - pt.x, d.y - pt.y) <= d.r + 12);
          if (hit) {
            cvRef.current.setPointerCapture(e.pointerId);
            s.selected = hit;
            s.aimPt = pt;
          }
        }}
        onPointerMove={(e) => {
          if (simRef.current.selected) simRef.current.aimPt = toPt(e);
        }}
        onPointerUp={() => {
          const s = simRef.current;
          if (!s.selected) return;
          const d = s.selected;
          s.selected = null;
          const dx = d.x - s.aimPt.x;
          const dy = d.y - s.aimPt.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 8) {
            const pwr = Math.min(760, dist * 6.4);
            const ang = Math.atan2(dy, dx);
            d.vx = Math.cos(ang) * pwr;
            d.vy = Math.sin(ang) * pwr;
            s.moving = true;
            sfx2p.hit();
          }
        }}
      />

      {hud.winner && (
        <button className="tp-btn tp-btn-yellow" style={{ marginTop: 10 }} onClick={onRematch}>
          Play Rematch
        </button>
      )}
    </div>
  );
}
