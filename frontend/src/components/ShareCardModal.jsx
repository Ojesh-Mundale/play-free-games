import React, { useMemo, useState } from "react";
import { X } from "lucide-react";
import { SITE_URL } from "../../../shared/gameSeoData.js";
import { generateQrMatrix } from "../games/online/shared/qrSvg";
import { trackEvent } from "../seo/analytics";

export default function ShareCardModal({ game, bestScore = 0, onClose }) {
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [includeChallenge, setIncludeChallenge] = useState(bestScore > 0);

  const shareUrl = useMemo(() => {
    const base = `${SITE_URL}/games/${game.slug}`;
    return includeChallenge && bestScore > 0 ? `${base}?challenge=${bestScore}` : base;
  }, [game.slug, includeChallenge, bestScore]);

  const shareText = useMemo(() => {
    if (includeChallenge && bestScore > 0) {
      return `I scored ${bestScore.toLocaleString()} in ${game.name} on PlayFree Games! Can you beat my score? Play free in your browser:`;
    }
    return `Play ${game.name} free in your browser on PlayFree Games (no downloads or sign-up):`;
  }, [game.name, includeChallenge, bestScore]);

  const qrMatrix = useMemo(() => (showQr ? generateQrMatrix(shareUrl) : null), [showQr, shareUrl]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      trackEvent("game_share", { game_slug: game.slug, method: "copy_link" });
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  const handleNativeShare = async () => {
    if (!navigator.share) return;
    try {
      await navigator.share({
        title: `${game.name} | PlayFree Games`,
        text: shareText,
        url: shareUrl,
      });
      trackEvent("game_share", { game_slug: game.slug, method: "native_share" });
    } catch {}
  };

  const handleDownloadCard = () => {
    const cv = document.createElement("canvas");
    cv.width = 960;
    cv.height = 504;
    const ctx = cv.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#f7f5f0";
    ctx.fillRect(0, 0, 960, 504);

    ctx.fillStyle = "#25221f";
    ctx.beginPath();
    ctx.roundRect(42, 42, 886, 426, 20);
    ctx.fill();

    ctx.fillStyle = "#fffdf6";
    ctx.strokeStyle = "#25221f";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(34, 34, 886, 426, 20);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#ffda57";
    ctx.fillRect(36, 36, 882, 84);
    ctx.strokeRect(36, 36, 882, 84);

    ctx.fillStyle = "#25221f";
    ctx.font = "bold 28px Inter, Arial, sans-serif";
    ctx.fillText("PlayFree Games · Challenge Card", 64, 88);

    ctx.font = "bold 46px Inter, Arial, sans-serif";
    ctx.fillText(game.name, 64, 198);

    ctx.font = "bold 22px Inter, Arial, sans-serif";
    ctx.fillStyle = "#58534b";
    ctx.fillText(
      bestScore > 0
        ? `Personal Best: ${bestScore.toLocaleString()} pts — Can you beat it?`
        : "Play free online in your browser — No downloads or login!",
      64,
      250,
    );

    ctx.fillStyle = "#a1edcf";
    ctx.beginPath();
    ctx.roundRect(64, 294, 420, 62, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#25221f";
    ctx.font = "bold 26px Inter, Arial, sans-serif";
    ctx.fillText(
      bestScore > 0 ? `TARGET SCORE: ${bestScore.toLocaleString()}` : `${game.playerLabel} · ${game.categoryName}`,
      86,
      334,
    );

    ctx.font = "bold 20px Inter, Arial, sans-serif";
    ctx.fillText(`play-free.games/games/${game.slug}`, 64, 420);

    const a = document.createElement("a");
    a.download = `playfree-${game.slug}-card.png`;
    a.href = cv.toDataURL("image/png");
    a.click();
    trackEvent("game_share", { game_slug: game.slug, method: "download_card" });
  };

  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedText = encodeURIComponent(`${shareText} ${shareUrl}`);

  return (
    <div className="pf-modal-backdrop" role="dialog" aria-modal="true" aria-label={`Share ${game.name}`}>
      <div className="pf-share-modal">
        <div className="pf-share-head">
          <h3>Share &amp; Challenge Friends</h3>
          <button type="button" className="pf-btn-sm pf-icon-btn" onClick={onClose} aria-label="Close share dialog">
            <X size={16} strokeWidth={2.4} aria-hidden="true" />
          </button>
        </div>

        <div className="pf-score-card">
          <div className="pf-score-card-top">
            <strong>PlayFree Games</strong>
            <span>{game.playerLabel}</span>
          </div>
          <h4>{game.name}</h4>
          {bestScore > 0 ? (
            <div className="pf-score-highlight">
              <span>Personal Best</span>
              <strong>{bestScore.toLocaleString()}</strong>
            </div>
          ) : (
            <p className="pf-score-tagline">Instant browser play · Zero downloads · Zero login</p>
          )}
          <div className="pf-score-url">{`play-free.games/games/${game.slug}`}</div>
        </div>

        {bestScore > 0 && (
          <label className="pf-challenge-toggle">
            <input
              type="checkbox"
              checked={includeChallenge}
              onChange={(e) => setIncludeChallenge(e.target.checked)}
            />
            <span>Include my {bestScore.toLocaleString()} challenge score in link</span>
          </label>
        )}

        <div className="pf-share-grid">
          <button className="pf-share-btn is-yellow" onClick={handleCopy}>
            {copied ? "✓ Link Copied!" : "Copy Game Link"}
          </button>
          <a
            className="pf-share-btn is-mint"
            href={`https://wa.me/?text=${encodedText}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackEvent("game_share", { game_slug: game.slug, method: "whatsapp" })}
          >
            WhatsApp
          </a>
          <a
            className="pf-share-btn"
            href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodedUrl}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackEvent("game_share", { game_slug: game.slug, method: "x" })}
          >
            Share on X
          </a>
          <a
            className="pf-share-btn"
            href={`https://t.me/share/url?url=${encodedUrl}&text=${encodeURIComponent(shareText)}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackEvent("game_share", { game_slug: game.slug, method: "telegram" })}
          >
            Telegram
          </a>
          <button className="pf-share-btn" onClick={() => setShowQr((v) => !v)}>
            {showQr ? "Hide QR Code" : "QR Code Link"}
          </button>
          <button className="pf-share-btn" onClick={handleDownloadCard}>
            Save Score Card
          </button>
          {typeof navigator !== "undefined" && typeof navigator.share === "function" && (
            <button className="pf-share-btn is-lavender" onClick={handleNativeShare}>
              Device Share
            </button>
          )}
        </div>

        {showQr && qrMatrix && (
          <div className="pf-qr-wrap">
            <svg width="160" height="160" viewBox={`0 0 ${qrMatrix.length} ${qrMatrix.length}`} aria-label={`QR code for ${game.name}`}>
              <rect width={qrMatrix.length} height={qrMatrix.length} fill="#fff" />
              {qrMatrix.map((row, r) =>
                row.map((val, c) =>
                  val ? <rect key={`${r}-${c}`} x={c} y={r} width="1" height="1" fill="#25221f" /> : null,
                ),
              )}
            </svg>
            <span>Scan to open {game.name}</span>
          </div>
        )}
      </div>
    </div>
  );
}
