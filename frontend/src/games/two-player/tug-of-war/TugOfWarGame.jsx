import React, { useEffect, useRef, useState } from "react";
import { sfx2p } from "../shared/sfx";

export default function TugOfWarGame({ onMatchEnd, onRematch }) {
  const cvRef = useRef(null);
  const [hud, setHud] = useState({ pos: 0, s1: 100, s2: 100, winner: null });
  const stateRef = useRef({
    pos: 0, // -100 (P1 wins) .. +100 (P2 wins)
    vel: 0,
    s1: 100,
    s2: 100,
    pull1: 0,
    pull2: 0,
    winner: null,
  });

  const tug = (player) => {
    const s = stateRef.current;
    if (s.winner) return;
    if (player === 1) {
      if (s.s1 < 12) return;
      const force = s.s1 > 35 ? 11 : 5;
      s.vel -= force;
      s.s1 = Math.max(0, s.s1 - 12);
      s.pull1 = 1;
      sfx2p.hit();
    } else {
      if (s.s2 < 12) return;
      const force = s.s2 > 35 ? 11 : 5;
      s.vel += force;
      s.s2 = Math.max(0, s.s2 - 12);
      s.pull2 = 1;
      sfx2p.hit();
    }
  };

  useEffect(() => {
    const onKD = (e) => {
      if (e.repeat) return;
      const k = e.key.toLowerCase();
      if (k === "a" || k === "w" || k === " ") {
        e.preventDefault();
        tug(1);
      } else if (k === "arrowright" || k === "arrowup" || k === "enter") {
        e.preventDefault();
        tug(2);
      }
    };
    window.addEventListener("keydown", onKD);
    return () => window.removeEventListener("keydown", onKD);
  }, []);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.03, (now - last) / 1000);
      last = now;
      const s = stateRef.current;
      const cv = cvRef.current;
      const ctx = cv?.getContext("2d");

      if (!s.winner) {
        s.pos += s.vel * dt * 8;
        s.vel *= Math.pow(0.86, dt * 60);
        s.s1 = Math.min(100, s.s1 + 28 * dt);
        s.s2 = Math.min(100, s.s2 + 28 * dt);
        s.pull1 = Math.max(0, s.pull1 - dt * 5);
        s.pull2 = Math.max(0, s.pull2 - dt * 5);

        if (s.pos <= -100) {
          s.pos = -100;
          s.winner = 1;
          sfx2p.win();
          onMatchEnd?.(1);
        } else if (s.pos >= 100) {
          s.pos = 100;
          s.winner = 2;
          sfx2p.win();
          onMatchEnd?.(2);
        }
        setHud({ pos: s.pos, s1: Math.round(s.s1), s2: Math.round(s.s2), winner: s.winner });
      }

      if (ctx) {
        const W = 720, H = 300;
        ctx.fillStyle = "#d9f99d";
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = "#94a3b8";
        ctx.fillRect(0, 210, W, 90);
        // Mud pit center
        ctx.fillStyle = "#78350f";
        ctx.beginPath();
        ctx.ellipse(W / 2, 224, 96, 18, 0, 0, Math.PI * 2);
        ctx.fill();

        const shift = (s.pos / 100) * 140;
        const flagX = W / 2 + shift;

        // Taut rope
        ctx.strokeStyle = "#b45309";
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(110 + shift, 165);
        ctx.lineTo(W - 110 + shift, 165);
        ctx.stroke();

        // Center red ribbon
        ctx.fillStyle = "#ef4444";
        ctx.fillRect(flagX - 6, 152, 12, 34);

        // Draw animated pulling characters
        const drawTeam = (x, dir, col, lean) => {
          ctx.save();
          ctx.translate(x, 210);
          ctx.rotate(dir * (0.18 + lean * 0.18));
          ctx.fillStyle = col;
          ctx.strokeStyle = "#25221f";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(-20, -68, 40, 50, 10);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, -86, 18, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        };
        drawTeam(125 + shift, -1, "#3b82f6", s.pull1);
        drawTeam(W - 125 + shift, 1, "#ef4444", s.pull2);
      }

      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [onMatchEnd]);

  return (
    <div className="tp-board-card" style={{ textAlign: "center", width: "min(100%, 760px)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 10, flexWrap: "wrap" }}>
        <span className="tp-pill p1">P1 Stamina: {hud.s1}%</span>
        <strong>{hud.winner ? `Player ${hud.winner} Wins the Tug!` : "Pull! Pace your stamina!"}</strong>
        <span className="tp-pill p2">P2 Stamina: {hud.s2}%</span>
      </div>

      <canvas ref={cvRef} className="tp-canvas" width={720} height={300} />

      <div style={{ display: "flex", justifyContent: "space-between", gap: 10, marginTop: 12 }}>
        <button className="tp-btn tp-btn-p1" style={{ flex: 1, padding: "12px 8px", fontSize: "clamp(12px, 3.2vw, 16px)" }} onPointerDown={() => tug(1)}>
          P1 PULL (A / W / Space)
        </button>
        <button className="tp-btn tp-btn-p2" style={{ flex: 1, padding: "12px 8px", fontSize: "clamp(12px, 3.2vw, 16px)" }} onPointerDown={() => tug(2)}>
          P2 PULL (→ / ↑ / Enter)
        </button>
      </div>

      {hud.winner && (
        <button className="tp-btn tp-btn-yellow" style={{ marginTop: 12 }} onClick={onRematch}>
          Play Rematch
        </button>
      )}
    </div>
  );
}
