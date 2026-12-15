import React, { useState } from "react";

export default function TypingBattleOnline({ gameState, room, onAction }) {
  const [typed, setTyped] = useState("");
  if (!gameState) return null;

  const handleChange = (e) => {
    const val = e.target.value;
    setTyped(val);
    onAction({ type: "type", text: val });
  };

  return (
    <div className="on-card">
      <div className="on-row" style={{ justifyContent: "space-between", marginBottom: 12 }}>
        <strong>Type the sentence as fast &amp; accurately as possible!</strong>
        <span className="on-pill" style={{ background: "#ffda57" }}>{gameState.timeLeft}s</span>
      </div>

      <div
        style={{
          padding: 14,
          borderRadius: 10,
          border: "2px solid var(--edge)",
          background: "var(--paper)",
          fontSize: 18,
          lineHeight: 1.5,
          marginBottom: 12,
          fontFamily: "monospace",
        }}
      >
        {gameState.prompt.split("").map((ch, i) => {
          let bg = "transparent";
          let col = "inherit";
          if (i < typed.length) {
            if (typed[i] === ch) { bg = "#a1edcf"; col = "#25221f"; }
            else { bg = "#ff786b"; col = "#25221f"; }
          }
          return (
            <span key={i} style={{ background: bg, color: col, borderRadius: 3 }}>
              {ch}
            </span>
          );
        })}
      </div>

      <input
        className="on-input"
        style={{ fontSize: 16, fontFamily: "monospace", marginBottom: 16 }}
        placeholder="Start typing here..."
        value={typed}
        onChange={handleChange}
        autoFocus
      />

      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {room.players.map((p) => {
          const pr = gameState.progress?.[p.sessionId] || { chars: 0, wpm: 0, acc: 100 };
          const pct = Math.min(100, Math.round((pr.chars / gameState.prompt.length) * 100));
          return (
            <div key={p.sessionId}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, fontWeight: 700, marginBottom: 3 }}>
                <span>{p.nickname}</span>
                <span>{pr.wpm} WPM · {pr.acc}% acc · {pct}%</span>
              </div>
              <div style={{ height: 14, borderRadius: 99, border: "2px solid #25221f", background: "#e2e8f0", overflow: "hidden" }}>
                <div style={{ width: `${pct}%`, height: "100%", background: pr.done ? "#4ade80" : "#ffda57", transition: "width 0.1s" }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
