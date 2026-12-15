import React, { useEffect, useRef, useState } from "react";
import { sfx2p } from "../shared/sfx";

const W = 760;
const H = 340;
const TARGET = { x: 605, y: H / 2 };

export default function TableCurlingGame({ onMatchEnd, onRematch }) {
  const cvRef = useRef(null);
  const [angle, setAngle] = useState(0);
  const [power, setPower] = useState(65);
  const [curl, setCurl] = useState(0); // -1..+1
  const aimRef = useRef({ angle: 0, power: 65 });
  aimRef.current = { angle, power };
  const [hud, setHud] = useState({
    end: 1,
    turn: 1,
    throwsLeft: 6,
    p1Score: 0,
    p2Score: 0,
    moving: false,
    msg: "End 1/3 · P1 Aim, Set Spin & Slide Stone!",
    winner: null,
  });

  const simRef = useRef({
    stones: [],
    end: 1,
    turn: 1,
    throwsLeft: 6,
    p1Score: 0,
    p2Score: 0,
    moving: false,
    winner: null,
  });

  const throwStone = () => {
    const s = simRef.current;
    if (s.moving || s.winner) return;
    const rad = (angle * Math.PI) / 180;
    const spd = 280 + power * 4.4;
    s.stones.push({
      team: s.turn,
      x: 95,
      y: H / 2,
      vx: Math.cos(rad) * spd,
      vy: Math.sin(rad) * spd,
      curl: curl * 55,
      r: 17,
    });
    s.moving = true;
    s.throwsLeft -= 1;
    sfx2p.hit();
    setHud((prev) => ({ ...prev, moving: true }));
  };

  useEffect(() => {
    let raf = 0;
    let last = performance.now();

    const finishEnd = (s) => {
      const sorted = [...s.stones]
        .filter((st) => Math.hypot(st.x - TARGET.x, st.y - TARGET.y) <= 98)
        .sort((a, b) => Math.hypot(a.x - TARGET.x, a.y - TARGET.y) - Math.hypot(b.x - TARGET.x, b.y - TARGET.y));

      let msg = "Blank End (0 pts).";
      if (sorted.length > 0) {
        const winTeam = sorted[0].team;
        let pts = 0;
        for (const st of sorted) {
          if (st.team === winTeam) pts += 1;
          else break;
        }
        if (winTeam === 1) s.p1Score += pts;
        else s.p2Score += pts;
        sfx2p.score();
        msg = `End ${s.end}: P${winTeam} scores ${pts}!`;
      }

      if (s.end >= 3) {
        s.winner = s.p1Score > s.p2Score ? 1 : s.p2Score > s.p1Score ? 2 : "draw";
        sfx2p.win();
        onMatchEnd?.(s.winner);
        msg = s.winner === "draw" ? "Final: Draw!" : `Player ${s.winner} Wins (${s.p1Score}–${s.p2Score})!`;
      } else {
        s.end += 1;
        s.stones = [];
        s.throwsLeft = 6;
        s.turn = s.end % 2 === 1 ? 1 : 2;
        msg += ` Starting End ${s.end}/3!`;
      }

      setHud({
        end: s.end,
        turn: s.turn,
        throwsLeft: s.throwsLeft,
        p1Score: s.p1Score,
        p2Score: s.p2Score,
        moving: false,
        msg,
        winner: s.winner,
      });
    };

    const tick = (now) => {
      const dt = Math.min(0.03, (now - last) / 1000);
      last = now;
      const s = simRef.current;
      const cv = cvRef.current;
      const ctx = cv?.getContext("2d");

      if (s.moving) {
        for (const st of s.stones) {
          st.x += st.vx * dt;
          st.y += st.vy * dt;
          if (Math.hypot(st.vx, st.vy) > 25) {
            st.vy += st.curl * dt;
          }
          st.vx *= Math.pow(0.985, dt * 60);
          st.vy *= Math.pow(0.985, dt * 60);

          if (st.y < st.r + 14) { st.y = st.r + 14; st.vy = Math.abs(st.vy) * 0.7; }
          if (st.y > H - st.r - 14) { st.y = H - st.r - 14; st.vy = -Math.abs(st.vy) * 0.7; }
          if (st.x > W - st.r - 14) { st.x = W - st.r - 14; st.vx = -Math.abs(st.vx) * 0.7; }
        }

        // Elastic stone collisions
        for (let i = 0; i < s.stones.length; i++) {
          for (let j = i + 1; j < s.stones.length; j++) {
            const a = s.stones[i], b = s.stones[j];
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
                a.vx -= vn * 0.9 * nx; a.vy -= vn * 0.9 * ny;
                b.vx += vn * 0.9 * nx; b.vy += vn * 0.9 * ny;
                sfx2p.clack();
              }
            }
          }
        }

        if (s.stones.every((st) => Math.hypot(st.vx, st.vy) < 10)) {
          for (const st of s.stones) { st.vx = 0; st.vy = 0; }
          s.moving = false;
          if (s.throwsLeft <= 0) {
            finishEnd(s);
          } else {
            s.turn = s.turn === 1 ? 2 : 1;
            setHud({
              end: s.end,
              turn: s.turn,
              throwsLeft: s.throwsLeft,
              p1Score: s.p1Score,
              p2Score: s.p2Score,
              moving: false,
              msg: `End ${s.end}/3 · P${s.turn}'s Throw (${s.throwsLeft} left)`,
              winner: null,
            });
          }
        }
      }

      if (ctx) {
        // Ice sheet
        ctx.fillStyle = "#e0f2fe";
        ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = "#25221f";
        ctx.lineWidth = 4;
        ctx.strokeRect(8, 8, W - 16, H - 16);

        // Hog & center lines
        ctx.strokeStyle = "#94a3b8";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(190, 10);
        ctx.lineTo(190, H - 10);
        ctx.moveTo(10, H / 2);
        ctx.lineTo(W - 10, H / 2);
        ctx.stroke();

        // Concentric Curling House Target
        const rings = [
          { r: 88, col: "#3b82f6" },
          { r: 62, col: "#ffffff" },
          { r: 36, col: "#ef4444" },
          { r: 14, col: "#ffffff" },
        ];
        for (const rg of rings) {
          ctx.fillStyle = rg.col;
          ctx.strokeStyle = "#25221f";
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(TARGET.x, TARGET.y, rg.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        // Aim guide when ready
        if (!s.moving && !s.winner) {
          const { angle: curA, power: curP } = aimRef.current;
          const rad = (curA * Math.PI) / 180;
          ctx.strokeStyle = s.turn === 1 ? "#2563eb" : "#e11d48";
          ctx.lineWidth = 3;
          ctx.setLineDash([6, 5]);
          ctx.beginPath();
          ctx.moveTo(95, H / 2);
          ctx.lineTo(95 + Math.cos(rad) * (40 + curP * 1.1), H / 2 + Math.sin(rad) * (40 + curP * 1.1));
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Stones
        for (const st of s.stones) {
          ctx.fillStyle = st.team === 1 ? "#ffda57" : "#ff716c";
          ctx.strokeStyle = "#25221f";
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#25221f";
          ctx.fillRect(st.x - 7, st.y - 3, 14, 6);
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [onMatchEnd]);

  return (
    <div className="tp-board-card" style={{ textAlign: "center" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 8, flexWrap: "wrap" }}>
        <span className={`tp-pill p1 ${hud.turn === 1 && !hud.winner ? "active-turn" : ""}`}>P1 Yellow: {hud.p1Score}</span>
        <strong style={{ fontSize: 13 }}>{hud.msg}</strong>
        <span className={`tp-pill p2 ${hud.turn === 2 && !hud.winner ? "active-turn" : ""}`}>P2 Coral: {hud.p2Score}</span>
      </div>

      <canvas ref={cvRef} className="tp-canvas" width={W} height={H} />

      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 12, marginTop: 10, flexWrap: "wrap" }}>
        <label style={{ fontSize: 12, fontWeight: 700, display: "flex", alignItems: "center", gap: 6 }}>
          Aim ({angle}°):
          <input type="range" min={-24} max={24} value={angle} onChange={(e) => setAngle(Number(e.target.value))} />
        </label>
        <label style={{ fontSize: 12, fontWeight: 700, display: "flex", alignItems: "center", gap: 6 }}>
          Power ({power}%):
          <input type="range" min={25} max={100} value={power} onChange={(e) => setPower(Number(e.target.value))} />
        </label>
        <label style={{ fontSize: 12, fontWeight: 700, display: "flex", alignItems: "center", gap: 6 }}>
          Curl ({curl > 0 ? "Right" : curl < 0 ? "Left" : "None"}):
          <input type="range" min={-1} max={1} step={0.5} value={curl} onChange={(e) => setCurl(Number(e.target.value))} />
        </label>
        {!hud.winner ? (
          <button className="tp-btn tp-btn-yellow" disabled={hud.moving} onClick={throwStone}>
            Slide Stone
          </button>
        ) : (
          <button className="tp-btn tp-btn-yellow" onClick={onRematch}>
            Play Rematch
          </button>
        )}
      </div>
    </div>
  );
}
