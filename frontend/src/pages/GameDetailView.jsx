import React, { lazy, Suspense, useState } from "react";
import { Heart, Maximize2, Play, Share2 } from "lucide-react";
import { art } from "../art";
import { CATEGORY_DEFINITIONS, GUIDES } from "../../../shared/gameSeoData.js";
import Breadcrumbs from "../components/Breadcrumbs";

const ShareCardModal = lazy(() => import("../components/ShareCardModal"));

export default function GameDetailView({
  game,
  bestScore = 0,
  challengeScore = 0,
  isFavorite = false,
  onPlay,
  onPlayFullscreen,
  onToggleFavorite,
  onNavigate,
  renderGameCard,
}) {
  const [shareOpen, setShareOpen] = useState(false);
  const matchingThemes = CATEGORY_DEFINITIONS.filter((c) => c.filter(game));
  const relatedGuides = GUIDES.filter((gd) => gd.targetGames.includes(game.slug));
  const modeClass =
    game.playMode === "local2p"
      ? "is-local2p"
      : game.playMode === "online"
        ? "is-online"
        : "is-single";

  return (
    <article className="pf-game-detail" aria-labelledby="game-detail-title">
      <Breadcrumbs
        items={[
          { name: "Home", path: "/" },
          { name: game.categoryName, path: `/category/${game.categorySlug}` },
          { name: game.name },
        ]}
        onNavigate={onNavigate}
      />

      {challengeScore > 0 && (
        <div className="pf-challenge-banner" role="status">
          <strong>Friend Challenge:</strong> Can you beat <b>{challengeScore.toLocaleString()}</b> points in {game.name}?
        </div>
      )}

      <section className="pf-game-hero">
        <div className="pf-game-hero-art" dangerouslySetInnerHTML={{ __html: art(game.id) }} />
        <div className="pf-game-hero-info">
          <div className="card-badges" style={{ marginTop: 0, marginBottom: 10 }}>
            <span className={`mode-pill ${modeClass}`}>{game.playerLabel}</span>
            <a
              className="mode-pill pf-pill-link"
              href={`/category/${game.categorySlug}`}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(`/category/${game.categorySlug}`);
              }}
            >
              {game.categoryName}
            </a>
            {game.isNew && <span className="mode-pill is-new">NEW</span>}
            {bestScore > 0 && (
              <span className="mode-pill is-local2p">Best {bestScore.toLocaleString()}</span>
            )}
          </div>

          <h1 id="game-detail-title" className="pf-page-h1">
            {game.name}
          </h1>
          <p className="pf-game-lead">{game.description}</p>

          <div className="pf-game-actions">
            <button type="button" className="cta pf-play-primary" onClick={() => onPlay(game.id)}>
              <Play size={16} strokeWidth={2.5} aria-hidden="true" />
              <span>Play Now</span>
            </button>
            <button
              type="button"
              className="pf-action-btn pf-icon-btn"
              onClick={() => onPlayFullscreen(game.id)}
              title="Fullscreen"
              aria-label="Fullscreen"
            >
              <Maximize2 size={18} strokeWidth={2.2} aria-hidden="true" />
            </button>
            <button
              type="button"
              className={`pf-action-btn ${isFavorite ? "is-faved" : ""}`}
              aria-pressed={isFavorite}
              aria-label={isFavorite ? `Remove ${game.name} from favorites` : `Add ${game.name} to favorites`}
              onClick={() => onToggleFavorite(game.id)}
            >
              <Heart size={16} strokeWidth={2.2} fill={isFavorite ? "currentColor" : "none"} aria-hidden="true" />
              <span>{isFavorite ? "Favorited" : "Favorite"}</span>
            </button>
            <button
              type="button"
              className="pf-action-btn is-mint"
              aria-label={`Share ${game.name}`}
              onClick={() => setShareOpen(true)}
            >
              <Share2 size={16} strokeWidth={2.2} aria-hidden="true" />
              <span>Share</span>
            </button>
          </div>
        </div>
      </section>

      <div className="pf-detail-grid">
        <section className="pf-detail-box">
          <h2>How to Play {game.name}</h2>
          <ol className="pf-step-list">
            {game.howToPlay.map((step, idx) => (
              <li key={idx}>{step}</li>
            ))}
          </ol>
        </section>

        <section className="pf-detail-box">
          <h2>Controls</h2>
          <h3>Keyboard &amp; Desktop Controls</h3>
          <ul className="pf-bullet-list">
            {game.keyboardControls.map((ctrl, idx) => (
              <li key={idx}>{ctrl}</li>
            ))}
          </ul>
          <h3>Mobile &amp; Touch Controls</h3>
          <ul className="pf-bullet-list">
            {game.mobileControls.map((ctrl, idx) => (
              <li key={idx}>{ctrl}</li>
            ))}
          </ul>
        </section>

        <section className="pf-detail-box">
          <h2>Objectives &amp; Scoring System</h2>
          <h3>Game Objective</h3>
          <p>{game.objectives}</p>
          <h3>Scoring Rules</h3>
          <p>{game.scoringSystem}</p>
          <h3>Available Game Modes</h3>
          <div className="pf-tag-row">
            {game.gameModes.map((mode) => (
              <span key={mode} className="pf-info-chip">
                {mode}
              </span>
            ))}
          </div>
        </section>

        <section className="pf-detail-box">
          <h2>Tips &amp; Strategies</h2>
          <ul className="pf-bullet-list">
            {game.tips.map((tip, idx) => (
              <li key={idx}>{tip}</li>
            ))}
          </ul>
        </section>
      </div>

      {game.faqs && game.faqs.length > 0 && (
        <section className="pf-detail-box pf-faq-section">
          <h2>Frequently Asked Questions About {game.name}</h2>
          <div className="pf-faq-list">
            {game.faqs.map((f, idx) => (
              <details key={idx} open={idx === 0}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </section>
      )}

      {game.relatedGames && game.relatedGames.length > 0 && (
        <section className="pf-related-section">
          <div className="pf-section-head">
            <h2>Related Games Like {game.name}</h2>
            <a
              href={`/category/${game.categorySlug}`}
              className="pf-inline-link"
              onClick={(e) => {
                e.preventDefault();
                onNavigate(`/category/${game.categorySlug}`);
              }}
            >
              More {game.categoryName} Games →
            </a>
          </div>
          <div className="grid gap-4 md:gap-5 grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
            {game.relatedGames.map((rel) => renderGameCard(rel.id))}
          </div>
        </section>
      )}

      <section className="pf-detail-box pf-category-links-box">
        <h2>Explore Categories &amp; Guides</h2>
        <div className="pf-tag-row">
          {matchingThemes.map((cat) => (
            <a
              key={cat.slug}
              href={`/category/${cat.slug}`}
              className="pf-cat-chip"
              onClick={(e) => {
                e.preventDefault();
                onNavigate(`/category/${cat.slug}`);
              }}
            >
              {cat.name} Games
            </a>
          ))}
          {relatedGuides.map((gd) => (
            <a
              key={gd.slug}
              href={`/guides/${gd.slug}`}
              className="pf-cat-chip is-yellow"
              onClick={(e) => {
                e.preventDefault();
                onNavigate(`/guides/${gd.slug}`);
              }}
            >
              Guide: {gd.title}
            </a>
          ))}
        </div>
      </section>

      {shareOpen && (
        <Suspense fallback={null}>
          <ShareCardModal
            game={game}
            bestScore={bestScore}
            onClose={() => setShareOpen(false)}
          />
        </Suspense>
      )}
    </article>
  );
}
