import React, { Suspense, lazy, useEffect, useState } from "react";
import { OnlineRealtime2PArena } from "./Online2PBridge";
import {
  applyChessMove,
  createInitialChessState,
  getLegalMovesForSquare,
} from "../../two-player/chess/chessEngine";
import { sfx2p } from "../../two-player/shared/sfx";

const ChessGame = lazy(() => import("../../two-player/chess/ChessGame"));
const ConnectFourGame = lazy(() => import("../../two-player/connect-four/ConnectFourGame"));
const CheckersGame = lazy(() => import("../../two-player/checkers/CheckersGame"));
const DotsAndBoxesGame = lazy(() => import("../../two-player/dots-and-boxes/DotsAndBoxesGame"));
const ShadowDuelGame = lazy(() => import("../../two-player/shadow-duel/ShadowDuelGame"));
const StreetBrawlGame = lazy(() => import("../../two-player/street-brawl/StreetBrawlGame"));

const PIECE_VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };

function computeChessAiMove(game) {
  const moves = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (game.board[r][c]?.color === "b") {
        for (const m of getLegalMovesForSquare(game, r, c)) {
          const target = game.board[m.toR][m.toC];
          const centerBonus = (3.5 - Math.abs(m.toR - 3.5)) + (3.5 - Math.abs(m.toC - 3.5));
          const capVal = target ? PIECE_VAL[target.type] * 10 : 0;
          moves.push({ m, score: capVal + centerBonus * 0.4 + Math.random() * 0.5 });
        }
      }
    }
  }
  if (!moves.length) return null;
  moves.sort((a, b) => b.score - a.score);
  return applyChessMove(game, moves[0].m, "q");
}

function findC4Winner(board) {
  const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 7; c++) {
      const p = board[r][c];
      if (!p) continue;
      for (const [dr, dc] of dirs) {
        const line = [[r, c]];
        for (let k = 1; k < 4; k++) {
          const nr = r + dr * k, nc = c + dc * k;
          if (nr < 0 || nr >= 6 || nc < 0 || nc >= 7 || board[nr][nc] !== p) break;
          line.push([nr, nc]);
        }
        if (line.length === 4) return { winner: p, line };
      }
    }
  }
  return null;
}

function computeC4AiState(st) {
  const board = st.board.map((r) => [...r]);
  const dropIn = (b, col, who) => {
    for (let r = 5; r >= 0; r--) {
      if (b[r][col] === 0) {
        b[r][col] = who;
        return r;
      }
    }
    return -1;
  };
  const validCols = [3, 2, 4, 1, 5, 0, 6].filter((c) => board[0][c] === 0);
  if (!validCols.length) return null;

  let chosen = validCols[0];
  // 1. Win if possible
  for (const c of validCols) {
    const test = board.map((r) => [...r]);
    dropIn(test, c, 2);
    if (findC4Winner(test)?.winner === 2) { chosen = c; break; }
  }
  // 2. Else block P1 win
  if (chosen === validCols[0]) {
    for (const c of validCols) {
      const test = board.map((r) => [...r]);
      dropIn(test, c, 1);
      if (findC4Winner(test)?.winner === 1) { chosen = c; break; }
    }
  }

  const tr = dropIn(board, chosen, 2);
  const found = findC4Winner(board);
  const isDraw = !found && board[0].every((x) => x !== 0);
  return {
    board,
    turn: found || isDraw ? 2 : 1,
    winInfo: found,
    isDraw,
    lastDrop: `${tr}-${chosen}`,
  };
}

function getCheckersPieceMoves(board, r, c) {
  const piece = board[r][c];
  if (!piece) return [];
  const dirs = piece.king ? [[-1, -1], [-1, 1], [1, -1], [1, 1]] : piece.p === 1 ? [[-1, -1], [-1, 1]] : [[1, -1], [1, 1]];
  const steps = [], jumps = [];
  for (const [dr, dc] of dirs) {
    const nr = r + dr, nc = c + dc;
    if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
      if (!board[nr][nc]) steps.push({ fromR: r, fromC: c, toR: nr, toC: nc, cap: null });
      else if (board[nr][nc].p !== piece.p) {
        const jr = nr + dr, jc = nc + dc;
        if (jr >= 0 && jr < 8 && jc >= 0 && jc < 8 && !board[jr][jc]) {
          jumps.push({ fromR: r, fromC: c, toR: jr, toC: jc, cap: { r: nr, c: nc } });
        }
      }
    }
  }
  return jumps.length ? jumps : steps;
}

function computeCheckersAiState(st) {
  const board = st.board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
  const jumps = [], steps = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c]?.p === 2) {
        for (const m of getCheckersPieceMoves(board, r, c)) {
          if (m.cap) jumps.push(m);
          else steps.push(m);
        }
      }
    }
  }
  const pool = jumps.length ? jumps : steps;
  if (!pool.length) return { ...st, winner: 1 };
  const mv = pool[Math.floor(Math.random() * pool.length)];
  const piece = { ...board[mv.fromR][mv.fromC] };
  board[mv.fromR][mv.fromC] = null;
  if (mv.cap) board[mv.cap.r][mv.cap.c] = null;
  if (mv.toR === 7) piece.king = true;
  board[mv.toR][mv.toC] = piece;

  let p1Moves = false;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c]?.p === 1 && getCheckersPieceMoves(board, r, c).length) p1Moves = true;
    }
  }
  return { board, turn: p1Moves ? 1 : 2, chainPiece: null, winner: p1Moves ? null : 2 };
}

function computeDotsAiState(st) {
  const { size, state, scores } = st;
  const hLines = state.hLines.map((r) => [...r]);
  const vLines = state.vLines.map((r) => [...r]);
  const boxes = state.boxes.map((r) => [...r]);

  const edges = [];
  for (let r = 0; r <= size; r++) {
    for (let c = 0; c < size; c++) if (!hLines[r][c]) edges.push({ kind: "h", r, c });
  }
  for (let r = 0; r < size; r++) {
    for (let c = 0; c <= size; c++) if (!vLines[r][c]) edges.push({ kind: "v", r, c });
  }
  if (!edges.length) return null;

  const boxSides = (br, bc, hl, vl) =>
    (hl[br][bc] ? 1 : 0) + (hl[br + 1][bc] ? 1 : 0) + (vl[br][bc] ? 1 : 0) + (vl[br][bc + 1] ? 1 : 0);

  // Pick edge that completes a box, else avoid creating 3-sided box
  let bestEdge = edges[Math.floor(Math.random() * edges.length)];
  let bestScore = -999;
  for (const e of edges) {
    const th = hLines.map((r) => [...r]);
    const tv = vLines.map((r) => [...r]);
    if (e.kind === "h") th[e.r][e.c] = 2;
    else tv[e.r][e.c] = 2;
    let gained = 0;
    let danger = 0;
    for (let br = 0; br < size; br++) {
      for (let bc = 0; bc < size; bc++) {
        if (boxes[br][bc]) continue;
        const s = boxSides(br, bc, th, tv);
        if (s === 4) gained++;
        else if (s === 3) danger++;
      }
    }
    const sc = gained * 20 - danger * 5 + Math.random();
    if (sc > bestScore) { bestScore = sc; bestEdge = e; }
  }

  if (bestEdge.kind === "h") hLines[bestEdge.r][bestEdge.c] = 2;
  else vLines[bestEdge.r][bestEdge.c] = 2;

  let gained = 0;
  for (let br = 0; br < size; br++) {
    for (let bc = 0; bc < size; bc++) {
      if (!boxes[br][bc] && boxSides(br, bc, hLines, vLines) === 4) {
        boxes[br][bc] = 2;
        gained++;
      }
    }
  }
  const nextScores = { ...scores, 2: scores[2] + gained };
  const done = nextScores[1] + nextScores[2] === size * size;
  return {
    size,
    state: { size, hLines, vLines, boxes },
    turn: done || gained > 0 ? 2 : 1,
    scores: nextScores,
    done,
  };
}

export default function Ai2PBridge({ slug }) {
  const [matchKey, setMatchKey] = useState(0);
  const [winner, setWinner] = useState(null);
  const [rtState, setRtState] = useState(null);
  const [boardState, setBoardState] = useState(() =>
    slug === "chess" ? createInitialChessState() : null,
  );

  const resetMatch = () => {
    setWinner(null);
    setRtState(null);
    setBoardState(slug === "chess" ? createInitialChessState() : null);
    setMatchKey((k) => k + 1);
  };

  // Trigger AI Bot turn on Turn-Based Board Games
  useEffect(() => {
    if (!boardState || winner) return;
    const isAiTurn =
      (slug === "chess" && boardState.turn === "b" && !["checkmate", "stalemate", "draw"].includes(boardState.status)) ||
      (slug === "connect-four" && boardState.turn === 2 && !boardState.winInfo && !boardState.isDraw) ||
      (slug === "checkers" && boardState.turn === 2 && !boardState.winner) ||
      (slug === "dots-and-boxes" && boardState.turn === 2 && !boardState.done);

    if (!isAiTurn) return;
    const timer = setTimeout(() => {
      let next = null;
      if (slug === "chess") next = computeChessAiMove(boardState);
      else if (slug === "connect-four") next = computeC4AiState(boardState);
      else if (slug === "checkers") next = computeCheckersAiState(boardState);
      else if (slug === "dots-and-boxes") next = computeDotsAiState(boardState);
      if (next) {
        sfx2p.clack();
        setBoardState(next);
        if (next.status === "checkmate" || next.winInfo || next.winner || next.done) {
          const w = next.winner === "b" ? 2 : next.winner === "w" ? 1 : next.winInfo?.winner || next.winner || (next.scores?.[1] > next.scores?.[2] ? 1 : 2);
          setWinner(w);
          sfx2p.win();
        }
      }
    }, 440);
    return () => clearTimeout(timer);
  }, [boardState, slug, winner]);

  const handleAction = (payload) => {
    if (payload.type === "syncState") setRtState(payload.state);
    else if (payload.type === "finishMatch") setWinner(payload.winner);
  };

  return (
    <Suspense fallback={<div className="on-card">Loading {slug}...</div>}>
      <div style={{ width: "100%", display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
        <div className="on-row" style={{ justifyContent: "center" }}>
          <span className="on-pill" style={{ background: "#a1edcf" }}>
            🤖 Playing vs AI Bot · You are Player 1
          </span>
          <button type="button" className="on-btn on-btn-yellow" onClick={resetMatch}>
            New Match
          </button>
        </div>

        {winner && (
          <div className="on-card" style={{ textAlign: "center", background: "#fff3b8", color: "#25221f", maxWidth: 460 }}>
            <strong>{winner === "draw" ? "Match Draw!" : winner === 1 ? "🎉 You Beat the AI Bot!" : "🤖 AI Bot Won This Round!"}</strong>
            <div style={{ marginTop: 8 }}>
              <button type="button" className="on-btn on-btn-yellow" onClick={resetMatch}>
                Play Again
              </button>
            </div>
          </div>
        )}

        {slug === "shadow-duel" ? (
          <ShadowDuelGame key={matchKey} aiMode onMatchEnd={(w) => setWinner(w)} />
        ) : slug === "street-brawl" ? (
          <StreetBrawlGame key={matchKey} aiMode onMatchEnd={(w) => setWinner(w)} />
        ) : slug === "chess" ? (
          <ChessGame
            key={matchKey}
            onlineRole={1}
            syncedState={boardState}
            onSyncState={(st) => setBoardState(st)}
            onMatchEnd={(w) => setWinner(w)}
            onRematch={resetMatch}
          />
        ) : slug === "connect-four" ? (
          <ConnectFourGame
            key={matchKey}
            onlineRole={1}
            syncedState={boardState}
            onSyncState={(st) => setBoardState(st)}
            onMatchEnd={(w) => setWinner(w)}
            onRematch={resetMatch}
          />
        ) : slug === "checkers" ? (
          <CheckersGame
            key={matchKey}
            onlineRole={1}
            syncedState={boardState}
            onSyncState={(st) => setBoardState(st)}
            onMatchEnd={(w) => setWinner(w)}
            onRematch={resetMatch}
          />
        ) : slug === "dots-and-boxes" ? (
          <DotsAndBoxesGame
            key={matchKey}
            onlineRole={1}
            syncedState={boardState}
            onSyncState={(st) => setBoardState(st)}
            onMatchEnd={(w) => setWinner(w)}
            onRematch={resetMatch}
          />
        ) : (
          <OnlineRealtime2PArena
            key={matchKey}
            slug={slug}
            myRole={1}
            aiMode
            gameState={{ sharedState: rtState }}
            onAction={handleAction}
          />
        )}
      </div>
    </Suspense>
  );
}
