import React, { useState } from "react";

const COLORS = ["#ff716c", "#ffda57", "#7ff0c7", "#82bfff"];

export default function BlindBuilderOnline({ gameState, onAction }) {
  const [color, setColor] = useState(COLORS[0]);
  const [clue, setClue] = useState("");
  if (!gameState) return null;

  const isArchitect = gameState.role === "architect";
  const cells = isArchitect ? gameState.target || [] : gameState.placed || [];

  const sendClue = (e) => {
    e.preventDefault();
    if (!clue.trim()) return;
    onAction({ type: "clue", text: clue.trim() });
    setClue("");
  };

  return (
    <div className="on-card">
      <div className="on-row" style={{ justifyContent: "space-between", marginBottom: 12 }}>
        <span className="on-pill" style={{ background: isArchitect ? "#d4c0ff" : "#a1edcf" }}>
          Role: {isArchitect ? "ARCHITECT (Describe!)" : "BUILDER (Reconstruct!)"}
        </span>
        <span className="on-pill" style={{ background: "#ffda57" }}>{gameState.timeLeft}s</span>
      </div>

      <div className="on-grid-2">
        <div style={{ textAlign: "center" }}>
          <strong style={{ display: "block", marginBottom: 8 }}>
            {isArchitect ? "Blueprint (Only You See This)" : "Your Build Grid (Tap Cells)"}
          </strong>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(4, min(16vw, 66px))",
              gap: 6,
              justifyContent: "center",
            }}
          >
            {Array.from({ length: 16 }).map((_, idx) => {
              const x = idx % 4, y = Math.floor(idx / 4);
              const block = cells.find((c) => c.x === x && c.y === y);
              return (
                <button
                  key={idx}
                  disabled={isArchitect}
                  onClick={() => onAction({ type: "toggleCell", x, y, color })}
                  style={{
                    height: "min(16vw, 66px)",
                    borderRadius: 8,
                    border: "2.5px solid #25221f",
                    background: block ? block.color : "#fffdf6",
                    fontSize: 11,
                    fontWeight: 700,
                    color: "#25221f",
                  }}
                >
                  {`${x + 1},${y + 1}`}
                </button>
              );
            })}
          </div>
          {!isArchitect && (
            <div className="on-row" style={{ justifyContent: "center", marginTop: 10 }}>
              {COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => setColor(c)}
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 8,
                    background: c,
                    border: color === c ? "3px solid #25221f" : "1.5px solid #25221f",
                    boxShadow: color === c ? "2px 2px 0 #25221f" : "none",
                  }}
                />
              ))}
            </div>
          )}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <strong>{isArchitect ? "Live Partner Build Progress" : "Architect's Clues"}</strong>
          {isArchitect && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 34px)", gap: 4 }}>
              {Array.from({ length: 16 }).map((_, idx) => {
                const x = idx % 4, y = Math.floor(idx / 4);
                const block = (gameState.placed || []).find((c) => c.x === x && c.y === y);
                return (
                  <div
                    key={idx}
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 6,
                      border: "1.5px solid #25221f",
                      background: block ? block.color : "#fffdf6",
                    }}
                  />
                );
              })}
            </div>
          )}
          <div
            style={{
              flex: 1,
              minHeight: 150,
              maxHeight: 220,
              overflowY: "auto",
              border: "2px solid var(--edge)",
              borderRadius: 10,
              padding: 10,
              background: "var(--paper)",
              fontSize: 13,
            }}
          >
            {(gameState.clues || []).map((c, i) => (
              <div key={i} style={{ marginBottom: 4 }}>• {c}</div>
            ))}
          </div>
          {isArchitect && (
            <form onSubmit={sendClue} className="on-row">
              <input
                className="on-input"
                style={{ flex: 1 }}
                placeholder="Describe row, column & color..."
                value={clue}
                onChange={(e) => setClue(e.target.value)}
              />
              <button className="on-btn on-btn-yellow" type="submit">Send</button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
