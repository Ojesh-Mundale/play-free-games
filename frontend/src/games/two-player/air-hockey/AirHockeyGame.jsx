import React, { useEffect, useRef, useState } from "react";
import { sfx2p } from "../shared/sfx";

const W = 760;
const H = 440;
const GOAL_H = 148;
const WIN_SCORE = 7;

export default function AirHockeyGame({ onMatchEnd, onRematch }) {
  const cvRef = useRef(null);
  const [scores, setScores] = useState({ p1: 0, p2: 0, winner: null });
  const keysRef = useRef({});
  const pointersRef = useRef(new Map());

  const stateRef = useRef({
    p1: { x: 110, y: H / 2, vx: 0, vy: 0, r: 28 },
    p2: { x: W - 110, y: H / 2, vx: 0, vy: 0, r: 28 },
    puck: { x: W / 2, y: H / 2, vx: 0, vy: 0, r: 16 },
    p1Score: 0,
    p2Score: 0,
    winner: null,
    goalFlash: 0,
  });

  useEffect(() => {
    const onKD = (e) => { keysRef.current[e.key.toLowerCase()] = true; };
    const onKU = (e) => { keysRef.current[e.key.toLowerCase()] = false; };
    window.addEventListener("keydown", onKD);
    window.addEventListener("keyup", onKU);
    return () => {
      window.removeEventListener("keydown", onKD);
      window.removeEventListener("keyup", onKU);
    };
  }, []);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();

    const resetRound = (s, serveDir) => {
      s.p1.x = 110; s.p1.y = H / 2;
      s.p2.x = W - 110; s.p2.y = H / 2;
      s.puck.x = W / 2 + serveDir * 40;
      s.puck.y = H / 2;
      s.puck.vx = 0;
      s.puck.vy = 0;
      s.goalFlash = 0.6;
    };

    const collidePaddle = (pad, puck) => {
      const dx = puck.x - pad.x;
      const dy = puck.y - pad.y;
      const dist = Math.hypot(dx, dy);
      const minD = pad.r + puck.r;
      if (dist > 0 && dist < minD) {
        const nx = dx / dist;
        const ny = dy / dist;
        puck.x = pad.x + nx * minD;
        puck.y = pad.y + ny * minD;
        const relVx = puck.vx - pad.vx;
        const relVy = puck.vy - pad.vy;
        const dot = relVx * nx + relVy * ny;
        if (dot < 0) {
          puck.vx -= 1.85 * dot * nx;
          puck.vy -= 1.85 * dot * ny;
        }
        puck.vx += pad.vx * 0.55;
        puck.vy += pad.vy * 0.55;
        const spd = Math.hypot(puck.vx, puck.vy);
        if (spd > 820) {
          puck.vx = (puck.vx / spd) * 820;
          puck.vy = (puck.vy / spd) * 820;
        }
        sfx2p.hit();
      }
    };

    const tick = (now) => {
      const dt = Math.min(0.03, (now - last) / 1000);
      last = now;
      const s = stateRef.current;
      const cv = cvRef.current;
      const ctx = cv?.getContext("2d");

      if (ctx && !s.winner) {
        const k = keysRef.current;
        const speed = 440;
        const p1OldX = s.p1.x, p1OldY = s.p1.y;
        const p2OldX = s.p2.x, p2OldY = s.p2.y;

        // Simultaneous keyboard input (P1 = WASD, P2 = Arrows)
        s.p1.x += ((k.d ? 1 : 0) - (k.a ? 1 : 0)) * speed * dt;
        s.p1.y += ((k.s ? 1 : 0) - (k.w ? 1 : 0)) * speed * dt;
        s.p2.x += ((k.arrowright ? 1 : 0) - (k.arrowleft ? 1 : 0)) * speed * dt;
        s.p2.y += ((k.arrowdown ? 1 : 0) - (k.arrowup ? 1 : 0)) * speed * dt;

        // Multi-touch simultaneous pointer halves
        for (const pt of pointersRef.current.values()) {
          if (pt.side === 1) {
            s.p1.x += (pt.x - s.p1.x) * Math.min(1, dt * 22);
            s.p1.y += (pt.y - s.p1.y) * Math.min(1, dt * 22);
          } else {
            s.p2.x += (pt.x - s.p2.x) * Math.min(1, dt * 22);
            s.p2.y += (pt.y - s.p2.y) * Math.min(1, dt * 22);
          }
        }

        s.p1.x = Math.max(s.p1.r + 8, Math.min(W / 2 - s.p1.r - 4, s.p1.x));
        s.p1.y = Math.max(s.p1.r + 8, Math.min(H - s.p1.r - 8, s.p1.y));
        s.p2.x = Math.max(W / 2 + s.p2.r + 4, Math.min(W - s.p2.r - 8, s.p2.x));
        s.p2.y = Math.max(s.p2.r + 8, Math.min(H - s.p2.r - 8, s.p2.y));

        s.p1.vx = (s.p1.x - p1OldX) / Math.max(0.004, dt);
        s.p1.vy = (s.p1.y - p1OldY) / Math.max(0.004, dt);
        s.p2.vx = (s.p2.x - p2OldX) / Math.max(0.004, dt);
        s.p2.vy = (s.p2.y - p2OldY) / Math.max(0.004, dt);

        // Puck physics
        s.puck.x += s.puck.vx * dt;
        s.puck.y += s.puck.vy * dt;
        s.puck.vx *= Math.pow(0.992, dt * 60);
        s.puck.vy *= Math.pow(0.992, dt * 60);

        if (s.puck.y < s.puck.r + 8) {
          s.puck.y = s.puck.r + 8;
          s.puck.vy = Math.abs(s.puck.vy) * 0.94;
          sfx2p.clack();
        }
        if (s.puck.y > H - s.puck.r - 8) {
          s.puck.y = H - s.puck.r - 8;
          s.puck.vy = -Math.abs(s.puck.vy) * 0.94;
          sfx2p.clack();
        }

        const inGoalY = Math.abs(s.puck.y - H / 2) < GOAL_H / 2 - s.puck.r * 0.5;
        if (s.puck.x < s.puck.r + 8) {
          if (inGoalY) {
            s.p2Score += 1;
            sfx2p.score();
            if (s.p2Score >= WIN_SCORE) {
              s.winner = 2;
              sfx2p.win();
              onMatchEnd?.(2);
            } else {
              resetRound(s, -1);
            }
            setScores({ p1: s.p1Score, p2: s.p2Score, winner: s.winner });
          } else {
            s.puck.x = s.puck.r + 8;
            s.puck.vx = Math.abs(s.puck.vx) * 0.94;
            sfx2p.clack();
          }
        }
        if (s.puck.x > W - s.puck.r - 8) {
          if (inGoalY) {
            s.p1Score += 1;
            sfx2p.score();
            if (s.p1Score >= WIN_SCORE) {
              s.winner = 1;
              sfx2p.win();
              onMatchEnd?.(1);
            } else {
              resetRound(s, 1);
            }
            setScores({ p1: s.p1Score, p2: s.p2Score, winner: s.winner });
          } else {
            s.puck.x = W - s.puck.r - 8;
            s.puck.vx = -Math.abs(s.puck.vx) * 0.94;
            sfx2p.clack();
          }
        }

        collidePaddle(s.p1, s.puck);
        collidePaddle(s.p2, s.puck);
        if (s.goalFlash > 0) s.goalFlash = Math.max(0, s.goalFlash - dt);
      }

      if (ctx) {
        // Neon air hockey rink
        ctx.fillStyle = "#101828";
        ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 6;
        ctx.strokeRect(4, 4, W - 8, H - 8);

        // Center line & circle
        ctx.strokeStyle = "rgba(56, 189, 248, 0.5)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(W / 2, 6);
        ctx.lineTo(W / 2, H - 6);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(W / 2, H / 2, 64, 0, Math.PI * 2);
        ctx.stroke();

        // Goals
        ctx.fillStyle = "#0ea5e9";
        ctx.fillRect(0, (H - GOAL_H) / 2, 10, GOAL_H);
        ctx.fillStyle = "#f43f5e";
        ctx.fillRect(W - 10, (H - GOAL_H) / 2, 10, GOAL_H);

        // Paddles
        const drawPad = (p, color, glow) => {
          ctx.save();
          ctx.shadowColor = glow;
          ctx.shadowBlur = 16;
          ctx.fillStyle = color;
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 0.45, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        };
        drawPad(s.p1, "#38bdf8", "#38bdf8");
        drawPad(s.p2, "#fb7185", "#fb7185");

        // Puck
        ctx.save();
        ctx.shadowColor = "#ffda57";
        ctx.shadowBlur = 14;
        ctx.fillStyle = "#ffda57";
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(s.puck.x, s.puck.y, s.puck.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [onMatchEnd]);

  const toPt = (e) => {
    const r = cvRef.current.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) * W) / r.width,
      y: ((e.clientY - r.top) * H) / r.height,
    };
  };

  const onDown = (e) => {
    cvRef.current.setPointerCapture(e.pointerId);
    const pt = toPt(e);
    pointersRef.current.set(e.pointerId, { ...pt, side: pt.x < W / 2 ? 1 : 2 });
  };
  const onMove = (e) => {
    if (!pointersRef.current.has(e.pointerId)) return;
    const prev = pointersRef.current.get(e.pointerId);
    const pt = toPt(e);
    pointersRef.current.set(e.pointerId, { ...pt, side: prev.side });
  };
  const onUp = (e) => pointersRef.current.delete(e.pointerId);

  return (
    <div className="tp-board-card" style={{ textAlign: "center" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8, gap: 10 }}>
        <span className="tp-pill p1">P1 (WASD / Left): {scores.p1}</span>
        <strong>{scores.winner ? `Player ${scores.winner} Wins!` : `First to ${WIN_SCORE}`}</strong>
        <span className="tp-pill p2">P2 (Arrows / Right): {scores.p2}</span>
      </div>

      <canvas
        ref={cvRef}
        className="tp-canvas"
        width={W}
        height={H}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      />

      {scores.winner && (
        <button className="tp-btn tp-btn-yellow" style={{ marginTop: 10 }} onClick={onRematch}>
          Play Rematch
        </button>
      )}
    </div>
  );
}
