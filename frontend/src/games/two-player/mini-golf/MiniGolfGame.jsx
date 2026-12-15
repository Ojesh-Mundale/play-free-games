import React, { useEffect, useRef, useState } from "react";
import { sfx2p } from "../shared/sfx";

const W = 720;
const H = 440;

const COURSES = [
  {
    name: "Meadow Bend",
    par: 2,
    start: { x: 110, y: 220 },
    hole: { x: 600, y: 220 },
    walls: [{ x: 310, y: 110, w: 28, h: 160 }],
    waters: [{ x: 430, y: 270, w: 95, h: 110 }],
    sands: [{ x: 210, y: 280, w: 80, h: 70 }],
    slopes: [{ x: 360, y: 120, w: 120, h: 90, ax: 160, ay: 30 }],
    movers: [],
  },
  {
    name: "Twin Bridges",
    par: 3,
    start: { x: 95, y: 340 },
    hole: { x: 615, y: 100 },
    walls: [{ x: 240, y: 160, w: 28, h: 220 }],
    waters: [
      { x: 360, y: 50, w: 90, h: 140 },
      { x: 360, y: 250, w: 90, h: 140 },
    ],
    sands: [{ x: 510, y: 220, w: 85, h: 85 }],
    slopes: [{ x: 360, y: 190, w: 90, h: 60, ax: 210, ay: 0 }],
    movers: [{ x: 495, y: 120, w: 22, h: 90, baseY: 140, amp: 85, spd: 2.2 }],
  },
  {
    name: "Slope Canyon",
    par: 3,
    start: { x: 100, y: 100 },
    hole: { x: 600, y: 330 },
    walls: [
      { x: 220, y: 40, w: 24, h: 210 },
      { x: 440, y: 190, w: 24, h: 210 },
    ],
    waters: [{ x: 260, y: 310, w: 120, h: 80 }],
    sands: [{ x: 490, y: 80, w: 90, h: 90 }],
    slopes: [{ x: 270, y: 90, w: 140, h: 110, ax: 130, ay: 140 }],
    movers: [{ x: 330, y: 200, w: 70, h: 20, baseY: 230, amp: 60, spd: 2.6 }],
  },
];

export default function MiniGolfGame({ onMatchEnd, onRematch }) {
  const cvRef = useRef(null);
  const [hud, setHud] = useState({
    holeIdx: 0,
    turn: 1,
    p1Strokes: 0,
    p2Strokes: 0,
    msg: "P1: Drag back from ball to putt!",
    winner: null,
  });

  const simRef = useRef({
    holeIdx: 0,
    turn: 1,
    balls: {
      1: { x: COURSES[0].start.x, y: COURSES[0].start.y, vx: 0, vy: 0, lastX: COURSES[0].start.x, lastY: COURSES[0].start.y, holed: false },
      2: { x: COURSES[0].start.x, y: COURSES[0].start.y + 26, vx: 0, vy: 0, lastX: COURSES[0].start.x, lastY: COURSES[0].start.y + 26, holed: false },
    },
    strokes: { 1: 0, 2: 0 },
    moving: false,
    aiming: false,
    aimPt: { x: 0, y: 0 },
    time: 0,
    winner: null,
  });

  useEffect(() => {
    let raf = 0;
    let last = performance.now();

    const advanceHoleOrTurn = (s) => {
      const b1 = s.balls[1];
      const b2 = s.balls[2];
      if (b1.holed && b2.holed) {
        if (s.holeIdx + 1 < COURSES.length) {
          s.holeIdx += 1;
          const c = COURSES[s.holeIdx];
          s.balls[1] = { x: c.start.x, y: c.start.y - 12, vx: 0, vy: 0, lastX: c.start.x, lastY: c.start.y - 12, holed: false };
          s.balls[2] = { x: c.start.x, y: c.start.y + 16, vx: 0, vy: 0, lastX: c.start.x, lastY: c.start.y + 16, holed: false };
          s.turn = 1;
          setHud({
            holeIdx: s.holeIdx,
            turn: 1,
            p1Strokes: s.strokes[1],
            p2Strokes: s.strokes[2],
            msg: `Hole ${s.holeIdx + 1}: ${c.name} (Par ${c.par}) — P1's putt!`,
            winner: null,
          });
        } else {
          s.winner = s.strokes[1] < s.strokes[2] ? 1 : s.strokes[2] < s.strokes[1] ? 2 : "draw";
          sfx2p.win();
          onMatchEnd?.(s.winner);
          setHud({
            holeIdx: s.holeIdx,
            turn: s.turn,
            p1Strokes: s.strokes[1],
            p2Strokes: s.strokes[2],
            msg: s.winner === "draw" ? "Tied Scorecard!" : `Player ${s.winner} Wins (Lowest Strokes)!`,
            winner: s.winner,
          });
        }
        return;
      }
      const nextTurn = s.turn === 1 ? 2 : 1;
      s.turn = s.balls[nextTurn].holed ? s.turn : nextTurn;
      setHud({
        holeIdx: s.holeIdx,
        turn: s.turn,
        p1Strokes: s.strokes[1],
        p2Strokes: s.strokes[2],
        msg: `P${s.turn}'s turn on ${COURSES[s.holeIdx].name}`,
        winner: null,
      });
    };

    const tick = (now) => {
      const dt = Math.min(0.03, (now - last) / 1000);
      last = now;
      const s = simRef.current;
      s.time += dt;
      const course = COURSES[s.holeIdx];
      const cv = cvRef.current;
      const ctx = cv?.getContext("2d");

      // Update moving obstacles
      for (const m of course.movers) {
        m.y = m.baseY + Math.sin(s.time * m.spd) * m.amp;
      }

      if (s.moving) {
        const b = s.balls[s.turn];
        const r = 10;
        b.x += b.vx * dt;
        b.y += b.vy * dt;

        // Slopes apply force
        for (const sl of course.slopes) {
          if (b.x > sl.x && b.x < sl.x + sl.w && b.y > sl.y && b.y < sl.y + sl.h) {
            b.vx += sl.ax * dt;
            b.vy += sl.ay * dt;
          }
        }

        // Sand friction vs normal grass
        const inSand = course.sands.some((sa) => b.x > sa.x && b.x < sa.x + sa.w && b.y > sa.y && b.y < sa.y + sa.h);
        const drag = inSand ? 0.91 : 0.982;
        b.vx *= Math.pow(drag, dt * 60);
        b.vy *= Math.pow(drag, dt * 60);

        // Outer course borders
        if (b.x < 36 + r) { b.x = 36 + r; b.vx = Math.abs(b.vx) * 0.8; sfx2p.clack(); }
        if (b.x > W - 36 - r) { b.x = W - 36 - r; b.vx = -Math.abs(b.vx) * 0.8; sfx2p.clack(); }
        if (b.y < 36 + r) { b.y = 36 + r; b.vy = Math.abs(b.vy) * 0.8; sfx2p.clack(); }
        if (b.y > H - 36 - r) { b.y = H - 36 - r; b.vy = -Math.abs(b.vy) * 0.8; sfx2p.clack(); }

        // Wall & mover AABB collisions
        for (const w of [...course.walls, ...course.movers]) {
          const cx = Math.max(w.x, Math.min(b.x, w.x + w.w));
          const cy = Math.max(w.y, Math.min(b.y, w.y + w.h));
          const dx = b.x - cx;
          const dy = b.y - cy;
          if (dx * dx + dy * dy < r * r) {
            if (Math.abs(dx) > Math.abs(dy)) b.vx *= -0.82;
            else b.vy *= -0.82;
            b.x += dx * 0.25;
            b.y += dy * 0.25;
            sfx2p.clack();
          }
        }

        // Water hazard penalty
        const inWater = course.waters.some((wa) => b.x > wa.x && b.x < wa.x + wa.w && b.y > wa.y && b.y < wa.y + wa.h);
        if (inWater) {
          sfx2p.foul();
          b.x = b.lastX;
          b.y = b.lastY;
          b.vx = 0;
          b.vy = 0;
          s.strokes[s.turn] += 1;
          s.moving = false;
          advanceHoleOrTurn(s);
        }

        // Hole sink
        const distHole = Math.hypot(b.x - course.hole.x, b.y - course.hole.y);
        if (distHole < 16 && Math.hypot(b.vx, b.vy) < 420) {
          b.holed = true;
          b.vx = 0;
          b.vy = 0;
          s.moving = false;
          sfx2p.score();
          advanceHoleOrTurn(s);
        } else if (Math.hypot(b.vx, b.vy) < 12) {
          b.vx = 0;
          b.vy = 0;
          s.moving = false;
          advanceHoleOrTurn(s);
        }
      }

      if (ctx) {
        // Outer wood border & grass fairway
        ctx.fillStyle = "#5c3d2e";
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = "#4ade80";
        ctx.fillRect(36, 36, W - 72, H - 72);
        ctx.strokeStyle = "#25221f";
        ctx.lineWidth = 3;
        ctx.strokeRect(36, 36, W - 72, H - 72);

        // Checker grass stripes
        ctx.fillStyle = "rgba(255,255,255,0.1)";
        for (let x = 36; x < W - 36; x += 48) {
          if (((x - 36) / 48) % 2 === 0) ctx.fillRect(x, 36, 48, H - 72);
        }

        // Slopes
        for (const sl of course.slopes) {
          ctx.fillStyle = "rgba(34, 197, 94, 0.5)";
          ctx.fillRect(sl.x, sl.y, sl.w, sl.h);
          ctx.strokeStyle = "#166534";
          ctx.strokeRect(sl.x, sl.y, sl.w, sl.h);
          ctx.fillStyle = "#14532d";
          ctx.font = "900 18px Inter, sans-serif";
          ctx.fillText("➜", sl.x + sl.w / 2 - 8, sl.y + sl.h / 2 + 6);
        }

        // Sand bunkers
        for (const sa of course.sands) {
          ctx.fillStyle = "#fde68a";
          ctx.beginPath();
          ctx.roundRect(sa.x, sa.y, sa.w, sa.h, 18);
          ctx.fill();
          ctx.stroke();
        }

        // Water hazards
        for (const wa of course.waters) {
          ctx.fillStyle = "#38bdf8";
          ctx.beginPath();
          ctx.roundRect(wa.x, wa.y, wa.w, wa.h, 16);
          ctx.fill();
          ctx.stroke();
        }

        // Walls & moving obstacles
        for (const w of course.walls) {
          ctx.fillStyle = "#a16207";
          ctx.fillRect(w.x, w.y, w.w, w.h);
          ctx.strokeRect(w.x, w.y, w.w, w.h);
        }
        for (const m of course.movers) {
          ctx.fillStyle = "#ff716c";
          ctx.fillRect(m.x, m.y, m.w, m.h);
          ctx.strokeRect(m.x, m.y, m.w, m.h);
        }

        // Hole & flag
        ctx.fillStyle = "#1c1917";
        ctx.beginPath();
        ctx.arc(course.hole.x, course.hole.y, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#fffaf2";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(course.hole.x, course.hole.y);
        ctx.lineTo(course.hole.x, course.hole.y - 44);
        ctx.stroke();
        ctx.fillStyle = "#ef4444";
        ctx.beginPath();
        ctx.moveTo(course.hole.x, course.hole.y - 44);
        ctx.lineTo(course.hole.x + 22, course.hole.y - 36);
        ctx.lineTo(course.hole.x, course.hole.y - 28);
        ctx.closePath();
        ctx.fill();

        // Balls & aim guide
        for (const p of [1, 2]) {
          const b = s.balls[p];
          if (b.holed) continue;
          if (s.aiming && s.turn === p) {
            const dx = b.x - s.aimPt.x;
            const dy = b.y - s.aimPt.y;
            const len = Math.min(140, Math.hypot(dx, dy));
            const ang = Math.atan2(dy, dx);
            ctx.strokeStyle = "#ffda57";
            ctx.lineWidth = 4;
            ctx.setLineDash([7, 5]);
            ctx.beginPath();
            ctx.moveTo(b.x, b.y);
            ctx.lineTo(b.x + Math.cos(ang) * len, b.y + Math.sin(ang) * len);
            ctx.stroke();
            ctx.setLineDash([]);
          }
          ctx.fillStyle = p === 1 ? "#fffdf6" : "#ffda57";
          ctx.strokeStyle = "#25221f";
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(b.x, b.y, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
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

  const onDown = (e) => {
    const s = simRef.current;
    if (s.moving || s.winner) return;
    const pt = toPt(e);
    const b = s.balls[s.turn];
    if (Math.hypot(pt.x - b.x, pt.y - b.y) < 42) {
      cvRef.current.setPointerCapture(e.pointerId);
      s.aiming = true;
      s.aimPt = pt;
    }
  };

  const onMove = (e) => {
    if (simRef.current.aiming) simRef.current.aimPt = toPt(e);
  };

  const onUp = () => {
    const s = simRef.current;
    if (!s.aiming) return;
    s.aiming = false;
    const b = s.balls[s.turn];
    const dx = b.x - s.aimPt.x;
    const dy = b.y - s.aimPt.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 8) {
      const power = Math.min(720, dist * 5.2);
      const ang = Math.atan2(dy, dx);
      b.lastX = b.x;
      b.lastY = b.y;
      b.vx = Math.cos(ang) * power;
      b.vy = Math.sin(ang) * power;
      s.strokes[s.turn] += 1;
      s.moving = true;
      sfx2p.hit();
    }
  };

  return (
    <div className="tp-board-card" style={{ textAlign: "center" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 8, flexWrap: "wrap" }}>
        <span className={`tp-pill p1 ${hud.turn === 1 && !hud.winner ? "active-turn" : ""}`}>P1 Strokes: {hud.p1Strokes}</span>
        <strong style={{ fontSize: 13 }}>Hole {hud.holeIdx + 1}/{COURSES.length} · {hud.msg}</strong>
        <span className={`tp-pill p2 ${hud.turn === 2 && !hud.winner ? "active-turn" : ""}`}>P2 Strokes: {hud.p2Strokes}</span>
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
      {hud.winner && (
        <button className="tp-btn tp-btn-yellow" style={{ marginTop: 10 }} onClick={onRematch}>
          Play Rematch
        </button>
      )}
    </div>
  );
}
