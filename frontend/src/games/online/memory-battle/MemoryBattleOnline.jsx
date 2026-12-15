import React, { useEffect, useState } from "react";

const TILE_COLS = ["#ff716c", "#ffda57", "#7ff0c7", "#82bfff", "#d4c0ff", "#fb923c", "#4ade80", "#f472b6", "#38bdf8"];

export default function MemoryBattleOnline({ gameState, room, onAction }) {
  const [inputSeq, setInputSeq] = useState([]);
  const [litTile, setLitTile] = useState(-1);

  useEffect(() => {
    if (!gameState) return;
    if (gameState.phase === "memorize") {
      setInputSeq([]);
      let idx = 0;
      const timer = setInterval(() => {
        if (idx < gameState.sequence.length) {
          setLitTile(gameState.sequence[idx]);
          setTimeout(() => setLitTile(-1), 420);
          idx++;
        } else {
          clearInterval(timer);
        }
      }, 650);
      return () => clearInterval(timer);
    }
  }, [gameState?.round, gameState?.phase]);

  if (!gameState) return null;

  const tapTile = (i) => {
    if (gameState.phase !== "input" || gameState.submitted) return;
    const next = [...inputSeq, i];
    setInputSeq(next);
    setLitTile(i);
    setTimeout(() => setLitTile(-1), 180);
    if (next.length >= gameState.seqLength) {
      onAction({ type: "submit", sequence: next });
    }
  };

  return (
    <div className="on-card" style={{ textAlign: "center" }}>
      <div className="on-row" style={{ justifyContent: "space-between", marginBottom: 12 }}>
        <span className="on-pill">Round {gameState.round}/{gameState.maxRounds}</span>
        <strong>
          {gameState.phase === "memorize"
            ? "Watch the pattern carefully!"
            : gameState.submitted
              ? "Sequence submitted! Waiting..."
              : `Repeat ${gameState.seqLength} tiles (${inputSeq.length}/${gameState.seqLength})`}
        </strong>
        <span className="on-pill" style={{ background: "#ffda57" }}>{gameState.timeLeft}s</span>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, min(22vw, 96px))",
          gap: 10,
          justifyContent: "center",
          margin: "12px auto",
        }}
      >
        {TILE_COLS.map((c, i) => (
          <button
            key={i}
            onClick={() => tapTile(i)}
            style={{
              height: "min(22vw, 96px)",
              borderRadius: 14,
              border: "3px solid #25221f",
              background: litTile === i ? "#ffda57" : c,
              opacity: litTile === i ? 1 : 0.65,
              transform: litTile === i ? "scale(1.06)" : "scale(1)",
              boxShadow: "4px 4px 0 #25221f",
              fontSize: 22,
              fontWeight: 900,
              color: "#25221f",
            }}
          >
            {i + 1}
          </button>
        ))}
      </div>

      <div className="on-row" style={{ justifyContent: "center", marginTop: 12 }}>
        {room.players.map((p) => (
          <span key={p.sessionId} className="on-pill">
            {p.nickname}: {gameState.scores?.[p.sessionId] || 0}
          </span>
        ))}
      </div>
    </div>
  );
}
