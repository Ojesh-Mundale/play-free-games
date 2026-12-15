import React from "react";

export default function BrainBattleOnline({ gameState, room, onAction }) {
  if (!gameState || !gameState.question) return null;

  return (
    <div className="on-card" style={{ textAlign: "center" }}>
      <div className="on-row" style={{ justifyContent: "space-between", marginBottom: 12 }}>
        <span className="on-pill">Question {gameState.qIndex + 1}/{gameState.total}</span>
        <span className="on-pill" style={{ background: "#ffda57" }}>{gameState.timeLeft}s</span>
      </div>

      <h3 style={{ fontSize: 22, fontWeight: 800, margin: "10px 0 18px" }}>
        {gameState.question.q}
      </h3>

      <div className="on-grid-2">
        {gameState.question.opts.map((opt, idx) => (
          <button
            key={idx}
            className={`on-btn ${gameState.answered ? "" : "on-btn-yellow"}`}
            disabled={gameState.answered}
            style={{ padding: 16, fontSize: 16 }}
            onClick={() => onAction({ type: "answer", choice: idx })}
          >
            {["A", "B", "C", "D"][idx]}. {opt}
          </button>
        ))}
      </div>

      {gameState.answered && (
        <p style={{ marginTop: 12, fontWeight: 700 }}>Answer locked! Waiting for opponents...</p>
      )}

      <div className="on-row" style={{ justifyContent: "center", marginTop: 16 }}>
        {room.players.map((p) => (
          <span key={p.sessionId} className="on-pill" style={{ background: "#d4c0ff" }}>
            {p.nickname}: {gameState.scores?.[p.sessionId] || 0}
          </span>
        ))}
      </div>
    </div>
  );
}
