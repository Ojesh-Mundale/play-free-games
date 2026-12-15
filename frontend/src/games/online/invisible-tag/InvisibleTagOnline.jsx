import React, { useEffect, useRef } from "react";

const W = 640;
const H = 380;

export default function InvisibleTagOnline({ gameState, room, sessionId, onAction }) {
  const cvRef = useRef(null);

  useEffect(() => {
    const onKD = (e) => {
      const k = e.key.toLowerCase();
      let dx = 0, dy = 0;
      if (k === "w" || k === "arrowup") dy = -1;
      if (k === "s" || k === "arrowdown") dy = 1;
      if (k === "a" || k === "arrowleft") dx = -1;
      if (k === "d" || k === "arrowright") dx = 1;
      if (dx || dy) {
        e.preventDefault();
        onAction({ type: "move", dx, dy });
      }
    };
    window.addEventListener("keydown", onKD);
    return () => window.removeEventListener("keydown", onKD);
  }, [onAction]);

  useEffect(() => {
    const cv = cvRef.current;
    const ctx = cv?.getContext("2d");
    if (!ctx || !gameState) return;
    ctx.fillStyle = "#1e1b4b";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "rgba(255,255,255,0.08)";
    for (let x = 0; x < W; x += 40) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 0; y < H; y += 40) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    for (const [id, av] of Object.entries(gameState.avatars || {})) {
      if (!av.visible || av.x == null) continue;
      const isIt = id === gameState.itId;
      ctx.fillStyle = av.color || "#7ff0c7";
      ctx.strokeStyle = isIt ? "#ffda57" : "#ffffff";
      ctx.lineWidth = isIt ? 4 : 2.5;
      ctx.beginPath();
      ctx.arc(av.x, av.y, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fffaf2";
      ctx.font = "bold 11px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(isIt ? `${av.nickname} (IT)` : av.nickname, av.x, av.y - 22);
    }
  }, [gameState]);

  if (!gameState) return null;
  const amIt = gameState.itId === sessionId;

  return (
    <div className="on-card" style={{ textAlign: "center" }}>
      <div className="on-row" style={{ justifyContent: "space-between", marginBottom: 8 }}>
        <span className="on-pill" style={{ background: amIt ? "#ff786b" : "#a1edcf" }}>
          {amIt ? "YOU ARE IT! Chase movers!" : "STOP moving to vanish!"}
        </span>
        <span className="on-pill" style={{ background: "#ffda57" }}>{gameState.timeLeft}s</span>
      </div>
      <canvas ref={cvRef} width={W} height={H} style={{ width: "100%", maxWidth: 640, height: "auto", borderRadius: 12, border: "2.5px solid #25221f" }} />
      <div className="on-dpad" aria-label="Touch Directional Controls">
        <span />
        <button className="on-btn on-btn-yellow" onPointerDown={() => onAction({ type: "move", dx: 0, dy: -1 })}>↑</button>
        <span />
        <button className="on-btn on-btn-yellow" onPointerDown={() => onAction({ type: "move", dx: -1, dy: 0 })}>←</button>
        <button className="on-btn on-btn-yellow" onPointerDown={() => onAction({ type: "move", dx: 0, dy: 1 })}>↓</button>
        <button className="on-btn on-btn-yellow" onPointerDown={() => onAction({ type: "move", dx: 1, dy: 0 })}>→</button>
      </div>
      <div className="on-row" style={{ justifyContent: "center", marginTop: 8 }}>
        {room.players.map((p) => (
          <span key={p.sessionId} className="on-pill">
            {p.nickname}: {gameState.scores?.[p.sessionId] || 0}
          </span>
        ))}
      </div>
    </div>
  );
}
