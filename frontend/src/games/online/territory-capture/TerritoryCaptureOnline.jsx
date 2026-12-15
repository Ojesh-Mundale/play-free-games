import React, { useEffect, useRef } from "react";

export default function TerritoryCaptureOnline({ gameState, room, onAction }) {
  const cvRef = useRef(null);

  useEffect(() => {
    const onKD = (e) => {
      const k = e.key.toLowerCase();
      if (k === "w" || k === "arrowup") { e.preventDefault(); onAction({ type: "dir", dx: 0, dy: -1 }); }
      if (k === "s" || k === "arrowdown") { e.preventDefault(); onAction({ type: "dir", dx: 0, dy: 1 }); }
      if (k === "a" || k === "arrowleft") { e.preventDefault(); onAction({ type: "dir", dx: -1, dy: 0 }); }
      if (k === "d" || k === "arrowright") { e.preventDefault(); onAction({ type: "dir", dx: 1, dy: 0 }); }
    };
    window.addEventListener("keydown", onKD);
    return () => window.removeEventListener("keydown", onKD);
  }, [onAction]);

  useEffect(() => {
    const cv = cvRef.current;
    const ctx = cv?.getContext("2d");
    if (!ctx || !gameState) return;
    const G = gameState.GRID || 24;
    const cell = cv.width / G;

    ctx.fillStyle = "#fffdf6";
    ctx.fillRect(0, 0, cv.width, cv.height);

    for (let r = 0; r < G; r++) {
      for (let c = 0; c < G; c++) {
        const owner = gameState.grid?.[r]?.[c];
        if (owner && gameState.units?.[owner]) {
          ctx.fillStyle = gameState.units[owner].color;
          ctx.globalAlpha = 0.5;
          ctx.fillRect(c * cell, r * cell, cell, cell);
          ctx.globalAlpha = 1;
        }
        ctx.strokeStyle = "rgba(37,34,31,0.1)";
        ctx.strokeRect(c * cell, r * cell, cell, cell);
      }
    }

    for (const u of Object.values(gameState.units || {})) {
      ctx.fillStyle = u.color;
      for (const [tx, ty] of u.trail || []) {
        ctx.fillRect(tx * cell + 3, ty * cell + 3, cell - 6, cell - 6);
      }
      ctx.strokeStyle = "#25221f";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(u.x * cell + cell / 2, u.y * cell + cell / 2, cell * 0.44, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }, [gameState]);

  if (!gameState) return null;

  return (
    <div className="on-card" style={{ textAlign: "center" }}>
      <div className="on-row" style={{ justifyContent: "space-between", marginBottom: 8 }}>
        <strong>Loop back into your territory to capture tiles!</strong>
        <span className="on-pill" style={{ background: "#ffda57" }}>{gameState.timeLeft}s</span>
      </div>
      <canvas ref={cvRef} width={480} height={480} style={{ width: "min(100%, 460px)", height: "auto", borderRadius: 12, border: "2.5px solid #25221f" }} />
      <div className="on-dpad" aria-label="Touch Directional Controls">
        <span />
        <button className="on-btn on-btn-mint" onPointerDown={() => onAction({ type: "dir", dx: 0, dy: -1 })}>↑</button>
        <span />
        <button className="on-btn on-btn-mint" onPointerDown={() => onAction({ type: "dir", dx: -1, dy: 0 })}>←</button>
        <button className="on-btn on-btn-mint" onPointerDown={() => onAction({ type: "dir", dx: 0, dy: 1 })}>↓</button>
        <button className="on-btn on-btn-mint" onPointerDown={() => onAction({ type: "dir", dx: 1, dy: 0 })}>→</button>
      </div>
      <div className="on-row" style={{ justifyContent: "center", marginTop: 8 }}>
        {room.players.map((p) => (
          <span key={p.sessionId} className="on-pill">
            {p.nickname}: {gameState.scores?.[p.sessionId] || 0} tiles
          </span>
        ))}
      </div>
    </div>
  );
}
