// Complete Chess Rules Engine: legal move validation, check, checkmate,
// stalemate, castling, en passant, pawn promotion, and algebraic notation.

export const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"];

export function createInitialChessState() {
  const board = Array.from({ length: 8 }, () => Array(8).fill(null));
  const back = ["r", "n", "b", "q", "k", "b", "n", "r"];
  for (let c = 0; c < 8; c++) {
    board[0][c] = { color: "b", type: back[c] };
    board[1][c] = { color: "b", type: "p" };
    board[6][c] = { color: "w", type: "p" };
    board[7][c] = { color: "w", type: back[c] };
  }
  return {
    board,
    turn: "w",
    castling: { wK: true, wQ: true, bK: true, bQ: true },
    enPassant: null, // { r, c } target square behind double-pushed pawn
    halfmove: 0,
    fullmove: 1,
    history: [],
    captured: { w: [], b: [] },
    status: "playing", // playing | check | checkmate | stalemate | draw
    winner: null,
  };
}

function cloneBoard(b) {
  return b.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

function inBounds(r, c) {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

export function findKing(board, color) {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.color === color && p.type === "k") return { r, c };
    }
  }
  return null;
}

export function isSquareAttacked(board, targetR, targetC, byColor) {
  const pawnDir = byColor === "w" ? 1 : -1;
  for (const dc of [-1, 1]) {
    const pr = targetR + pawnDir;
    const pc = targetC + dc;
    if (inBounds(pr, pc)) {
      const p = board[pr][pc];
      if (p && p.color === byColor && p.type === "p") return true;
    }
  }

  const knightD = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
  for (const [dr, dc] of knightD) {
    const nr = targetR + dr;
    const nc = targetC + dc;
    if (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p && p.color === byColor && p.type === "n") return true;
    }
  }

  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const kr = targetR + dr;
      const kc = targetC + dc;
      if (inBounds(kr, kc)) {
        const p = board[kr][kc];
        if (p && p.color === byColor && p.type === "k") return true;
      }
    }
  }

  const orth = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (const [dr, dc] of orth) {
    let r = targetR + dr;
    let c = targetC + dc;
    while (inBounds(r, c)) {
      const p = board[r][c];
      if (p) {
        if (p.color === byColor && (p.type === "r" || p.type === "q")) return true;
        break;
      }
      r += dr;
      c += dc;
    }
  }

  const diag = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  for (const [dr, dc] of diag) {
    let r = targetR + dr;
    let c = targetC + dc;
    while (inBounds(r, c)) {
      const p = board[r][c];
      if (p) {
        if (p.color === byColor && (p.type === "b" || p.type === "q")) return true;
        break;
      }
      r += dr;
      c += dc;
    }
  }

  return false;
}

export function isInCheck(board, color) {
  const king = findKing(board, color);
  if (!king) return false;
  return isSquareAttacked(board, king.r, king.c, color === "w" ? "b" : "w");
}

function getPseudoMoves(state, r, c) {
  const { board, castling, enPassant } = state;
  const piece = board[r][c];
  if (!piece) return [];
  const { color, type } = piece;
  const opp = color === "w" ? "b" : "w";
  const moves = [];

  if (type === "p") {
    const dir = color === "w" ? -1 : 1;
    const startRow = color === "w" ? 6 : 1;
    const promoRow = color === "w" ? 0 : 7;
    if (inBounds(r + dir, c) && !board[r + dir][c]) {
      moves.push({ fromR: r, fromC: c, toR: r + dir, toC: c, promotion: r + dir === promoRow });
      if (r === startRow && !board[r + dir * 2][c]) {
        moves.push({ fromR: r, fromC: c, toR: r + dir * 2, toC: c, doublePush: true });
      }
    }
    for (const dc of [-1, 1]) {
      const tr = r + dir;
      const tc = c + dc;
      if (!inBounds(tr, tc)) continue;
      if (board[tr][tc] && board[tr][tc].color === opp) {
        moves.push({ fromR: r, fromC: c, toR: tr, toC: tc, capture: true, promotion: tr === promoRow });
      } else if (enPassant && enPassant.r === tr && enPassant.c === tc) {
        moves.push({ fromR: r, fromC: c, toR: tr, toC: tc, enPassant: true, capture: true });
      }
    }
  } else if (type === "n") {
    for (const [dr, dc] of [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]]) {
      const tr = r + dr;
      const tc = c + dc;
      if (inBounds(tr, tc) && board[tr][tc]?.color !== color) {
        moves.push({ fromR: r, fromC: c, toR: tr, toC: tc, capture: Boolean(board[tr][tc]) });
      }
    }
  } else if (type === "b" || type === "r" || type === "q") {
    const dirs = [];
    if (type === "b" || type === "q") dirs.push([1, 1], [1, -1], [-1, 1], [-1, -1]);
    if (type === "r" || type === "q") dirs.push([1, 0], [-1, 0], [0, 1], [0, -1]);
    for (const [dr, dc] of dirs) {
      let tr = r + dr;
      let tc = c + dc;
      while (inBounds(tr, tc)) {
        const target = board[tr][tc];
        if (!target) {
          moves.push({ fromR: r, fromC: c, toR: tr, toC: tc });
        } else {
          if (target.color === opp) {
            moves.push({ fromR: r, fromC: c, toR: tr, toC: tc, capture: true });
          }
          break;
        }
        tr += dr;
        tc += dc;
      }
    }
  } else if (type === "k") {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const tr = r + dr;
        const tc = c + dc;
        if (inBounds(tr, tc) && board[tr][tc]?.color !== color) {
          moves.push({ fromR: r, fromC: c, toR: tr, toC: tc, capture: Boolean(board[tr][tc]) });
        }
      }
    }
    const homeRow = color === "w" ? 7 : 0;
    if (r === homeRow && c === 4 && !isInCheck(board, color)) {
      const canK = color === "w" ? castling.wK : castling.bK;
      const canQ = color === "w" ? castling.wQ : castling.bQ;
      if (
        canK &&
        !board[homeRow][5] &&
        !board[homeRow][6] &&
        board[homeRow][7]?.type === "r" &&
        board[homeRow][7]?.color === color &&
        !isSquareAttacked(board, homeRow, 5, opp) &&
        !isSquareAttacked(board, homeRow, 6, opp)
      ) {
        moves.push({ fromR: r, fromC: c, toR: homeRow, toC: 6, castle: "K" });
      }
      if (
        canQ &&
        !board[homeRow][3] &&
        !board[homeRow][2] &&
        !board[homeRow][1] &&
        board[homeRow][0]?.type === "r" &&
        board[homeRow][0]?.color === color &&
        !isSquareAttacked(board, homeRow, 3, opp) &&
        !isSquareAttacked(board, homeRow, 2, opp)
      ) {
        moves.push({ fromR: r, fromC: c, toR: homeRow, toC: 2, castle: "Q" });
      }
    }
  }

  return moves;
}

function applyToBoard(board, move, promoType = "q") {
  const next = cloneBoard(board);
  const piece = next[move.fromR][move.fromC];
  next[move.fromR][move.fromC] = null;
  if (move.enPassant) {
    next[move.fromR][move.toC] = null;
  }
  if (move.castle === "K") {
    next[move.fromR][5] = next[move.fromR][7];
    next[move.fromR][7] = null;
  } else if (move.castle === "Q") {
    next[move.fromR][3] = next[move.fromR][0];
    next[move.fromR][0] = null;
  }
  next[move.toR][move.toC] = move.promotion ? { color: piece.color, type: promoType } : piece;
  return next;
}

export function getLegalMovesForSquare(state, r, c) {
  const piece = state.board[r][c];
  if (!piece || piece.color !== state.turn) return [];
  return getPseudoMoves(state, r, c).filter((m) => {
    const sim = applyToBoard(state.board, m);
    return !isInCheck(sim, piece.color);
  });
}

export function getAllLegalMoves(state) {
  const all = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (state.board[r][c]?.color === state.turn) {
        all.push(...getLegalMovesForSquare(state, r, c));
      }
    }
  }
  return all;
}

function hasInsufficientMaterial(board) {
  const pieces = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.type !== "k") pieces.push({ ...p, r, c });
    }
  }
  if (pieces.length === 0) return true;
  if (pieces.length === 1 && (pieces[0].type === "n" || pieces[0].type === "b")) return true;
  return false;
}

export function applyChessMove(state, move, promoType = "q") {
  const moving = state.board[move.fromR][move.fromC];
  const opp = moving.color === "w" ? "b" : "w";
  let capturedPiece = state.board[move.toR][move.toC];
  if (move.enPassant) {
    capturedPiece = state.board[move.fromR][move.toC];
  }

  const nextBoard = applyToBoard(state.board, move, promoType);
  const castling = { ...state.castling };
  if (moving.type === "k") {
    if (moving.color === "w") { castling.wK = false; castling.wQ = false; }
    else { castling.bK = false; castling.bQ = false; }
  }
  if (moving.type === "r") {
    if (move.fromR === 7 && move.fromC === 0) castling.wQ = false;
    if (move.fromR === 7 && move.fromC === 7) castling.wK = false;
    if (move.fromR === 0 && move.fromC === 0) castling.bQ = false;
    if (move.fromR === 0 && move.fromC === 7) castling.bK = false;
  }
  if (move.toR === 7 && move.toC === 0) castling.wQ = false;
  if (move.toR === 7 && move.toC === 7) castling.wK = false;
  if (move.toR === 0 && move.toC === 0) castling.bQ = false;
  if (move.toR === 0 && move.toC === 7) castling.bK = false;

  const enPassant = move.doublePush
    ? { r: (move.fromR + move.toR) / 2, c: move.fromC }
    : null;

  const captured = {
    w: [...state.captured.w],
    b: [...state.captured.b],
  };
  if (capturedPiece) {
    captured[moving.color].push(capturedPiece);
  }

  const nextHalfmove = moving.type === "p" || capturedPiece ? 0 : state.halfmove + 1;
  const nextState = {
    board: nextBoard,
    turn: opp,
    castling,
    enPassant,
    halfmove: nextHalfmove,
    fullmove: moving.color === "b" ? state.fullmove + 1 : state.fullmove,
    history: [...state.history],
    captured,
    status: "playing",
    winner: null,
  };

  const oppMoves = getAllLegalMoves(nextState);
  const oppInCheck = isInCheck(nextBoard, opp);
  if (oppMoves.length === 0) {
    nextState.status = oppInCheck ? "checkmate" : "stalemate";
    nextState.winner = oppInCheck ? (moving.color === "w" ? 1 : 2) : "draw";
  } else if (nextHalfmove >= 100 || hasInsufficientMaterial(nextBoard)) {
    nextState.status = "draw";
    nextState.winner = "draw";
  } else if (oppInCheck) {
    nextState.status = "check";
  }

  const sq = (r, c) => `${FILES[c]}${8 - r}`;
  let notation = "";
  if (move.castle === "K") notation = "O-O";
  else if (move.castle === "Q") notation = "O-O-O";
  else {
    const pLetter = moving.type === "p" ? (capturedPiece ? FILES[move.fromC] : "") : moving.type.toUpperCase();
    const cap = capturedPiece ? "x" : "";
    const promo = move.promotion ? `=${promoType.toUpperCase()}` : "";
    notation = `${pLetter}${cap}${sq(move.toR, move.toC)}${promo}`;
  }
  if (nextState.status === "checkmate") notation += "#";
  else if (nextState.status === "check") notation += "+";

  nextState.history.push({
    color: moving.color,
    notation,
    from: sq(move.fromR, move.fromC),
    to: sq(move.toR, move.toC),
  });

  return nextState;
}
