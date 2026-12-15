import React, { useState } from "react";
import { sfx2p } from "../shared/sfx";

function createState(size) {
  return {
    size,
    hLines: Array.from({ length: size + 1 }, () => Array(size).fill(0)),
    vLines: Array.from({ length: size }, () => Array(size + 1).fill(0)),
    boxes: Array.from({ length: size }, () => Array(size).fill(0)),
  };
}

export default function DotsAndBoxesGame({ onMatchEnd, onRematch, onlineRole = null, syncedState = null, onSyncState = null }) {
  const [size, setSize] = useState(4);
  const [state, setState] = useState(() => createState(4));
  const [turn, setTurn] = useState(1);
  const [scores, setScores] = useState({ 1: 0, 2: 0 });
  const [done, setDone] = useState(false);

  React.useEffect(() => {
    if (syncedState?.state) {
      setSize(syncedState.size);
      setState(syncedState.state);
      setTurn(syncedState.turn);
      setScores(syncedState.scores);
      setDone(Boolean(syncedState.done));
    }
  }, [syncedState]);

  const changeSize = (nextSize) => {
    if (onlineRole && onlineRole !== 1) return;
    const ns = createState(nextSize);
    setSize(nextSize);
    setState(ns);
    setTurn(1);
    setScores({ 1: 0, 2: 0 });
    setDone(false);
    onSyncState?.({ size: nextSize, state: ns, turn: 1, scores: { 1: 0, 2: 0 }, done: false });
  };

  const claimLine = (kind, r, c) => {
    if (done) return;
    if (onlineRole && turn !== onlineRole) return;
    if (kind === "h" && state.hLines[r][c]) return;
    if (kind === "v" && state.vLines[r][c]) return;

    const hLines = state.hLines.map((row) => [...row]);
    const vLines = state.vLines.map((row) => [...row]);
    const boxes = state.boxes.map((row) => [...row]);

    if (kind === "h") hLines[r][c] = turn;
    else vLines[r][c] = turn;

    let gained = 0;
    for (let br = 0; br < size; br++) {
      for (let bc = 0; bc < size; bc++) {
        if (
          !boxes[br][bc] &&
          hLines[br][bc] &&
          hLines[br + 1][bc] &&
          vLines[br][bc] &&
          vLines[br][bc + 1]
        ) {
          boxes[br][bc] = turn;
          gained += 1;
        }
      }
    }

    const nextScores = { ...scores, [turn]: scores[turn] + gained };
    const nextGrid = { size, hLines, vLines, boxes };
    setState(nextGrid);
    setScores(nextScores);

    const totalClaimed = nextScores[1] + nextScores[2];
    const isDone = totalClaimed === size * size;
    const nextTurn = isDone || gained > 0 ? turn : turn === 1 ? 2 : 1;
    onSyncState?.({ size, state: nextGrid, turn: nextTurn, scores: nextScores, done: isDone });

    if (isDone) {
      setDone(true);
      sfx2p.win();
      onMatchEnd?.(nextScores[1] > nextScores[2] ? 1 : nextScores[2] > nextScores[1] ? 2 : "draw");
    } else if (gained > 0) {
      sfx2p.score();
    } else {
      sfx2p.clack();
      setTurn(nextTurn);
    }
  };

  const cellPx = size === 5 ? 52 : size === 4 ? 64 : 78;
  const boardPx = size * cellPx + 24;

  return (
    <div className="tp-board-card" style={{ textAlign: "center" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 10, flexWrap: "wrap" }}>
        <span className={`tp-pill p1 ${turn === 1 && !done ? "active-turn" : ""}`}>P1: {scores[1]}</span>
        <div style={{ display: "flex", gap: 6 }}>
          {[3, 4, 5].map((s) => (
            <button key={s} className={`tp-btn ${size === s ? "tp-btn-yellow" : ""}`} onClick={() => changeSize(s)}>
              {s}×{s}
            </button>
          ))}
        </div>
        <span className={`tp-pill p2 ${turn === 2 && !done ? "active-turn" : ""}`}>P2: {scores[2]}</span>
      </div>

      <svg width={boardPx} height={boardPx} viewBox={`0 0 ${boardPx} ${boardPx}`} style={{ maxWidth: "100%", height: "auto" }}>
        {state.boxes.map((row, r) =>
          row.map((owner, c) =>
            owner ? (
              <rect
                key={`b-${r}-${c}`}
                x={12 + c * cellPx + 3}
                y={12 + r * cellPx + 3}
                width={cellPx - 6}
                height={cellPx - 6}
                rx={6}
                fill={owner === 1 ? "#82bfff" : "#ff716c"}
              />
            ) : null,
          ),
        )}

        {state.hLines.map((row, r) =>
          row.map((owner, c) => (
            <g key={`h-${r}-${c}`} style={{ cursor: owner ? "default" : "pointer" }} onClick={() => claimLine("h", r, c)}>
              <rect x={12 + c * cellPx + 6} y={12 + r * cellPx - 9} width={cellPx - 12} height={18} fill="transparent" />
              <line
                x1={12 + c * cellPx}
                y1={12 + r * cellPx}
                x2={12 + (c + 1) * cellPx}
                y2={12 + r * cellPx}
                stroke={owner === 1 ? "#2563eb" : owner === 2 ? "#e11d48" : "#cbd5e1"}
                strokeWidth={owner ? 7 : 5}
                strokeLinecap="round"
              />
            </g>
          )),
        )}

        {state.vLines.map((row, r) =>
          row.map((owner, c) => (
            <g key={`v-${r}-${c}`} style={{ cursor: owner ? "default" : "pointer" }} onClick={() => claimLine("v", r, c)}>
              <rect x={12 + c * cellPx - 9} y={12 + r * cellPx + 6} width={18} height={cellPx - 12} fill="transparent" />
              <line
                x1={12 + c * cellPx}
                y1={12 + r * cellPx}
                x2={12 + c * cellPx}
                y2={12 + (r + 1) * cellPx}
                stroke={owner === 1 ? "#2563eb" : owner === 2 ? "#e11d48" : "#cbd5e1"}
                strokeWidth={owner ? 7 : 5}
                strokeLinecap="round"
              />
            </g>
          )),
        )}

        {Array.from({ length: size + 1 }).map((_, r) =>
          Array.from({ length: size + 1 }).map((__, c) => (
            <circle key={`d-${r}-${c}`} cx={12 + c * cellPx} cy={12 + r * cellPx} r={6} fill="#25221f" />
          )),
        )}
      </svg>

      {done && (
        <div style={{ marginTop: 10 }}>
          <strong>{scores[1] > scores[2] ? "Player 1 Wins!" : scores[2] > scores[1] ? "Player 2 Wins!" : "Tie Game!"}</strong>
          <div>
            <button className="tp-btn tp-btn-yellow" style={{ marginTop: 8 }} onClick={onRematch}>
              Play Rematch
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
