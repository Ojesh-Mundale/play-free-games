import React, { useState } from "react";
import { sfx2p } from "../shared/sfx";

const ROWS = 6;
const COLS = 7;

function findWinningFour(board) {
  const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const p = board[r][c];
      if (!p) continue;
      for (const [dr, dc] of dirs) {
        const line = [[r, c]];
        for (let k = 1; k < 4; k++) {
          const nr = r + dr * k;
          const nc = c + dc * k;
          if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS || board[nr][nc] !== p) break;
          line.push([nr, nc]);
        }
        if (line.length === 4) return { winner: p, line };
      }
    }
  }
  return null;
}

export default function ConnectFourGame({ onMatchEnd, onRematch, onlineRole = null, syncedState = null, onSyncState = null }) {
  const [board, setBoard] = useState(() => Array.from({ length: ROWS }, () => Array(COLS).fill(0)));
  const [turn, setTurn] = useState(1);
  const [hoverCol, setHoverCol] = useState(3);
  const [lastDrop, setLastDrop] = useState(null);
  const [winInfo, setWinInfo] = useState(null);
  const [isDraw, setIsDraw] = useState(false);

  React.useEffect(() => {
    if (syncedState?.board) {
      setBoard(syncedState.board);
      setTurn(syncedState.turn);
      setWinInfo(syncedState.winInfo || null);
      setIsDraw(Boolean(syncedState.isDraw));
      setLastDrop(syncedState.lastDrop || null);
    }
  }, [syncedState]);

  const dropDisc = (col) => {
    if (winInfo || isDraw) return;
    if (onlineRole && turn !== onlineRole) return;
    let targetRow = -1;
    for (let r = ROWS - 1; r >= 0; r--) {
      if (board[r][col] === 0) {
        targetRow = r;
        break;
      }
    }
    if (targetRow === -1) return;

    const next = board.map((row) => [...row]);
    next[targetRow][col] = turn;
    setBoard(next);
    setLastDrop(`${targetRow}-${col}`);

    const found = findWinningFour(next);
    const drawNow = !found && next[0].every((cell) => cell !== 0);
    const nextTurn = found || drawNow ? turn : turn === 1 ? 2 : 1;
    onSyncState?.({ board: next, turn: nextTurn, winInfo: found, isDraw: drawNow, lastDrop: `${targetRow}-${col}` });
    if (found) {
      setWinInfo(found);
      sfx2p.win();
      onMatchEnd?.(found.winner);
    } else if (drawNow) {
      setIsDraw(true);
      sfx2p.foul();
      onMatchEnd?.("draw");
    } else {
      sfx2p.clack();
      setTurn(nextTurn);
    }
  };

  const isWinningCell = (r, c) => winInfo?.line.some(([wr, wc]) => wr === r && wc === c);

  return (
    <div className="tp-board-card" style={{ textAlign: "center" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, gap: 10 }}>
        <span className={`tp-pill p1 ${turn === 1 && !winInfo ? "active-turn" : ""}`}>P1 Gold/Blue</span>
        <strong>
          {winInfo ? `Player ${winInfo.winner} Connects 4!` : isDraw ? "Board Full — Draw!" : `Player ${turn}'s Turn`}
        </strong>
        <span className={`tp-pill p2 ${turn === 2 && !winInfo ? "active-turn" : ""}`}>P2 Coral</span>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(${COLS}, min(10.2vw, 58px))`,
          gap: 6,
          margin: "0 auto",
          width: "fit-content",
          background: "#2d6cdf",
          padding: 12,
          borderRadius: 14,
          border: "3px solid #25221f",
          boxShadow: "4px 4px 0 #25221f",
        }}
      >
        {board.map((row, r) =>
          row.map((cell, c) => {
            const win = isWinningCell(r, c);
            const justDropped = lastDrop === `${r}-${c}`;
            return (
              <button
                key={`${r}-${c}`}
                onMouseEnter={() => setHoverCol(c)}
                onClick={() => dropDisc(c)}
                aria-label={`Drop column ${c + 1}`}
                style={{
                  width: "100%",
                  aspectRatio: "1",
                  borderRadius: "50%",
                  border: win ? "4px solid #ffffff" : "2.5px solid #25221f",
                  background:
                    cell === 1
                      ? "#ffda57"
                      : cell === 2
                        ? "#ff716c"
                        : hoverCol === c && !winInfo
                          ? "rgba(255,255,255,0.88)"
                          : "#fffdf6",
                  boxShadow: win ? "0 0 0 3px #25221f" : "inset 0 3px 0 rgba(0,0,0,0.18)",
                  transform: justDropped ? "translateY(0)" : undefined,
                  animation: justDropped ? "cf-drop 0.25s cubic-bezier(0.34,1.56,0.64,1)" : undefined,
                  padding: 0,
                }}
              />
            );
          }),
        )}
      </div>

      <style>{`@keyframes cf-drop { from { transform: translateY(-160px); } to { transform: translateY(0); } }`}</style>

      {(winInfo || isDraw) && (
        <button className="tp-btn tp-btn-yellow" style={{ marginTop: 14 }} onClick={onRematch}>
          Play Rematch
        </button>
      )}
    </div>
  );
}
