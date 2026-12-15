import React, { useEffect, useRef } from "react";

const W = 640;
const H = 360;

export default function MiniGolfOnlineGame({ gameState, room, sessionId, onAction }) {
  const cvRef = useRef(null);
  const stateRef = useRef(gameState);
  stateRef.current = gameState;
  const dragRef = useRef({ active: false, aimX: 0, aimY: 0 });

  useEffect(() => {
    let raf = 0;
    const render = () => {
      const cv = cvRef.current;
      const ctx = cv?.getContext("2d");
      const gs = stateRef.current;
      if (ctx && gs) {
        const hole = gs.hole;
        ctx.fillStyle = "#5c3d2e";
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = "#4ade80";
        ctx.fillRect(16, 16, W - 32, H - 32);
        ctx.strokeStyle = "#25221f";
        ctx.lineWidth = 3;
        ctx.strokeRect(16, 16, W - 32, H - 32);

        for (const w of hole.walls || []) {
          ctx.fillStyle = "#a16207";
          ctx.fillRect(w.x, w.y, w.w, w.h);
          ctx.strokeRect(w.x, w.y, w.w, w.h);
        }

        ctx.fillStyle = "#1c1917";
        ctx.beginPath();
        ctx.arc(hole.hole.x, hole.hole.y, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#fffaf2";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(hole.hole.x, hole.hole.y);
        ctx.lineTo(hole.hole.x, hole.hole.y - 36);
        ctx.stroke();
        ctx.fillStyle = "#ef4444";
        ctx.beginPath();
        ctx.moveTo(hole.hole.x, hole.hole.y - 36);
        ctx.lineTo(hole.hole.x + 18, hole.hole.y - 29);
        ctx.lineTo(hole.hole.x, hole.hole.y - 22);
        ctx.closePath();
        ctx.fill();

        const myBall = gs.balls?.[sessionId];
        if (dragRef.current.active && myBall && !myBall.holed) {
          const dx = myBall.x - dragRef.current.aimX;
          const dy = myBall.y - dragRef.current.aimY;
          ctx.strokeStyle = "#ffda57";
          ctx.lineWidth = 4;
          ctx.setLineDash([6, 4]);
          ctx.beginPath();
          ctx.moveTo(myBall.x, myBall.y);
          ctx.lineTo(myBall.x + dx, myBall.y + dy);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        for (const [sid, b] of Object.entries(gs.balls || {})) {
          if (b.holed) continue;
          ctx.fillStyle = b.color || "#fffdf6";
          ctx.strokeStyle = sid === sessionId ? "#ffda57" : "#25221f";
          ctx.lineWidth = sid === sessionId ? 3.5 : 2.2;
          ctx.beginPath();
          ctx.arc(b.x, b.y, 9, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [sessionId]);

  if (!gameState) return null;

  const toPt = (e) => {
    const r = cvRef.current.getBoundingClientRect();
    return { x: ((e.clientX - r.left) * W) / r.width, y: ((e.clientY - r.top) * H) / r.height };
  };

  return (
    <div className="on-card" style={{ textAlign: "center" }}>
      <div className="on-row" style={{ justifyContent: "space-between", marginBottom: 10 }}>
        <span className="on-pill">Hole {gameState.holeIdx + 1}/{gameState.totalHoles}</span>
        <strong>Drag back from your ball to putt!</strong>
        <span className="on-pill" style={{ background: "#ffda57" }}>{gameState.timeLeft}s</span>
      </div>
      <canvas
        ref={cvRef}
        width={W}
        height={H}
        style={{ width: "100%", maxWidth: 680, height: "auto", borderRadius: 12, border: "2.5px solid #25221f", touchAction: "none" }}
        onPointerDown={(e) => {
          const b = gameState.balls?.[sessionId];
          if (!b || b.holed) return;
          const pt = toPt(e);
          if (Math.hypot(pt.x - b.x, pt.y - b.y) < 44) {
            cvRef.current.setPointerCapture(e.pointerId);
            dragRef.current = { active: true, aimX: pt.x, aimY: pt.y };
          }
        }}
        onPointerMove={(e) => {
          if (!dragRef.current.active) return;
          const pt = toPt(e);
          dragRef.current.aimX = pt.x;
          dragRef.current.aimY = pt.y;
        }}
        onPointerUp={() => {
          if (!dragRef.current.active) return;
          dragRef.current.active = false;
          const b = gameState.balls?.[sessionId];
          if (!b) return;
          const dx = b.x - dragRef.current.aimX;
          const dy = b.y - dragRef.current.aimY;
          if (Math.hypot(dx, dy) > 8) {
            onAction({ type: "putt", vx: dx * 3.8, vy: dy * 3.8 });
          }
        }}
      />
      <div className="on-row" style={{ justifyContent: "center", marginTop: 10 }}>
        {room.players.map((p) => (
          <span key={p.sessionId} className="on-pill">
            {p.nickname}: {gameState.scores?.[p.sessionId] || 0} pts ({gameState.balls?.[p.sessionId]?.strokes || 0} strokes)
          </span>
        ))}
      </div>
    </div>
  );
}
