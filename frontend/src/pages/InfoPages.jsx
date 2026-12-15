import React from "react";
import { COFFEE_URL, CONTACT_EMAIL, CATEGORY_DEFINITIONS, GUIDES } from "../../../shared/gameSeoData.js";
import { catalog } from "../catalog";

export function InfoPageView({ infoPage, Icon, onNavigate }) {
  return (
    <section className="legal-card">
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
        <span aria-current="page">{infoPage.name}</span>
      </nav>

      <h1 className="pf-info-h1">
        <Icon name={infoPage.icon} size={26} />
        {infoPage.h1}
      </h1>

      <div className="legal-body">
        <p className="legal-lead">{infoPage.lead}</p>

        {infoPage.path === "/about" && (
          <>
            <h2>What Makes PlayFree Different</h2>
            <p>
              PlayFree Games hosts {catalog.length} free HTML5 browser games built to load quickly on desktop computers,
              Chromebooks, tablets, and mobile phones—without app installs, pop-up barriers, or mandatory registration.
            </p>
            <h2>Three Ways to Play</h2>
            <ul>
              <li>
                <strong>Single Player ({catalog.filter((g) => g.playMode === "single").length} Games):</strong> Instant solo runs
                from Dino Rush&apos;s 10 biomes and 3D challenges to logic grids, circuit routing, and 1-minute arcade games.
              </li>
              <li>
                <strong>2 Player Local &amp; Online ({catalog.filter((g) => g.playMode === "local2p").length} Games):</strong> Play
                head-to-head on one keyboard/screen or spin up a private 2P online room in Chess, Carrom, Air Hockey, Table Tennis, and more.
              </li>
              <li>
                <strong>Online Multiplayer Rooms ({catalog.filter((g) => g.playMode === "online").length} Games):</strong> Invite 2 to
                12 friends via 6-character codes or QR links in Draw &amp; Guess, Secret Imposter, Typing Battle, Word Chain, and Brain Battle.
              </li>
            </ul>
            <p>
              Explore our <a href="/games" onClick={(e) => { e.preventDefault(); onNavigate("/games"); }}>full game catalog</a>,
              browse <a href="/categories" onClick={(e) => { e.preventDefault(); onNavigate("/categories"); }}>all categories</a>, or
              read our <a href="/guides" onClick={(e) => { e.preventDefault(); onNavigate("/guides"); }}>gaming guides</a>.
            </p>
          </>
        )}

        {infoPage.path === "/privacy" && (
          <>
            <h2>1. Information We Do Not Collect</h2>
            <p>
              PlayFree Games does not ask for your name, phone number, home address, payment details, or account
              registration to browse or play any game on the site.
            </p>
            <h2>2. Game Progress &amp; Preferences</h2>
            <p>
              To make returning to your favorite titles effortless, your browser remembers practical play preferences—such as
              your favorite games, recently played list, personal best scores, sound mute choice, and light or dark theme
              selection. These records remain anonymous and tied only to your browser session.
            </p>
            <h2>3. General Usage Insights</h2>
            <p>
              We review high-level, aggregated interaction trends—such as how smoothly pages load and which game categories
              players explore most—to fix usability issues and improve mobile and desktop layouts. This information is used
              solely to make the arcade better and is never used to identify individual players.
            </p>
            <h2>4. Your Choices &amp; Control</h2>
            <ul>
              <li>You can clear your browser&apos;s site data at any time to reset saved scores, favorites, and history.</li>
              <li>You can toggle sound effects and light/dark themes directly from the top header whenever you like.</li>
              <li>If you contact us by email, we use your message only to respond to your question or feedback.</li>
            </ul>
            <h2>5. Policy Updates</h2>
            <p>
              As PlayFree Games grows with new games and features, this overview may be updated periodically. Continuing to
              enjoy the site reflects your acceptance of the latest version.
            </p>
          </>
        )}

        {infoPage.path === "/terms" && (
          <>
            <h2>1. Free Personal Entertainment</h2>
            <p>
              All games hosted on PlayFree Games are provided free of charge for personal, non-commercial entertainment
              directly inside your web browser—with no downloads or subscriptions required.
            </p>
            <h2>2. Scores &amp; Availability</h2>
            <p>
              Best scores and progress indicators are meant for personal challenge and enjoyment. While we work to keep every
              game smooth and accessible, specific titles, layouts, or saved records may be updated, balanced, or refreshed over time.
            </p>
            <h2>3. Respectful &amp; Fair Use</h2>
            <ul>
              <li>Do not attempt to disrupt site availability, overload services, or bypass normal gameplay flows.</li>
              <li>Automated scraping, bulk harvesting, or unauthorized redistribution of the site or its games is not permitted.</li>
              <li>Use the site in compliance with applicable local laws and regulations.</li>
            </ul>
            <h2>4. Original Content &amp; Branding</h2>
            <p>
              The PlayFree Games name, visual design, custom artwork, tutorials, and original game implementations belong to
              PlayFree Games and may not be copied, resold, or rebranded without prior permission.
            </p>
            <h2>5. Service Provided &ldquo;As Is&rdquo;</h2>
            <p>
              PlayFree Games is offered on an &ldquo;as is&rdquo; and &ldquo;as available&rdquo; basis without warranties of
              uninterrupted uptime or error-free operation across every device or browser version.
            </p>
          </>
        )}

        {infoPage.path === "/usage-guidelines" && (
          <>
            <h2>1. Learning Each Game Quickly</h2>
            <p>
              Every game page includes step-by-step instructions, keyboard and mobile controls, and strategy tips—and classic
              titles also include an animated &ldquo;How to Play&rdquo; preview right before you begin.
            </p>
            <h2>2. Controls Across Devices</h2>
            <ul>
              <li>
                <strong>Desktop:</strong> Use Arrow keys, WASD, Space, or game-specific keys shown below the stage, plus mouse
                clicks and drags where prompted.
              </li>
              <li>
                <strong>Mobile &amp; Touch:</strong> Tap or drag directly on the game stage or use the responsive on-screen
                buttons below the canvas.
              </li>
              <li>
                <strong>Quick Shortcuts:</strong> Press <strong>P</strong> to pause or <strong>Esc</strong> to exit back to the page.
              </li>
            </ul>
            <h2>3. Comfort &amp; Accessibility</h2>
            <p>
              All games are crafted to remain completely playable even when sound is muted. Visual cues, clear contrast, light
              and dark themes, and reduced-motion support ensure comfortable sessions day or night.
            </p>
            <h2>4. Building Your Collection</h2>
            <p>
              Tap the heart icon on any game card to save it under <strong>Favorites</strong>, revisit <strong>Recently Played</strong>,
              or share a personal best challenge card with friends.
            </p>
          </>
        )}

        {infoPage.path === "/contact" && (
          <>
            <h2>1. Reach Us by Email</h2>
            <p>
              For general questions, bug reports, game suggestions, or collaboration inquiries, send a message directly to:
            </p>
            <p>
              <a className="contact-link" href={`mailto:${CONTACT_EMAIL}`}>
                <Icon name="mail" />
                {CONTACT_EMAIL}
              </a>
            </p>
            <h2>2. Helpful Details to Include</h2>
            <ul>
              <li>The title or URL of the game or page you were visiting.</li>
              <li>Whether you were playing on a phone, tablet, Chromebook, or desktop computer.</li>
              <li>A quick description of the issue or your idea for making the experience even better.</li>
            </ul>
            <h2>3. Support Future Games</h2>
            <p>
              PlayFree Games is 100% free to play with zero intrusive paywalls. If you enjoy spending time here and want to help
              support ongoing development and new releases, you can treat the creator to a coffee:
            </p>
            <p>
              <a className="cta inline-cta" href={COFFEE_URL} target="_blank" rel="noopener noreferrer">
                <Icon name="coffee" />
                Buy me a coffee
              </a>
            </p>
          </>
        )}
      </div>
    </section>
  );
}

export function CategoriesHubView({ onNavigate }) {
  return (
    <section className="pf-hub-section">
      <nav className="pf-breadcrumbs" aria-label="Breadcrumb">
        <a href="/" onClick={(e) => { e.preventDefault(); onNavigate("/"); }}>Home</a>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Categories</span>
      </nav>
      <div className="pf-hub-header">
        <h1 className="pf-page-h1">Browse Game Categories</h1>
        <p className="pf-hub-lead">
          Explore all {catalog.length} free browser games organized by genre, mechanics, and play style.
        </p>
      </div>
      <div className="pf-cat-hub-grid">
        {CATEGORY_DEFINITIONS.map((cat) => {
          const count = catalog.filter(cat.filter).length;
          return (
            <a
              key={cat.slug}
              href={`/category/${cat.slug}`}
              className="pf-cat-hub-card"
              onClick={(e) => {
                e.preventDefault();
                onNavigate(`/category/${cat.slug}`);
              }}
            >
              <div className="pf-cat-hub-top">
                <h2>{cat.name}</h2>
                <span className="mode-pill is-local2p">{count} Games</span>
              </div>
              <p>{cat.metaDescription}</p>
            </a>
          );
        })}
      </div>
    </section>
  );
}

export function NotFoundView({ onNavigate }) {
  return (
    <section className="legal-card pf-not-found">
      <h1 className="pf-page-h1">Page Not Found (404)</h1>
      <p className="legal-lead">
        Sorry, that page doesn&apos;t exist on PlayFree Games. Jump straight back into one of our free browser game hubs below!
      </p>
      <div className="pf-tag-row" style={{ marginTop: 18 }}>
        <a href="/" className="cta inline-cta" onClick={(e) => { e.preventDefault(); onNavigate("/"); }}>
          Back to Home
        </a>
        <a href="/games" className="pf-cat-chip" onClick={(e) => { e.preventDefault(); onNavigate("/games"); }}>
          All 58 Games
        </a>
        <a href="/two-player" className="pf-cat-chip" onClick={(e) => { e.preventDefault(); onNavigate("/two-player"); }}>
          2 Player Games
        </a>
        <a href="/multiplayer" className="pf-cat-chip" onClick={(e) => { e.preventDefault(); onNavigate("/multiplayer"); }}>
          Online Multiplayer
        </a>
        <a href="/guides" className="pf-cat-chip" onClick={(e) => { e.preventDefault(); onNavigate("/guides"); }}>
          Gaming Guides
        </a>
      </div>
      <h2 style={{ marginTop: 28 }}>Popular Guides</h2>
      <ul className="pf-bullet-list">
        {GUIDES.map((g) => (
          <li key={g.slug}>
            <a href={`/guides/${g.slug}`} onClick={(e) => { e.preventDefault(); onNavigate(`/guides/${g.slug}`); }}>
              {g.title}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
