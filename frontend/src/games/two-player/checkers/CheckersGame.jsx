import React, { useState } from "react";
import { sfx2p } from "../shared/sfx";

function createInitialCheckers() {
  const b = Array.from({ length: 8 }, () => Array(8).fill(null));
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if ((r + c) % 2 === 1) {
        if (r < 3) b[r][c] = { p: 2, king: false };
        else if (r > 4) b[r][c] = { p: 1, king: false };
      }
    }
  }
  return b;
}

function getPieceMoves(board, r, c) {
  const piece = board[r][c];
  if (!piece) return [];
  const dirs = piece.king
    ? [[-1, -1], [-1, 1], [1, -1], [1, 1]]
    : piece.p === 1
      ? [[-1, -1], [-1, 1]]
      : [[1, -1], [1, 1]];

  const steps = [];
  const jumps = [];
  for (const [dr, dc] of dirs) {
    const nr = r + dr;
    const nc = c + dc;
    if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
      if (!board[nr][nc]) {
        steps.push({ fromR: r, fromC: c, toR: nr, toC: nc, cap: null });
      } else if (board[nr][nc].p !== piece.p) {
        const jr = nr + dr;
        const jc = nc + dc;
        if (jr >= 0 && jr < 8 && jc >= 0 && jc < 8 && !board[jr][jc]) {
          jumps.push({ fromR: r, fromC: c, toR: jr, toC: jc, cap: { r: nr, c: nc } });
        }
      }
    }
  }
  return jumps.length ? jumps : steps;
}

function playerHasAnyJumps(board, player) {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c]?.p === player && getPieceMoves(board, r, c).some((m) => m.cap)) return true;
    }
  }
  return false;
}

function playerHasAnyMoves(board, player) {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c]?.p === player && getPieceMoves(board, r, c).length > 0) return true;
    }
  }
  return false;
}

export default function CheckersGame({ onMatchEnd, onRematch, onlineRole = null, syncedState = null, onSyncState = null }) {
  const [board, setBoard] = useState(() => createInitialCheckers());
  const [turn, setTurn] = useState(1);
  const [selected, setSelected] = useState(null);
  const [chainPiece, setChainPiece] = useState(null);
  const [winner, setWinner] = useState(null);

  React.useEffect(() => {
    if (syncedState?.board) {
      setBoard(syncedState.board);
      setTurn(syncedState.turn);
      setChainPiece(syncedState.chainPiece || null);
      setWinner(syncedState.winner || null);
      setSelected(syncedState.chainPiece || null);
    }
  }, [syncedState]);

  const mustJump = playerHasAnyJumps(board, turn);
  const getValidFor = (r, c) => {
    if (chainPiece && (chainPiece.r !== r || chainPiece.c !== c)) return [];
    const list = getPieceMoves(board, r, c);
    return mustJump ? list.filter((m) => m.cap) : list;
  };

  const validMoves = selected ? getValidFor(selected.r, selected.c) : [];

  const clickSquare = (r, c) => {
    if (winner) return;
    if (onlineRole && turn !== onlineRole) return;
    const move = validMoves.find((m) => m.toR === r && m.toC === c);
    if (move) {
      const next = board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
      const piece = { ...next[move.fromR][move.fromC] };
      next[move.fromR][move.fromC] = null;
      if (move.cap) next[move.cap.r][move.cap.c] = null;
      let promoted = false;
      if ((piece.p === 1 && move.toR === 0) || (piece.p === 2 && move.toR === 7)) {
        if (!piece.king) promoted = true;
        piece.king = true;
      }
      next[move.toR][move.toC] = piece;
      setBoard(next);

      if (move.cap && !promoted) {
        const followJumps = getPieceMoves(next, move.toR, move.toC).filter((m) => m.cap);
        if (followJumps.length > 0) {
          sfx2p.clack();
          const cp = { r: move.toR, c: move.toC };
          setChainPiece(cp);
          setSelected(cp);
          onSyncState?.({ board: next, turn, chainPiece: cp, winner: null });
          return;
        }
      }

      const opp = turn === 1 ? 2 : 1;
      const oppHasPieces = next.some((row) => row.some((cell) => cell?.p === opp));
      if (!oppHasPieces || !playerHasAnyMoves(next, opp)) {
        setWinner(turn);
        sfx2p.win();
        onSyncState?.({ board: next, turn, chainPiece: null, winner: turn });
        onMatchEnd?.(turn);
      } else {
        sfx2p.clack();
        setChainPiece(null);
        setSelected(null);
        setTurn(opp);
        onSyncState?.({ board: next, turn: opp, chainPiece: null, winner: null });
      }
      return;
    }

    if (!chainPiece && board[r][c]?.p === turn) {
      const opts = getValidFor(r, c);
      if (opts.length > 0) setSelected({ r, c });
    }
  };

  return (
    <div className="tp-board-card" style={{ textAlign: "center" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, gap: 10 }}>
        <span className={`tp-pill p1 ${turn === 1 && !winner ? "active-turn" : ""}`}>P1 Gold</span>
        <strong>
          {winner
            ? `Player ${winner} Wins!`
            : chainPiece
              ? `P${turn} Multi-Jump Available!`
              : mustJump
                ? `P${turn} Capture Mandatory!`
                : `Player ${turn}'s Turn`}
        </strong>
        <span className={`tp-pill p2 ${turn === 2 && !winner ? "active-turn" : ""}`}>P2 Coral</span>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(8, min(9.8vw, 54px))",
          gridTemplateRows: "repeat(8, min(9.8vw, 54px))",
          margin: "0 auto",
          width: "fit-content",
          border: "3px solid #25221f",
          borderRadius: 10,
          overflow: "hidden",
        }}
      >
        {board.map((row, r) =>
          row.map((cell, c) => {
            const dark = (r + c) % 2 === 1;
            const isSel = selected?.r === r && selected?.c === c;
            const isTarget = validMoves.some((m) => m.toR === r && m.toC === c);
            return (
              <button
                key={`${r}-${c}`}
                onClick={() => clickSquare(r, c)}
                style={{
                  background: isSel ? "#a1edcf" : dark ? "#3b3648" : "#fdf3dc",
                  borderRadius: 0,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  position: "relative",
                  padding: 0,
                }}
              >
                {cell && (
                  <span
                    style={{
                      width: "74%",
                      height: "74%",
                      borderRadius: "50%",
                      background: cell.p === 1 ? "#ffda57" : "#ff716c",
                      border: "2.5px solid #25221f",
                      boxShadow: "0 3px 0 #25221f",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 15,
                      fontWeight: 900,
                      color: "#25221f",
                    }}
                  >
                    {cell.king ? "♔" : ""}
                  </span>
                )}
                {isTarget && (
                  <span
                    style={{
                      width: 14,
                      height: 14,
                      borderRadius: "50%",
                      background: "#7ff0c7",
                      border: "2px solid #25221f",
                    }}
                  />
                )}
              </button>
            );
          }),
        )}
      </div>

      {winner && (
        <button className="tp-btn tp-btn-yellow" style={{ marginTop: 12 }} onClick={onRematch}>
          Play Rematch
        </button>
      )}
    </div>
  );
}
