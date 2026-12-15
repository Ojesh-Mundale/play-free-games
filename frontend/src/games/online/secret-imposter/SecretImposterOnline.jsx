import React, { useState } from "react";

export default function SecretImposterOnline({ gameState, room, sessionId, onAction }) {
  const [clue, setClue] = useState("");
  if (!gameState) return null;

  const submitClue = (e) => {
    e.preventDefault();
    if (!clue.trim()) return;
    onAction({ type: "clue", text: clue.trim() });
    setClue("");
  };

  return (
    <div className="on-card">
      <div className="on-row" style={{ justifyContent: "space-between", marginBottom: 12 }}>
        <span className="on-pill">Topic: {gameState.topic}</span>
        <span className="on-pill" style={{ background: gameState.isImposter ? "#ff786b" : "#a1edcf" }}>
          {gameState.secretWord}
        </span>
        <span className="on-pill" style={{ background: "#ffda57" }}>
          {gameState.phase.toUpperCase()} · {gameState.timeLeft}s
        </span>
      </div>

      {gameState.phase === "clues" && (
        <>
          <p style={{ fontSize: 14, marginBottom: 10 }}>
            {gameState.isImposter
              ? "Blend in! Read others' clues and give a plausible 1-word clue without knowing the secret word."
              : "Give a subtle 1-word clue that proves you know the secret word without giving it away to the Imposter."}
          </p>
          {!gameState.clues?.[sessionId] ? (
            <form onSubmit={submitClue} className="on-row" style={{ marginBottom: 14 }}>
              <input
                className="on-input"
                style={{ flex: 1 }}
                placeholder="Enter your 1-word clue..."
                maxLength={28}
                value={clue}
                onChange={(e) => setClue(e.target.value)}
              />
              <button className="on-btn on-btn-yellow" type="submit">Submit Clue</button>
            </form>
          ) : (
            <p><strong>Clue submitted!</strong> Waiting for remaining players...</p>
          )}
        </>
      )}

      <div className="on-grid-2" style={{ marginTop: 10 }}>
        {room.players.map((p) => (
          <div key={p.sessionId} className="on-player-row">
            <div>
              <strong>{p.nickname}</strong>
              <div style={{ fontSize: 13, color: "var(--soft)" }}>
                Clue: <strong>{gameState.clues?.[p.sessionId] || "..."}</strong>
              </div>
            </div>
            {gameState.phase === "voting" && !gameState.votes?.[sessionId] && (
              <button
                className="on-btn on-btn-coral"
                onClick={() => onAction({ type: "vote", targetId: p.sessionId })}
              >
                Vote
              </button>
            )}
            {gameState.phase === "voting" && gameState.votes?.[sessionId] && (
              <span className="on-pill">Voted</span>
            )}
          </div>
        ))}
      </div>

      {gameState.phase === "reveal" && (
        <div
          style={{
            marginTop: 16,
            padding: 16,
            borderRadius: 12,
            border: "2.5px solid #25221f",
            background: "#ffda57",
            color: "#25221f",
            textAlign: "center",
            fontWeight: 800,
          }}
        >
          {gameState.revealResult} · Secret Word was "{gameState.secretWord}"
        </div>
      )}
    </div>
  );
}
