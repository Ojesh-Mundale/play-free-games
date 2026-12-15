import React, { useEffect, useRef, useState } from "react";

const COLORS = ["#25221f", "#ef4444", "#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ffffff"];

export default function DrawAndGuessOnline({ gameState, room, onAction }) {
  const cvRef = useRef(null);
  const drawingRef = useRef({ active: false, pts: [], strokeId: null, lastFlush: 0 });
  const [color, setColor] = useState("#25221f");
  const [size, setSize] = useState(5);
  const [guess, setGuess] = useState("");

  useEffect(() => {
    const cv = cvRef.current;
    const ctx = cv?.getContext("2d");
    if (!ctx || !gameState) return;
    if (drawingRef.current.active && gameState.isDrawer) return;
    ctx.fillStyle = "#fffdf6";
    ctx.fillRect(0, 0, cv.width, cv.height);
    for (const s of gameState.strokes || []) {
      if (!s.pts?.length) continue;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.size;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(s.pts[0][0], s.pts[0][1]);
      for (let i = 1; i < s.pts.length; i++) ctx.lineTo(s.pts[i][0], s.pts[i][1]);
      ctx.stroke();
    }
  }, [gameState]);

  if (!gameState) return null;

  const toPt = (e) => {
    const r = cvRef.current.getBoundingClientRect();
    return [
      Math.round(((e.clientX - r.left) * 560) / r.width),
      Math.round(((e.clientY - r.top) * 340) / r.height),
    ];
  };

  const startDraw = (e) => {
    if (!gameState.isDrawer) return;
    cvRef.current.setPointerCapture(e.pointerId);
    drawingRef.current = {
      active: true,
      pts: [toPt(e)],
      strokeId: `s-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      lastFlush: performance.now(),
    };
  };

  const moveDraw = (e) => {
    if (!drawingRef.current.active || !gameState.isDrawer) return;
    const pt = toPt(e);
    const pts = drawingRef.current.pts;
    const prev = pts[pts.length - 1];
    pts.push(pt);
    const ctx = cvRef.current.getContext("2d");
    ctx.strokeStyle = color;
    ctx.lineWidth = size;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(prev[0], prev[1]);
    ctx.lineTo(pt[0], pt[1]);
    ctx.stroke();

    const now = performance.now();
    if (now - drawingRef.current.lastFlush > 85) {
      drawingRef.current.lastFlush = now;
      onAction({ type: "stroke", strokeId: drawingRef.current.strokeId, color, size, pts: [...pts] });
    }
  };

  const endDraw = () => {
    if (!drawingRef.current.active) return;
    drawingRef.current.active = false;
    if (drawingRef.current.pts.length > 0) {
      onAction({ type: "stroke", strokeId: drawingRef.current.strokeId, color, size, pts: drawingRef.current.pts });
    }
    drawingRef.current.pts = [];
  };

  const sendGuess = (e) => {
    e.preventDefault();
    if (!guess.trim()) return;
    onAction({ type: "guess", text: guess.trim() });
    setGuess("");
  };

  return (
    <div className="on-card">
      <div className="on-row" style={{ justifyContent: "space-between", marginBottom: 10 }}>
        <span className="on-pill">Round {gameState.round}/{gameState.totalRounds}</span>
        <strong style={{ fontSize: 16, letterSpacing: 1.5 }}>
          {gameState.isDrawer ? `Draw: ${gameState.wordHint.toUpperCase()}` : `Word: ${gameState.wordHint}`}
        </strong>
        <span className="on-pill" style={{ background: "#ffda57" }}>{gameState.timeLeft}s</span>
      </div>

      <div className="on-grid-2">
        <div>
          <canvas
            ref={cvRef}
            width={560}
            height={340}
            style={{
              width: "100%",
              height: "auto",
              borderRadius: 12,
              border: "2.5px solid #25221f",
              touchAction: "none",
              background: "#fffdf6",
              cursor: gameState.isDrawer ? "crosshair" : "default",
            }}
            onPointerDown={startDraw}
            onPointerMove={moveDraw}
            onPointerUp={endDraw}
            onPointerCancel={endDraw}
          />
          {gameState.isDrawer ? (
            <div className="on-row" style={{ marginTop: 8 }}>
              {COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => setColor(c)}
                  aria-label={`Color ${c}`}
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: "50%",
                    background: c,
                    border: color === c ? "3px solid #ffda57" : "2px solid #25221f",
                    outline: color === c ? "2px solid #25221f" : "none",
                  }}
                />
              ))}
              {[4, 9, 15].map((s) => (
                <button key={s} className={`on-btn ${size === s ? "on-btn-yellow" : ""}`} onClick={() => setSize(s)}>
                  {s}px
                </button>
              ))}
              <button className="on-btn on-btn-coral" onClick={() => onAction({ type: "clear" })}>
                Clear
              </button>
            </div>
          ) : (
            <p style={{ marginTop: 8, fontSize: 13 }}>
              <strong>{gameState.drawerName}</strong> is drawing — type your guess in chat!
            </p>
          )}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div
            style={{
              flex: 1,
              minHeight: 200,
              maxHeight: 290,
              overflowY: "auto",
              border: "2px solid var(--edge)",
              borderRadius: 10,
              padding: 10,
              background: "var(--paper)",
              fontSize: 13,
            }}
          >
            {(gameState.chat || []).map((c, idx) => (
              <div key={idx} style={{ marginBottom: 4 }}>
                <strong>{c.author}:</strong> {c.text}
              </div>
            ))}
          </div>
          {!gameState.isDrawer && (
            <form onSubmit={sendGuess} className="on-row">
              <input
                className="on-input"
                style={{ flex: 1 }}
                placeholder="Type your guess..."
                value={guess}
                onChange={(e) => setGuess(e.target.value)}
              />
              <button className="on-btn on-btn-yellow" type="submit">Guess</button>
            </form>
          )}
          <div className="on-row">
            {room.players.map((p) => (
              <span key={p.sessionId} className="on-pill">
                {p.nickname}: {gameState.scores?.[p.sessionId] || 0}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
