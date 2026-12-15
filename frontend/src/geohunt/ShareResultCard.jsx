import React, { useState } from "react";
import {
  MAX_MATCH_SCORE,
  MAX_ROUND_SCORE,
  formatDistance,
  getScoreRank,
  scoreEmojiBar,
} from "../../../shared/geohuntMath";
import { GAME_MODES, getCityMeta } from "./config";

export default function ShareResultCard({
  rounds = [],
  totalScore = 0,
  cityScope = "both",
  mode = "solo",
  dailyDate = null,
  leaderboard = null,
  onPlayAgain,
  onChangeMode,
  onExit,
}) {
  const [copied, setCopied] = useState(false);
  const rank = getScoreRank(totalScore);
  const cityMeta = getCityMeta(cityScope);
  const modeMeta = GAME_MODES.find((m) => m.id === mode) || GAME_MODES[0];

  function buildShareText() {
    const header =
      mode === "daily" && dailyDate
        ? `GeoHunt · Daily Mumbai (${dailyDate})`
        : `GeoHunt · ${modeMeta.title} (${cityMeta.title})`;
    const bars = rounds.map((r) => scoreEmojiBar(r.score)).join("");
    const lines = rounds.map(
      (r, idx) =>
        `R${idx + 1}: ${r.actual.locality} · ${r.timedOut ? "Time up" : formatDistance(r.distanceMeters)} · ${r.score} pts`,
    );
    return [
      `${header}`,
      `Score: ${totalScore.toLocaleString()} / ${MAX_MATCH_SCORE.toLocaleString()} ${rank.badge} ${rank.title}`,
      `${bars}`,
      ...lines,
      `Play on PlayFree Games: ${window.location.origin}`,
    ].join("\n");
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(buildShareText());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  }

  function handleDownloadPng() {
    const canvas = document.createElement("canvas");
    const W = 960;
    const H = 1080;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    // Paper background
    ctx.fillStyle = "#f7f5f0";
    ctx.fillRect(0, 0, W, H);

    // Subtle grid lines
    ctx.strokeStyle = "#25221f14";
    ctx.lineWidth = 2;
    for (let x = 0; x < W; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y < H; y += 48) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // Main Neobrutalist card shadow & frame
    ctx.fillStyle = "#25221f";
    ctx.beginPath();
    ctx.roundRect(62, 62, W - 112, H - 112, 24);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#25221f";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(50, 50, W - 112, H - 112, 24);
    ctx.fill();
    ctx.stroke();

    // Header pill
    ctx.fillStyle = "#ffda57";
    ctx.beginPath();
    ctx.roundRect(90, 92, 310, 48, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#25221f";
    ctx.font = "800 22px Inter, Arial, sans-serif";
    ctx.fillText("GEOHUNT · PLAYFREE", 114, 124);

    // Mode & city tag
    ctx.fillStyle = "#a1edcf";
    ctx.beginPath();
    ctx.roundRect(420, 92, 440, 48, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#25221f";
    ctx.font = "700 20px Inter, Arial, sans-serif";
    const subTag =
      mode === "daily" && dailyDate
        ? `Daily Mumbai · ${dailyDate}`
        : `${modeMeta.title} · ${cityMeta.title}`;
    ctx.fillText(subTag, 442, 123);

    // Big Score Box
    ctx.fillStyle = rank.color;
    ctx.beginPath();
    ctx.roundRect(90, 174, W - 192, 180, 18);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#25221f";
    ctx.font = "800 24px Inter, Arial, sans-serif";
    ctx.fillText(`RANK: ${rank.title.toUpperCase()}`, 124, 224);

    ctx.font = "900 78px Inter, Arial, sans-serif";
    ctx.fillText(
      `${totalScore.toLocaleString()} / 25,000`,
      124,
      312,
    );

    // 5 Rounds
    let y = 392;
    rounds.forEach((r, idx) => {
      ctx.fillStyle = idx % 2 === 0 ? "#f7f5f0" : "#ffffff";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(90, y, W - 192, 92, 14);
      ctx.fill();
      ctx.stroke();

      // Round badge
      ctx.fillStyle = "#25221f";
      ctx.beginPath();
      ctx.roundRect(110, y + 20, 54, 52, 10);
      ctx.fill();
      ctx.fillStyle = "#ffda57";
      ctx.font = "800 22px Inter, Arial, sans-serif";
      ctx.fillText(`R${idx + 1}`, 123, y + 54);

      // Location text
      ctx.fillStyle = "#25221f";
      ctx.font = "800 23px Inter, Arial, sans-serif";
      const label = `${r.actual.name} (${r.actual.locality})`.slice(0, 38);
      ctx.fillText(label, 184, y + 42);

      ctx.fillStyle = "#5c564e";
      ctx.font = "600 19px Inter, Arial, sans-serif";
      const distText = r.timedOut ? "No guess (Time up)" : `${formatDistance(r.distanceMeters)} away`;
      ctx.fillText(distText, 184, y + 72);

      // Score pill on right
      ctx.fillStyle = "#a1edcf";
      ctx.beginPath();
      ctx.roundRect(W - 285, y + 20, 155, 52, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#25221f";
      ctx.font = "800 22px Inter, Arial, sans-serif";
      ctx.fillText(`${r.score.toLocaleString()} pts`, W - 266, y + 54);

      y += 108;
    });

    // Footer
    ctx.fillStyle = "#5c564e";
    ctx.font = "700 20px Inter, Arial, sans-serif";
    ctx.fillText("PlayFree Games · Mumbai & Navi Mumbai Street Challenge", 92, H - 104);

    const a = document.createElement("a");
    a.download = `geohunt-${cityScope}-${Date.now()}.png`;
    a.href = canvas.toDataURL("image/png");
    a.click();
  }

  return (
    <div className="gh-result-card">
      <div className="gh-result-top">
        <span className="gh-pill gh-pill-yellow">
          {mode === "daily" && dailyDate
            ? `Daily Mumbai · ${dailyDate}`
            : `${modeMeta.title} · ${cityMeta.title}`}
        </span>
        <span className="gh-pill gh-pill-mint">
          {rank.badge} {rank.title}
        </span>
      </div>

      <div className="gh-result-score-box" style={{ background: rank.color }}>
        <div className="gh-result-score-label">FINAL MATCH SCORE</div>
        <div className="gh-result-score-value">
          {totalScore.toLocaleString()} <span>/ {MAX_MATCH_SCORE.toLocaleString()}</span>
        </div>
        <div className="gh-result-bars">
          {rounds.map((r, i) => (
            <span key={i} title={`Round ${i + 1}: ${r.score} pts`}>
              {scoreEmojiBar(r.score)}
            </span>
          ))}
        </div>
      </div>

      {leaderboard && leaderboard.length > 0 && (
        <div className="gh-mp-podium">
          <h4>Room Leaderboard</h4>
          {leaderboard.map((p, idx) => (
            <div key={p.id} className="gh-mp-row">
              <strong>
                #{idx + 1} {p.nickname}
              </strong>
              <span>{p.totalScore.toLocaleString()} pts</span>
            </div>
          ))}
        </div>
      )}

      <div className="gh-result-rounds">
        {rounds.map((r, idx) => (
          <div key={r.actual.id + idx} className="gh-result-round-row">
            <span className="gh-round-chip">R{idx + 1}</span>
            <div className="gh-round-meta">
              <strong>{r.actual.name}</strong>
              <small>
                {r.actual.locality} ·{" "}
                {r.timedOut
                  ? "Time ran out"
                  : r.distanceMeters != null
                    ? `${formatDistance(r.distanceMeters)} away`
                    : r.localityCorrect
                      ? "Correct locality"
                      : "Wrong locality"}
              </small>
            </div>
            <div className="gh-round-pts">
              <strong>{r.score.toLocaleString()}</strong>
              <div className="gh-mini-bar">
                <div
                  style={{
                    width: `${Math.min(100, (r.score / MAX_ROUND_SCORE) * 100)}%`,
                  }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="gh-result-actions">
        <button className="gh-btn gh-btn-yellow" onClick={handleCopy}>
          {copied ? "✓ Copied Summary!" : "📋 Copy Result"}
        </button>
        <button className="gh-btn gh-btn-mint" onClick={handleDownloadPng}>
          🖼️ Download Card
        </button>
        {onPlayAgain && (
          <button className="gh-btn" onClick={onPlayAgain}>
            ↻ Play Again
          </button>
        )}
        {onChangeMode && (
          <button className="gh-btn" onClick={onChangeMode}>
            Change Mode
          </button>
        )}
        {onExit && (
          <button className="gh-btn" onClick={onExit}>
            ✕ Back to PlayFree
          </button>
        )}
      </div>
    </div>
  );
}
