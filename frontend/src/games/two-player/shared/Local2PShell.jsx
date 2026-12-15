import React, { Suspense, lazy, useEffect, useRef, useState } from "react";
import "./twoPlayer.css";

const GAME_COMPONENTS = {
  "chess": lazy(() => import("../chess/ChessGame")),
  "carrom": lazy(() => import("../carrom/CarromGame")),
  "air-hockey": lazy(() => import("../air-hockey/AirHockeyGame")),
  "table-tennis": lazy(() => import("../table-tennis/TableTennisGame")),
  "connect-four": lazy(() => import("../connect-four/ConnectFourGame")),
  "checkers": lazy(() => import("../checkers/CheckersGame")),
  "dots-and-boxes": lazy(() => import("../dots-and-boxes/DotsAndBoxesGame")),
  "mini-golf": lazy(() => import("../mini-golf/MiniGolfGame")),
  "finger-football": lazy(() => import("../finger-football/FingerFootballGame")),
  "tug-of-war": lazy(() => import("../tug-of-war/TugOfWarGame")),
  "reaction-duel": lazy(() => import("../reaction-duel/ReactionDuelGame")),
  "table-curling": lazy(() => import("../table-curling/TableCurlingGame")),
};

const HISTORY_KEY = "playfree_2p_history_v1";

function loadHistory() {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) || "{}");
  } catch {
    return {};
  }
}

export default function Local2PShell({ game, onExit, onSwitchOnline }) {
  const wrapRef = useRef(null);
  const [matchKey, setMatchKey] = useState(0);
  const [history, setHistory] = useState(() => loadHistory());

  const stats = history[game.slug] || { p1: 0, p2: 0, draws: 0 };

  const recordResult = (winner) => {
    setHistory((prev) => {
      const cur = prev[game.slug] || { p1: 0, p2: 0, draws: 0 };
      const nextEntry = {
        p1: cur.p1 + (winner === 1 ? 1 : 0),
        p2: cur.p2 + (winner === 2 ? 1 : 0),
        draws: cur.draws + (winner === "draw" ? 1 : 0),
      };
      const next = { ...prev, [game.slug]: nextEntry };
      try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onExit();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onExit]);

  const toggleFullscreen = () => {
    const el = wrapRef.current;
    if (!el) return;
    if (!document.fullscreenElement) el.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
  };

  const GameComp = GAME_COMPONENTS[game.slug];

  return (
    <div ref={wrapRef} className="tp-overlay" role="dialog" aria-label={game.name}>
      <header className="tp-topbar">
        <div className="tp-group">
          <button className="tp-btn" onClick={onExit}>
            ✕ Exit
          </button>
          <strong style={{ fontSize: 18 }}>{game.name}</strong>
          <span className="tp-pill">2P Local · Offline</span>
        </div>

        <div className="tp-group">
          <span className="tp-pill p1">P1 Wins: {stats.p1}</span>
          <span className="tp-pill">Draws: {stats.draws}</span>
          <span className="tp-pill p2">P2 Wins: {stats.p2}</span>
          {onSwitchOnline && (
            <button className="tp-btn tp-btn-mint" onClick={onSwitchOnline}>
              Play Online (2P Room)
            </button>
          )}
          <button
            className="tp-btn tp-btn-yellow"
            onClick={() => setMatchKey((k) => k + 1)}
          >
            Rematch / Restart
          </button>
          <button className="tp-btn" onClick={toggleFullscreen} title="Fullscreen">
            ⛶
          </button>
        </div>
      </header>

      <div className="tp-body">
        {GameComp ? (
          <Suspense
            fallback={
              <div className="tp-board-card">
                <strong>Loading {game.name}...</strong>
              </div>
            }
          >
            <GameComp key={matchKey} onMatchEnd={recordResult} onRematch={() => setMatchKey((k) => k + 1)} />
          </Suspense>
        ) : (
          <div className="tp-board-card">Game not found</div>
        )}
      </div>

      <footer className="tp-footer">
        <span><strong>Same-Device 2 Player:</strong> Play together offline with zero account required.</span>
        <span><strong>Esc:</strong> Return to Arcade</span>
      </footer>
    </div>
  );
}
