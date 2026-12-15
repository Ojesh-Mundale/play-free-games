import React, { useEffect, useState } from "react";
import {
  createInitialChessState,
  getLegalMovesForSquare,
  applyChessMove,
  isInCheck,
  findKing,
} from "./chessEngine";
import { sfx2p } from "../shared/sfx";

function ChessPieceSvg({ type, color }) {
  const fill = color === "w" ? "#fffdf6" : "#25221f";
  const stroke = color === "w" ? "#25221f" : "#ffda57";
  const sw = color === "w" ? 2.2 : 1.8;

  return (
    <svg viewBox="0 0 40 40" style={{ width: "80%", height: "80%", pointerEvents: "none" }}>
      <g fill={fill} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" strokeLinecap="round">
        {type === "p" && (
          <>
            <circle cx="20" cy="12" r="5.5" />
            <path d="M13 31h14l-3-12h-8z" />
            <rect x="10" y="31" width="20" height="4" rx="2" />
          </>
        )}
        {type === "r" && (
          <>
            <path d="M11 9h4v4h3V9h4v4h3V9h4v7l-3 3v12H14V19l-3-3z" />
            <rect x="10" y="31" width="20" height="4" rx="2" />
          </>
        )}
        {type === "n" && (
          <>
            <path d="M12 31l2-10-4-3 5-9 6 1 3-3 3 5c3 4 2 12-1 19z" />
            <circle cx="17" cy="14" r="1.3" fill={stroke} />
            <rect x="10" y="31" width="20" height="4" rx="2" />
          </>
        )}
        {type === "b" && (
          <>
            <circle cx="20" cy="7.5" r="2.2" />
            <path d="M20 10c5 4 6 11 4 21H16c-2-10-1-17 4-21z" />
            <path d="M18 16l4 4" />
            <rect x="10" y="31" width="20" height="4" rx="2" />
          </>
        )}
        {type === "q" && (
          <>
            <path d="M9 12l5 9 6-11 6 11 5-9-3 19H12z" />
            <circle cx="9" cy="10" r="2" />
            <circle cx="20" cy="8" r="2.2" />
            <circle cx="31" cy="10" r="2" />
            <rect x="10" y="31" width="20" height="4" rx="2" />
          </>
        )}
        {type === "k" && (
          <>
            <path d="M20 5v7M17 8h6" />
            <path d="M12 15c2-4 14-4 16 0l-2 16H14z" />
            <rect x="10" y="31" width="20" height="4" rx="2" />
          </>
        )}
      </g>
    </svg>
  );
}

export default function ChessGame({ onMatchEnd, onRematch, onlineRole = null, syncedState = null, onSyncState = null }) {
  const [game, setGame] = useState(() => createInitialChessState());
  const [selected, setSelected] = useState(null);
  const [legalMoves, setLegalMoves] = useState([]);
  const [pendingPromo, setPendingPromo] = useState(null);
  const [flipped, setFlipped] = useState(onlineRole === 2);
  const [autoFlip, setAutoFlip] = useState(false);
  const [clockMinutes, setClockMinutes] = useState(0); // 0 = off
  const [clocks, setClocks] = useState({ w: 300, b: 300 });
  const [timeOutWinner, setTimeOutWinner] = useState(null);

  useEffect(() => {
    if (syncedState?.board) {
      setGame(syncedState);
      setSelected(null);
      setLegalMoves([]);
    }
  }, [syncedState]);

  useEffect(() => {
    if (!clockMinutes || game.status === "checkmate" || game.status === "stalemate" || game.status === "draw" || timeOutWinner) return;
    const id = setInterval(() => {
      setClocks((prev) => {
        const cur = prev[game.turn];
        if (cur <= 1) {
          const winP = game.turn === "w" ? 2 : 1;
          setTimeOutWinner(winP);
          sfx2p.win();
          onMatchEnd?.(winP);
          return { ...prev, [game.turn]: 0 };
        }
        return { ...prev, [game.turn]: cur - 1 };
      });
    }, 1000);
    return () => clearInterval(id);
  }, [clockMinutes, game.turn, game.status, timeOutWinner, onMatchEnd]);

  const setClockMode = (mins) => {
    setClockMinutes(mins);
    setClocks({ w: mins * 60, b: mins * 60 });
    setTimeOutWinner(null);
    setGame(createInitialChessState());
    setSelected(null);
    setLegalMoves([]);
  };

  const commitMove = (move, promo = "q") => {
    const next = applyChessMove(game, move, promo);
    setGame(next);
    setSelected(null);
    setLegalMoves([]);
    setPendingPromo(null);
    onSyncState?.(next);
    if (next.status === "checkmate" || next.status === "stalemate" || next.status === "draw") {
      sfx2p.win();
      onMatchEnd?.(next.winner);
    } else {
      sfx2p.clack();
    }
    if (autoFlip && !onlineRole) setFlipped(next.turn === "b");
  };

  const handleSquareClick = (r, c) => {
    if (game.status === "checkmate" || game.status === "stalemate" || game.status === "draw" || timeOutWinner || pendingPromo) return;
    if (onlineRole && ((onlineRole === 1 && game.turn !== "w") || (onlineRole === 2 && game.turn !== "b"))) return;
    const matching = legalMoves.find((m) => m.toR === r && m.toC === c);
    if (matching) {
      if (matching.promotion) {
        setPendingPromo(matching);
      } else {
        commitMove(matching);
      }
      return;
    }
    const p = game.board[r][c];
    if (p && p.color === game.turn) {
      setSelected({ r, c });
      setLegalMoves(getLegalMovesForSquare(game, r, c));
    } else {
      setSelected(null);
      setLegalMoves([]);
    }
  };

  const fmtTime = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  const inCheckColor = game.status === "check" || game.status === "checkmate" ? game.turn : null;
  const checkKing = inCheckColor ? findKing(game.board, inCheckColor) : null;
  const rows = flipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
  const cols = flipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];

  return (
    <div style={{ display: "flex", gap: 16, flexWrap: "wrap", justifyContent: "center", alignItems: "flex-start", maxWidth: "100%" }}>
      <div className="tp-board-card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, gap: 8, flexWrap: "wrap" }}>
          <span className={`tp-pill p1 ${game.turn === "w" ? "active-turn" : ""}`}>
            P1 White {clockMinutes > 0 ? `· ${fmtTime(clocks.w)}` : ""}
          </span>
          <strong style={{ fontSize: 13 }}>
            {timeOutWinner
              ? `Time Out! Player ${timeOutWinner} Wins!`
              : game.status === "checkmate"
                ? `Checkmate! Player ${game.winner} Wins!`
                : game.status === "stalemate" || game.status === "draw"
                  ? "Draw!"
                  : game.status === "check"
                    ? `${game.turn === "w" ? "White" : "Black"} is in Check!`
                    : `${game.turn === "w" ? "White" : "Black"} to Move`}
          </strong>
          <span className={`tp-pill p2 ${game.turn === "b" ? "active-turn" : ""}`}>
            P2 Black {clockMinutes > 0 ? `· ${fmtTime(clocks.b)}` : ""}
          </span>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(8, min(9.8vw, 56px))",
            gridTemplateRows: "repeat(8, min(9.8vw, 56px))",
            margin: "0 auto",
            width: "fit-content",
            border: "3px solid #25221f",
            borderRadius: 10,
            overflow: "hidden",
            position: "relative",
          }}
        >
          {rows.map((r) =>
            cols.map((c) => {
              const isDark = (r + c) % 2 === 1;
              const isSel = selected && selected.r === r && selected.c === c;
              const targetMove = legalMoves.find((m) => m.toR === r && m.toC === c);
              const isKingCheck = checkKing && checkKing.r === r && checkKing.c === c;
              const piece = game.board[r][c];
              return (
                <button
                  key={`${r}-${c}`}
                  onClick={() => handleSquareClick(r, c)}
                  aria-label={`Square ${r},${c}`}
                  style={{
                    background: isKingCheck
                      ? "#ff716c"
                      : isSel
                        ? "#ffda57"
                        : isDark
                          ? "#9d6b43"
                          : "#f7e6c4",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    position: "relative",
                    borderRadius: 0,
                    padding: 0,
                  }}
                >
                  {piece && <ChessPieceSvg type={piece.type} color={piece.color} />}
                  {targetMove && (
                    <span
                      style={{
                        position: "absolute",
                        width: piece ? "78%" : "30%",
                        height: piece ? "78%" : "30%",
                        borderRadius: "50%",
                        background: piece ? "transparent" : "rgba(37, 34, 31, 0.35)",
                        border: piece ? "3.5px solid rgba(37, 34, 31, 0.5)" : "none",
                        pointerEvents: "none",
                      }}
                    />
                  )}
                </button>
              );
            }),
          )}

          {pendingPromo && (
            <div
              style={{
                position: "absolute",
                inset: 0,
                background: "rgba(21,20,41,0.75)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 10,
              }}
            >
              <strong style={{ color: "#fffaf2" }}>Promote Pawn</strong>
              <div style={{ display: "flex", gap: 8 }}>
                {["q", "r", "b", "n"].map((t) => (
                  <button
                    key={t}
                    className="tp-btn tp-btn-yellow"
                    style={{ width: 52, height: 52 }}
                    onClick={() => commitMove(pendingPromo, t)}
                  >
                    <ChessPieceSvg type={t} color={game.turn} />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="tp-board-card" style={{ width: "min(100%, 280px)", display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <button className="tp-btn" onClick={() => setFlipped((f) => !f)}>
            Flip Board
          </button>
          <button className={`tp-btn ${autoFlip ? "tp-btn-mint" : ""}`} onClick={() => setAutoFlip((a) => !a)}>
            Auto-Flip: {autoFlip ? "On" : "Off"}
          </button>
        </div>

        <div>
          <strong style={{ fontSize: 12 }}>Chess Clock:</strong>
          <div style={{ display: "flex", gap: 6, marginTop: 6, flexWrap: "wrap" }}>
            {[0, 3, 5, 10].map((m) => (
              <button
                key={m}
                className={`tp-btn ${clockMinutes === m ? "tp-btn-yellow" : ""}`}
                onClick={() => setClockMode(m)}
              >
                {m === 0 ? "Off" : `${m}m`}
              </button>
            ))}
          </div>
        </div>

        <div>
          <strong style={{ fontSize: 12 }}>Captured Pieces</strong>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 2, minHeight: 24 }}>
            {game.captured.w.map((p, i) => (
              <span key={i} style={{ width: 22, height: 22 }}>
                <ChessPieceSvg type={p.type} color={p.color} />
              </span>
            ))}
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 2, minHeight: 24 }}>
            {game.captured.b.map((p, i) => (
              <span key={i} style={{ width: 22, height: 22 }}>
                <ChessPieceSvg type={p.type} color={p.color} />
              </span>
            ))}
          </div>
        </div>

        <div>
          <strong style={{ fontSize: 12 }}>Move History ({game.history.length})</strong>
          <div
            style={{
              maxHeight: 170,
              overflowY: "auto",
              border: "1.5px solid var(--edge)",
              borderRadius: 8,
              padding: 8,
              marginTop: 6,
              fontSize: 12,
              background: "var(--paper)",
            }}
          >
            {game.history.length === 0 ? (
              <span style={{ color: "var(--soft)" }}>No moves yet</span>
            ) : (
              game.history.map((h, i) => (
                <div key={i}>
                  {i % 2 === 0 ? `${Math.floor(i / 2) + 1}. ` : ""}
                  <strong>{h.notation}</strong>
                </div>
              ))
            )}
          </div>
        </div>
        {(game.status === "checkmate" || game.status === "stalemate" || game.status === "draw" || timeOutWinner) && (
          <button className="tp-btn tp-btn-yellow" onClick={onRematch}>
            Play Rematch
          </button>
        )}
      </div>
    </div>
  );
}
