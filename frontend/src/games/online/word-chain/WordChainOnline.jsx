import React, { useState } from "react";

export default function WordChainOnline({ gameState, room, sessionId, onAction }) {
  const [word, setWord] = useState("");
  const [err, setErr] = useState("");
  if (!gameState) return null;

  const isMyTurn = gameState.turnPlayerId === sessionId;

  const submit = (e) => {
    e.preventDefault();
    setErr("");
    onAction({ type: "word", word: word.trim() }, (res) => {
      if (res?.ok === false) setErr(res.error || "Invalid word");
      else setWord("");
    });
  };

  return (
    <div className="on-card" style={{ textAlign: "center" }}>
      <div className="on-row" style={{ justifyContent: "space-between", marginBottom: 12 }}>
        <span className="on-pill">Turn: {gameState.turnPlayerName}</span>
        <span className="on-pill" style={{ background: "#ffda57" }}>{gameState.timeLeft}s</span>
      </div>

      <div
        style={{
          padding: 20,
          borderRadius: 14,
          border: "3px solid #25221f",
          background: "#a1edcf",
          color: "#25221f",
          marginBottom: 14,
        }}
      >
        <div style={{ fontSize: 13, fontWeight: 800 }}>CURRENT WORD</div>
        <div style={{ fontSize: 34, fontWeight: 900, letterSpacing: 2 }}>
          {gameState.currentWord.toUpperCase()}
        </div>
        <div style={{ fontSize: 15, fontWeight: 800, marginTop: 6 }}>
          Next word must start with:{" "}
          <span className="on-pill" style={{ background: "#ffda57", fontSize: 16 }}>
            {gameState.requiredLetter}
          </span>
        </div>
      </div>

      {isMyTurn ? (
        <form onSubmit={submit} className="on-row" style={{ justifyContent: "center", marginBottom: 10 }}>
          <input
            className="on-input"
            style={{ maxWidth: 280 }}
            placeholder={`Word starting with ${gameState.requiredLetter}...`}
            value={word}
            onChange={(e) => setWord(e.target.value)}
            autoFocus
          />
          <button className="on-btn on-btn-yellow" type="submit">Play Word</button>
        </form>
      ) : (
        <p style={{ marginBottom: 10 }}>Waiting for <strong>{gameState.turnPlayerName}</strong>...</p>
      )}
      {err && <p style={{ color: "#ef4444", fontWeight: 700, fontSize: 13 }}>{err}</p>}
      <p style={{ fontSize: 13, color: "var(--soft)" }}>{gameState.lastMsg}</p>

      <div className="on-row" style={{ justifyContent: "center", marginTop: 10 }}>
        {(gameState.usedWords || []).map((w, i) => (
          <span key={i} className="on-pill">{w}</span>
        ))}
      </div>
      <div className="on-row" style={{ justifyContent: "center", marginTop: 12 }}>
        {room.players.map((p) => (
          <span key={p.sessionId} className="on-pill" style={{ background: "#d4c0ff" }}>
            {p.nickname}: {gameState.scores?.[p.sessionId] || 0}
          </span>
        ))}
      </div>
    </div>
  );
}
