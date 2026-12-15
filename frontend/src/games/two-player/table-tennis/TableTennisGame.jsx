import React, { useEffect, useRef, useState } from "react";
import { sfx2p } from "../shared/sfx";

const W = 760;
const H = 430;
const DIFFS = {
  casual: { label: "Casual", speed: 340, accel: 1.04, padH: 96 },
  pro: { label: "Pro", speed: 430, accel: 1.06, padH: 82 },
  turbo: { label: "Turbo", speed: 540, accel: 1.08, padH: 68 },
};

export default function TableTennisGame({ onMatchEnd, onRematch }) {
  const cvRef = useRef(null);
  const [diff, setDiff] = useState("pro");
  const [scores, setScores] = useState({ p1: 0, p2: 0, winner: null });
  const keysRef = useRef({});
  const pointersRef = useRef(new Map());

  const stateRef = useRef({
    p1Y: H / 2,
    p2Y: H / 2,
    ball: { x: W / 2, y: H / 2, vx: 360, vy: 120, r: 9 },
    p1Score: 0,
    p2Score: 0,
    winner: null,
  });

  useEffect(() => {
    const kd = (e) => { keysRef.current[e.key.toLowerCase()] = true; };
    const ku = (e) => { keysRef.current[e.key.toLowerCase()] = false; };
    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);
    return () => {
      window.removeEventListener("keydown", kd);
      window.removeEventListener("keyup", ku);
    };
  }, []);

  const changeDiff = (d) => {
    setDiff(d);
    const s = stateRef.current;
    s.p1Score = 0; s.p2Score = 0; s.winner = null;
    s.ball = { x: W / 2, y: H / 2, vx: DIFFS[d].speed, vy: 120, r: 9 };
    setScores({ p1: 0, p2: 0, winner: null });
  };

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const cfg = DIFFS[diff];

    const serve = (s, dir) => {
      s.ball.x = W / 2;
      s.ball.y = H / 2;
      s.ball.vx = dir * cfg.speed;
      s.ball.vy = (Math.random() - 0.5) * 240;
    };

    const tick = (now) => {
      const dt = Math.min(0.03, (now - last) / 1000);
      last = now;
      const s = stateRef.current;
      const cv = cvRef.current;
      const ctx = cv?.getContext("2d");

      if (ctx && !s.winner) {
        const k = keysRef.current;
        const padSpd = 460;
        if (k.w) s.p1Y -= padSpd * dt;
        if (k.s) s.p1Y += padSpd * dt;
        if (k.arrowup) s.p2Y -= padSpd * dt;
        if (k.arrowdown) s.p2Y += padSpd * dt;

        for (const pt of pointersRef.current.values()) {
          if (pt.side === 1) s.p1Y = pt.y;
          else s.p2Y = pt.y;
        }

        const halfH = cfg.padH / 2;
        s.p1Y = Math.max(halfH + 10, Math.min(H - halfH - 10, s.p1Y));
        s.p2Y = Math.max(halfH + 10, Math.min(H - halfH - 10, s.p2Y));

        const b = s.ball;
        b.x += b.vx * dt;
        b.y += b.vy * dt;

        if (b.y < b.r + 10) { b.y = b.r + 10; b.vy = Math.abs(b.vy); sfx2p.clack(); }
        if (b.y > H - b.r - 10) { b.y = H - b.r - 10; b.vy = -Math.abs(b.vy); sfx2p.clack(); }

        // Paddle collisions with edge spin angle
        if (b.vx < 0 && b.x - b.r <= 38 && b.x >= 22 && Math.abs(b.y - s.p1Y) <= halfH + b.r) {
          const offset = (b.y - s.p1Y) / halfH;
          const spd = Math.min(920, Math.hypot(b.vx, b.vy) * cfg.accel);
          const ang = offset * 0.95;
          b.vx = Math.cos(ang) * spd;
          b.vy = Math.sin(ang) * spd;
          b.x = 38 + b.r;
          sfx2p.hit();
        }
        if (b.vx > 0 && b.x + b.r >= W - 38 && b.x <= W - 22 && Math.abs(b.y - s.p2Y) <= halfH + b.r) {
          const offset = (b.y - s.p2Y) / halfH;
          const spd = Math.min(920, Math.hypot(b.vx, b.vy) * cfg.accel);
          const ang = offset * 0.95;
          b.vx = -Math.cos(ang) * spd;
          b.vy = Math.sin(ang) * spd;
          b.x = W - 38 - b.r;
          sfx2p.hit();
        }

        if (b.x < -10) {
          s.p2Score += 1;
          sfx2p.score();
          if (s.p2Score >= 11 && s.p2Score - s.p1Score >= 2) {
            s.winner = 2;
            sfx2p.win();
            onMatchEnd?.(2);
          } else serve(s, 1);
          setScores({ p1: s.p1Score, p2: s.p2Score, winner: s.winner });
        } else if (b.x > W + 10) {
          s.p1Score += 1;
          sfx2p.score();
          if (s.p1Score >= 11 && s.p1Score - s.p2Score >= 2) {
            s.winner = 1;
            sfx2p.win();
            onMatchEnd?.(1);
          } else serve(s, -1);
          setScores({ p1: s.p1Score, p2: s.p2Score, winner: s.winner });
        }
      }

      if (ctx) {
        // Ping-pong table
        ctx.fillStyle = "#1d4ed8";
        ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 4;
        ctx.strokeRect(8, 8, W - 16, H - 16);
        ctx.beginPath();
        ctx.moveTo(8, H / 2);
        ctx.lineTo(W - 8, H / 2);
        ctx.stroke();

        // Center net
        ctx.setLineDash([8, 8]);
        ctx.strokeStyle = "#fffaf2";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(W / 2, 8);
        ctx.lineTo(W / 2, H - 8);
        ctx.stroke();
        ctx.setLineDash([]);

        // Paddles
        const drawPad = (x, y, col) => {
          ctx.fillStyle = col;
          ctx.strokeStyle = "#25221f";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(x - 8, y - cfg.padH / 2, 16, cfg.padH, 8);
          ctx.fill();
          ctx.stroke();
        };
        drawPad(30, s.p1Y, "#ffda57");
        drawPad(W - 30, s.p2Y, "#ff716c");

        // Ping-pong ball
        ctx.fillStyle = "#fffdf6";
        ctx.strokeStyle = "#25221f";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(s.ball.x, s.ball.y, s.ball.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [diff, onMatchEnd]);

  const toPt = (e) => {
    const r = cvRef.current.getBoundingClientRect();
    return { x: ((e.clientX - r.left) * W) / r.width, y: ((e.clientY - r.top) * H) / r.height };
  };

  return (
    <div className="tp-board-card" style={{ textAlign: "center" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8, gap: 8, flexWrap: "wrap" }}>
        <span className="tp-pill p1">P1 (W/S): {scores.p1}</span>
        <div style={{ display: "flex", gap: 6 }}>
          {Object.entries(DIFFS).map(([k, v]) => (
            <button key={k} className={`tp-btn ${diff === k ? "tp-btn-yellow" : ""}`} onClick={() => changeDiff(k)}>
              {v.label}
            </button>
          ))}
        </div>
        <span className="tp-pill p2">P2 (↑/↓): {scores.p2}</span>
      </div>

      <canvas
        ref={cvRef}
        className="tp-canvas"
        width={W}
        height={H}
        onPointerDown={(e) => {
          cvRef.current.setPointerCapture(e.pointerId);
          const pt = toPt(e);
          pointersRef.current.set(e.pointerId, { ...pt, side: pt.x < W / 2 ? 1 : 2 });
        }}
        onPointerMove={(e) => {
          if (!pointersRef.current.has(e.pointerId)) return;
          const prev = pointersRef.current.get(e.pointerId);
          pointersRef.current.set(e.pointerId, { ...toPt(e), side: prev.side });
        }}
        onPointerUp={(e) => pointersRef.current.delete(e.pointerId)}
        onPointerCancel={(e) => pointersRef.current.delete(e.pointerId)}
      />

      {scores.winner && (
        <div style={{ marginTop: 10 }}>
          <strong>Player {scores.winner} Wins (First to 11, Win by 2)!</strong>
          <div>
            <button className="tp-btn tp-btn-yellow" style={{ marginTop: 8 }} onClick={onRematch}>
              Play Rematch
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
