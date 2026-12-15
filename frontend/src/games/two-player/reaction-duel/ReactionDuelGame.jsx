import React, { useEffect, useRef, useState } from "react";
import { sfx2p } from "../shared/sfx";

export default function ReactionDuelGame({ onMatchEnd, onRematch }) {
  const [round, setRound] = useState(1);
  const [scores, setScores] = useState({ 1: 0, 2: 0 });
  const [phase, setPhase] = useState("waiting"); // waiting | go | result | finished
  const [msg, setMsg] = useState("Wait for GREEN FLASH — do not false start!");
  const [winner, setWinner] = useState(null);
  const goTimeRef = useRef(0);
  const timerRef = useRef(null);

  const startRound = (nextRound) => {
    clearTimeout(timerRef.current);
    setRound(nextRound);
    setPhase("waiting");
    setMsg(`Round ${nextRound}/5 — Hands ready... wait for GREEN!`);
    const delay = 1400 + Math.random() * 2800;
    timerRef.current = setTimeout(() => {
      goTimeRef.current = performance.now();
      setPhase("go");
      setMsg("TAP NOW!");
      sfx2p.score();
    }, delay);
  };

  useEffect(() => {
    startRound(1);
    return () => clearTimeout(timerRef.current);
  }, []);

  const trigger = (player) => {
    if (phase === "result" || phase === "finished") return;
    clearTimeout(timerRef.current);
    const opp = player === 1 ? 2 : 1;

    let roundWinner = player;
    let info = "";
    if (phase === "waiting") {
      roundWinner = opp;
      sfx2p.foul();
      info = `P${player} False Started! Point to Player ${opp}!`;
    } else {
      const ms = Math.round(performance.now() - goTimeRef.current);
      sfx2p.hit();
      info = `P${player} reacted in ${ms} ms!`;
    }

    const nextScores = { ...scores, [roundWinner]: scores[roundWinner] + 1 };
    setScores(nextScores);
    setMsg(info);

    if (nextScores[1] >= 3 || nextScores[2] >= 3 || round >= 5) {
      const finalWin = nextScores[1] > nextScores[2] ? 1 : 2;
      setWinner(finalWin);
      setPhase("finished");
      sfx2p.win();
      onMatchEnd?.(finalWin);
    } else {
      setPhase("result");
      timerRef.current = setTimeout(() => startRound(round + 1), 1500);
    }
  };

  useEffect(() => {
    const onKD = (e) => {
      if (e.repeat) return;
      const k = e.key.toLowerCase();
      if (k === " " || k === "w" || k === "a") {
        e.preventDefault();
        trigger(1);
      } else if (k === "enter" || k === "arrowup" || k === "arrowright") {
        e.preventDefault();
        trigger(2);
      }
    };
    window.addEventListener("keydown", onKD);
    return () => window.removeEventListener("keydown", onKD);
  });

  return (
    <div className="tp-board-card" style={{ width: "min(100%, 660px)", textAlign: "center" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 14 }}>
        <span className="tp-pill p1">P1 Score: {scores[1]}</span>
        <strong>Best of 5 · Round {round}/5</strong>
        <span className="tp-pill p2">P2 Score: {scores[2]}</span>
      </div>

      <div
        style={{
          padding: "34px 16px",
          borderRadius: 14,
          border: "3px solid #25221f",
          background: phase === "go" ? "#4ade80" : phase === "waiting" ? "#ff786b" : "#ffda57",
          color: "#25221f",
          fontSize: 22,
          fontWeight: 900,
          marginBottom: 14,
          boxShadow: "4px 4px 0 #25221f",
        }}
      >
        {winner ? `Player ${winner} Wins the Duel (${scores[1]}–${scores[2]})!` : msg}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        <button
          className="tp-btn tp-btn-p1"
          style={{ padding: "22px 10px", fontSize: "clamp(13px, 3.4vw, 18px)" }}
          onPointerDown={() => trigger(1)}
        >
          PLAYER 1 (Space / W)
        </button>
        <button
          className="tp-btn tp-btn-p2"
          style={{ padding: "22px 10px", fontSize: "clamp(13px, 3.4vw, 18px)" }}
          onPointerDown={() => trigger(2)}
        >
          PLAYER 2 (Enter / ↑)
        </button>
      </div>

      {winner && (
        <button className="tp-btn tp-btn-yellow" style={{ marginTop: 14 }} onClick={onRematch}>
          Play Rematch
        </button>
      )}
    </div>
  );
}
