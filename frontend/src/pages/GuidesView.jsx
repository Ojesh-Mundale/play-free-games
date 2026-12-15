import React from "react";
import { GUIDES, CATEGORY_DEFINITIONS } from "../../../shared/gameSeoData.js";
import { getGameBySlug } from "../catalog";

export function GuidesHubView({ onNavigate }) {
  return (
    <section className="pf-guides-page">
      <nav className="pf-breadcrumbs" aria-label="Breadcrumb">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate("/");
          }}
        >
          Home
        </a>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Guides</span>
      </nav>

      <div className="pf-hub-header">
        <h1 className="pf-page-h1">PlayFree Gaming Guides &amp; Strategies</h1>
        <p className="pf-hub-lead">
          Practical guides, game rules, and high-score tactics written specifically around PlayFree&apos;s
          playable browser catalog—tested directly in the games.
        </p>
      </div>

      <div className="pf-guides-grid">
        {GUIDES.map((guide) => (
          <article key={guide.slug} className="pf-guide-card">
            <div className="pf-guide-meta">
              <span>{guide.readTime}</span>
              <span>Updated {guide.updatedAt}</span>
            </div>
            <h2>
              <a
                href={`/guides/${guide.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(`/guides/${guide.slug}`);
                }}
              >
                {guide.title}
              </a>
            </h2>
            <p>{guide.excerpt}</p>
            <div className="pf-tag-row">
              {guide.targetGames.slice(0, 3).map((slug) => {
                const g = getGameBySlug(slug);
                if (!g) return null;
                return (
                  <a
                    key={slug}
                    href={`/games/${slug}`}
                    className="pf-cat-chip"
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(`/games/${slug}`);
                    }}
                  >
                    {g.name}
                  </a>
                );
              })}
            </div>
            <a
              href={`/guides/${guide.slug}`}
              className="pf-inline-link"
              onClick={(e) => {
                e.preventDefault();
                onNavigate(`/guides/${guide.slug}`);
              }}
            >
              Read Guide →
            </a>
          </article>
        ))}
      </div>
    </section>
  );
}

export function GuideArticleView({ guide, onNavigate, renderGameCard }) {
  const targetGames = guide.targetGames
    .map((slug) => getGameBySlug(slug))
    .filter(Boolean);
  const otherGuides = GUIDES.filter((g) => g.slug !== guide.slug).slice(0, 3);

  return (
    <article className="pf-article-wrap">
      <nav className="pf-breadcrumbs" aria-label="Breadcrumb">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate("/");
          }}
        >
          Home
        </a>
        <span aria-hidden="true">/</span>
        <a
          href="/guides"
          onClick={(e) => {
            e.preventDefault();
            onNavigate("/guides");
          }}
        >
          Guides
        </a>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{guide.title}</span>
      </nav>

      <div className="legal-card pf-article-card">
        <div className="pf-guide-meta">
          <span>By {guide.author}</span>
          <span>{guide.readTime}</span>
          <span>Updated {guide.updatedAt}</span>
        </div>
        <h1 className="pf-page-h1">{guide.title}</h1>
        <p className="legal-lead">{guide.excerpt}</p>

        <div className="legal-body">
          {guide.sections.map((sec, idx) => (
            <section key={idx}>
              <h2>{sec.heading}</h2>
              {sec.paragraphs.map((p, pIdx) => (
                <p key={pIdx}>{p}</p>
              ))}
            </section>
          ))}
        </div>

        {guide.faqs && guide.faqs.length > 0 && (
          <section className="pf-faq-section" style={{ marginTop: 28 }}>
            <h2>Frequently Asked Questions</h2>
            <div className="pf-faq-list">
              {guide.faqs.map((f, idx) => (
                <details key={idx} open={idx === 0}>
                  <summary>{f.q}</summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
          </section>
        )}

        <div className="pf-tag-row" style={{ marginTop: 20 }}>
          {guide.relatedCategories.map((slug) => {
            const cat = CATEGORY_DEFINITIONS.find((c) => c.slug === slug);
            if (!cat) return null;
            return (
              <a
                key={slug}
                href={`/category/${slug}`}
                className="pf-cat-chip"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(`/category/${slug}`);
                }}
              >
                Explore {cat.name} Games
              </a>
            );
          })}
        </div>
      </div>

      {targetGames.length > 0 && (
        <section className="pf-related-section">
          <h2>Games Featured in This Guide</h2>
          <div className="grid gap-4 md:gap-5 grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
            {targetGames.map((g) => renderGameCard(g.id))}
          </div>
        </section>
      )}

      <section className="pf-related-section">
        <h2>More PlayFree Guides</h2>
        <div className="pf-guides-grid">
          {otherGuides.map((g) => (
            <article key={g.slug} className="pf-guide-card">
              <h3>
                <a
                  href={`/guides/${g.slug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(`/guides/${g.slug}`);
                  }}
                >
                  {g.title}
                </a>
              </h3>
              <p>{g.excerpt}</p>
            </article>
          ))}
        </div>
      </section>
    </article>
  );
}
