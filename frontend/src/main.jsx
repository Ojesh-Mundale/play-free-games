import React, { useState, useEffect, useRef, useReducer, memo, Suspense, lazy } from "react";
import { createRoot } from "react-dom/client";
import { games, catalog, cats, genres, tags, navs, DINO_RUSH_ID } from "./catalog";
import { icon, art } from "./art";
import { init } from "./engine";
import { prefs, connect, sync } from "./storage";
import "./style.css";

const DinoRushGame = lazy(() => import("./games/dino-rush/DinoRushGame"));
const OnlineShell = lazy(() => import("./games/online/shared/OnlineShell"));

const SPOTLIGHT_DESCRIPTIONS = {
  "dino-rush": "Sprint across 10 dynamic biomes, brave 10 weather systems, master 15 power-ups, and conquer 25+ obstacles.",
  "chess": "Challenge a friend online with full legal moves, castling, en passant, promotion, and optional clocks.",
  "carrom": "Pocket coins and cover the Queen on a classic wooden carrom board with realistic striker physics.",
  "air-hockey": "Battle to 7 goals on a glowing neon rink with fast real-time puck physics.",
  "table-tennis": "Rally fast shots with edge spin and escalating ball speed in 2-player online matches.",
  "connect-four": "Drop discs head-to-head online and connect four in a row before your opponent.",
  "checkers": "Capture across the board with multi-jumps and king promotions in real-time 2P rooms.",
  "dots-and-boxes": "Claim lines and complete territory boxes across selectable grid sizes online.",
  "mini-golf": "Putt across slopes and hazards head-to-head in lowest-strokes 2-player duels.",
  "finger-football": "Flick team discs and score goals across a physics pitch against a friend online.",
  "tug-of-war": "Time your pulls and manage stamina to drag your opponent across the center line.",
  "reaction-duel": "Test millisecond reflexes across 5 rounds—watch out for false starts!",
  "table-curling": "Slide granite stones across ice and curl closest to the button to win the end.",
  "draw-and-guess": "Sketch secret words in real time while up to 12 players race to guess them in chat.",
  "secret-imposter": "Give clever 1-word clues and vote out the hidden imposter before time runs out.",
  "typing-battle": "Race live against opponents with real-time WPM and accuracy progress bars.",
  "memory-battle": "Watch glowing tile sequences and repeat longer patterns faster than your rivals.",
  "word-chain": "Link words starting with the previous word's final letter before the turn timer expires.",
  "mini-golf-online": "Compete with up to 8 players across multi-hole physics courses simultaneously.",
  "blind-builder": "Team up as Architect and Builder to reconstruct hidden colored block blueprints.",
  "invisible-tag": "Stand completely still to vanish—players only appear while moving across the arena!",
  "territory-capture": "Carve enclosed loops across a live shared grid to claim the largest territory.",
  "brain-battle": "Answer logic, math, and trivia challenges faster than opponents for speed bonuses.",
};
const SPOTLIGHT_POOL = catalog.filter((g) => g.isNew);
const INITIAL_SPOTLIGHT =
  SPOTLIGHT_POOL[Math.floor(Math.random() * SPOTLIGHT_POOL.length)] || catalog[DINO_RUSH_ID];
const COFFEE_URL = "https://buymeacoffee.com/ojesh";
const legalPages = [
  { name: "Privacy Policy", icon: "shield" },
  { name: "Terms of Service", icon: "scales" },
  { name: "Usage Guidelines", icon: "scroll" },
  { name: "Contact", icon: "mail" },
];
const legalNames = legalPages.map((p) => p.name);
const covers = games.map((_, i) => art(i));
function Icon({ name, fill, size }) {
  return (
    <span
      className="icon"
      dangerouslySetInnerHTML={{ __html: icon(name, fill, size) }}
    />
  );
}
const Player = memo(function Player() {
  return (
    <dialog id="player" aria-labelledby="nameplate">
      <div className="row flex items-center gap-2">
        <button id="back">✕ Exit</button>
        <strong id="nameplate" />
        <button id="pause">Pause</button>
      </div>
      <div className="row flex items-center gap-2">
        <b id="score" />
        <span id="best" />
        <button id="reset">Restart</button>
      </div>
      <div id="stage">
        <canvas width="720" height="720" />
        <div id="cover" />
      </div>
      <p id="tip" />
      <div id="controls" />
    </dialog>
  );
});
function Card({ i, onPlay, onFav }) {
  const selected = prefs.fav.includes(i);
  const meta = catalog[i];
  const modeClass =
    meta?.playMode === "local2p"
      ? "is-local2p"
      : meta?.playMode === "online"
        ? "is-online"
        : "is-single";
  return (
    <article>
      <button className="card-play" aria-label={"Play " + games[i]} onClick={onPlay}>
        <div dangerouslySetInnerHTML={{ __html: covers[i] }} />
        <div className="card-body">
          <b>{games[i]}</b>
          <span className="genre">
            {cats[genres[i]]}
            {prefs.best[i] ? " · Best " + prefs.best[i] : ""}
          </span>
          <div className="card-badges">
            <span className={`mode-pill ${modeClass}`}>{meta?.playerLabel || "1P"}</span>
            {meta?.isNew && <span className="mode-pill is-new">NEW</span>}
          </div>
        </div>
      </button>
      <button
        className="card-fav"
        aria-label={(selected ? "Unfavorite " : "Favorite ") + games[i]}
        aria-pressed={selected}
        onClick={onFav}
      >
        <Icon name="Favorites" fill={selected ? "#ff786b" : "none"} size={16} />
      </button>
    </article>
  );
}
function App() {
  const initialParams = new URLSearchParams(window.location.search);
  const initialRoom = initialParams.get("room") || "";
  const initialGameSlug = initialParams.get("game") || "";
  const initialOnlineGame = initialRoom
    ? catalog.find((g) => g.slug === initialGameSlug) || catalog.find((g) => g.playMode === "online")
    : null;
  const [page, setPage] = useState("Home"),
    [query, search] = useState(""),
    [modeFilter, setModeFilter] = useState("all"),
    [status, setStatus] = useState("Local only"),
    [dinoOpen, setDinoOpen] = useState(false),
    [onlineSession, setOnlineSession] = useState(
      initialOnlineGame ? { game: initialOnlineGame, roomCode: initialRoom } : null,
    ),
    [, refresh] = useReducer((n) => n + 1, 0);
  const player = useRef(),
    input = useRef(),
    help = useRef(),
    coffee = useRef(),
    plays = useRef(0);
  function save() {
    sync(setStatus);
    refresh();
  }
  function hide() {
    document.body.classList.remove("opened");
  }
  function toggle() {
    document.body.classList.toggle(innerWidth <= 900 ? "opened" : "closed");
  }
  function go(n) {
    setPage(n);
    search("");
    setModeFilter("all");
    hide();
    scrollTo(0, 0);
  }
  useEffect(() => {
    player.current = init(prefs, save, refresh, () => {
      plays.current += 1;
      const n = plays.current;
      if (n === 2 || (n > 2 && (n - 2) % 4 === 0)) {
        setTimeout(() => {
          if (!document.querySelector("dialog[open]")) coffee.current?.showModal();
        }, 260);
      }
    });
    connect(refresh, setStatus);
    window.addEventListener("online", () => connect(refresh, setStatus));
    document.addEventListener("keydown", (e) => {
      if (document.querySelector("dialog[open]")) return;
      if (
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") ||
        (e.key === "/" && e.target !== input.current)
      ) {
        e.preventDefault();
        document.body.classList.remove("closed");
        if (innerWidth <= 900) document.body.classList.add("opened");
        input.current.focus();
        input.current.select();
      }
      if (e.key === "Escape") hide();
    });
  }, []);
  useEffect(() => {
    document.body.classList.toggle("dark", !!prefs.dark);
  }, [prefs.dark]);
  function flip(k) {
    prefs[k] = !prefs[k];
    save();
  }
  function favorite(i) {
    const j = prefs.fav.indexOf(i);
    if (j < 0) prefs.fav.unshift(i);
    else prefs.fav.splice(j, 1);
    save();
  }
  function recordRecentAndBest(gameId, score = null) {
    const idx = prefs.rec.indexOf(gameId);
    if (idx >= 0) prefs.rec.splice(idx, 1);
    prefs.rec.unshift(gameId);
    if (prefs.rec.length > 16) prefs.rec.length = 16;
    if (typeof score === "number" && score > (prefs.best[gameId] || 0)) {
      prefs.best[gameId] = score;
    }
    save();
  }
  function launchGame(i) {
    const meta = catalog[i];
    if (!meta) return;
    if (meta.engineType === "dino-rush") {
      recordRecentAndBest(i);
      setDinoOpen(true);
      return;
    }
    if (meta.engineType === "online2p" || meta.engineType === "online" || meta.engineType === "local2p") {
      recordRecentAndBest(i);
      setOnlineSession({ game: meta, roomCode: "" });
      return;
    }
    player.current.start(i);
  }
  const q = query.trim().toLowerCase(),
    isLegal = !q && legalNames.includes(page),
    home = !q && page === "Home",
    title = q ? "Search results" : home ? "All Games" : page;
  let ids = catalog.map((g) => g.id);
  if (q) {
    ids = ids.filter((i) => {
      const g = catalog[i];
      return (g.name + " " + cats[g.genre] + " " + g.playerLabel + " " + g.tags)
        .toLowerCase()
        .includes(q);
    });
  } else if (page === "Recently Played") ids = prefs.rec.filter((id) => Boolean(catalog[id]));
  else if (page === "Favorites") ids = prefs.fav.filter((id) => Boolean(catalog[id]));
  else if (page === "Single Player") ids = ids.filter((i) => catalog[i].playMode === "single");
  else if (page === "2 Player") ids = ids.filter((i) => catalog[i].playMode === "local2p");
  else if (page === "Online Multiplayer") ids = ids.filter((i) => catalog[i].playMode === "online");
  else if (page === "New Games") ids = ids.filter((i) => catalog[i].isNew);
  else if (cats.includes(page))
    ids = ids.filter((i) => genres[i] === cats.indexOf(page));

  if (modeFilter !== "all") {
    ids = ids.filter((i) => catalog[i].playMode === modeFilter);
  }

  const navCount = (n) => {
    if (n === "All Games") return catalog.length;
    if (n === "Single Player") return catalog.filter((g) => g.playMode === "single").length;
    if (n === "2 Player") return catalog.filter((g) => g.playMode === "local2p").length;
    if (n === "Online Multiplayer") return catalog.filter((g) => g.playMode === "online").length;
    if (n === "Recently Played") return prefs.rec.length;
    if (n === "Favorites") return prefs.fav.length;
    if (n === "New Games") return catalog.filter((g) => g.isNew).length;
    if (cats.includes(n)) return catalog.filter((g) => g.genre === cats.indexOf(n)).length;
    return null;
  };
  const links = (items) =>
    items.map((n) => {
      const count = navCount(n);
      return (
        <button
          key={n}
          className={!q && page === n ? "on" : ""}
          onClick={() => go(n)}
        >
          <Icon name={n} />
          {n}
          {count != null ? <em>{count}</em> : null}
        </button>
      );
    });
  return (
    <>
      <aside>
        <div className="row logo flex items-center">
          <button id="brand" onClick={() => go("Home")}>
            <Icon name="Arcade" size={31} fill="#ffda57" />
            PlayFree
          </button>
          <button id="fold" aria-label="Close sidebar" onClick={toggle}>
            <Icon name="panel" />
          </button>
        </div>
        <label id="search">
          <Icon name="search" />
          <input
            ref={input}
            type="search"
            aria-label="Search games"
            placeholder="Search games"
            value={query}
            onChange={(e) => {
              search(e.target.value);
              scrollTo(0, 0);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                hide();
                input.current.blur();
              }
              if (e.key === "Escape") go("Home");
            }}
          />
          <kbd>Ctrl K</kbd>
        </label>
        <nav>{links(navs)}</nav>
        <h4>Categories</h4>
        <div id="filters">{links(cats)}</div>
        <h4>Legal &amp; Info</h4>
        <div id="legal">
          {legalPages.map((item) => (
            <button
              key={item.name}
              className={!q && page === item.name ? "on" : ""}
              onClick={() => go(item.name)}
            >
              <Icon name={item.icon} />
              {item.name}
            </button>
          ))}
        </div>
        <div id="bottom">
          <a
            className="coffee-drawer"
            href={COFFEE_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={hide}
          >
            <Icon name="coffee" />
            Buy me a coffee
          </a>
          <button
            id="info"
            onClick={() => {
              hide();
              help.current.showModal();
            }}
          >
            <Icon name="info" />
            How to play
          </button>
        </div>
      </aside>
      <div id="veil" onClick={hide} />
      <main>
        <header className="flex items-center gap-2 sm:gap-3">
          <button id="menu" aria-label="Open navigation menu" onClick={toggle}>
            <Icon name="hamburger" size={20} />
          </button>
          <b>{home ? "Dashboard" : title}</b>
          <span id="local">{status}</span>
          <a
            id="coffee-top"
            href={COFFEE_URL}
            target="_blank"
            rel="noopener noreferrer"
            title="Buy me a coffee"
            aria-label="Buy me a coffee"
          >
            <Icon name="coffee" />
          </a>
          <button
            title={prefs.mute ? "Enable sound" : "Mute sound"}
            onClick={() => {
              flip("mute");
              player.current.beep();
            }}
          >
            <Icon name={prefs.mute ? "mute" : "sound"} />
          </button>
          <button title="Toggle theme" onClick={() => flip("dark")}>
            <Icon name={prefs.dark ? "sun" : "moon"} />
          </button>
        </header>
        <div className="wrap">
          {isLegal ? (
            <section className="legal-card">
              <button className="back-btn" onClick={() => go("Home")}>
                ← Back to games
              </button>
              <h2>
                <Icon
                  name={legalPages.find((p) => p.name === page)?.icon || "info"}
                  size={24}
                />
                {page}
              </h2>
              {page === "Privacy Policy" && (
                <div className="legal-body">
                  <p className="legal-lead">
                    Welcome to PlayFree Games. Your privacy matters to us, and
                    this platform is built so you can jump straight into playing
                    without creating an account, entering a password, or
                    sharing personal details.
                  </p>
                  <h3>1. Information We Do Not Collect</h3>
                  <p>
                    PlayFree Games does not ask for your name, phone number,
                    home address, payment details, or account registration to
                    browse or play any game on the site.
                  </p>
                  <h3>2. Game Progress &amp; Preferences</h3>
                  <p>
                    To make returning to your favorite titles effortless, your
                    browser remembers practical play preferences—such as your
                    favorite games, recently played list, personal best scores,
                    sound mute choice, and light or dark theme selection. These
                    records remain anonymous and tied only to your browser
                    session.
                  </p>
                  <h3>3. General Usage Insights</h3>
                  <p>
                    We review high-level, aggregated interaction trends—such as
                    how smoothly pages load and which game categories players
                    explore most—to fix usability issues and improve mobile and
                    desktop layouts. This information is used solely to make the
                    arcade better and is never used to identify individual
                    players.
                  </p>
                  <h3>4. Your Choices &amp; Control</h3>
                  <ul>
                    <li>
                      You can clear your browser&apos;s site data at any time to
                      reset your saved scores, favorites, and recent history.
                    </li>
                    <li>
                      You can toggle sound effects and visual themes directly
                      from the top header whenever you like.
                    </li>
                    <li>
                      If you contact us by email, we use your message only to
                      respond to your question or feedback.
                    </li>
                  </ul>
                  <h3>5. Policy Updates</h3>
                  <p>
                    As PlayFree Games grows with new games and features, this
                    overview may be updated periodically. Continuing to enjoy
                    the site reflects your acceptance of the latest version.
                  </p>
                </div>
              )}
              {page === "Terms of Service" && (
                <div className="legal-body">
                  <p className="legal-lead">
                    By visiting and playing on PlayFree Games, you agree to
                    these clear, straightforward terms designed to keep the
                    platform free, reliable, and fun for everyone.
                  </p>
                  <h3>1. Free Personal Entertainment</h3>
                  <p>
                    All games hosted on PlayFree Games are provided free of
                    charge for personal, non-commercial entertainment directly
                    inside your web browser—with no downloads or subscriptions
                    required.
                  </p>
                  <h3>2. Scores &amp; Availability</h3>
                  <p>
                    Best scores and progress indicators are meant for personal
                    challenge and enjoyment. While we work to keep every game
                    smooth and accessible, specific titles, layouts, or saved
                    records may be updated, balanced, or refreshed over time.
                  </p>
                  <h3>3. Respectful &amp; Fair Use</h3>
                  <ul>
                    <li>
                      Do not attempt to disrupt site availability, overload
                      services, or bypass normal gameplay flows.
                    </li>
                    <li>
                      Automated scraping, bulk harvesting, or unauthorized
                      redistribution of the site or its games is not permitted.
                    </li>
                    <li>
                      Use the site in compliance with applicable local laws and
                      regulations.
                    </li>
                  </ul>
                  <h3>4. Original Content &amp; Branding</h3>
                  <p>
                    The PlayFree Games name, visual design, custom artwork,
                    tutorials, and original game implementations belong to
                    PlayFree Games and may not be copied, resold, or rebranded
                    without prior permission.
                  </p>
                  <h3>5. Service Provided &ldquo;As Is&rdquo;</h3>
                  <p>
                    PlayFree Games is offered on an &ldquo;as is&rdquo; and
                    &ldquo;as available&rdquo; basis without warranties of
                    uninterrupted uptime or error-free operation across every
                    device or browser version.
                  </p>
                </div>
              )}
              {page === "Usage Guidelines" && (
                <div className="legal-body">
                  <p className="legal-lead">
                    PlayFree Games is designed for instant, distraction-free
                    play on phones, tablets, and desktop computers. Here is a
                    quick guide to getting the most out of every session.
                  </p>
                  <h3>1. Learning Each Game Quickly</h3>
                  <p>
                    Every title includes an animated &ldquo;How to Play&rdquo;
                    preview right on its start screen before you begin. Take a
                    moment to watch the demonstration so you know the goal,
                    hazards, and controls before your run starts.
                  </p>
                  <h3>2. Controls Across Devices</h3>
                  <ul>
                    <li>
                      <strong>Desktop:</strong> Use Arrow keys, WASD, Space, or
                      game-specific keys shown below the stage, plus mouse
                      clicks and drags where prompted.
                    </li>
                    <li>
                      <strong>Mobile &amp; Touch:</strong> Tap or drag directly
                      on the game stage or use the responsive on-screen buttons
                      below the canvas. Open the top-left hamburger menu to
                      browse categories, search, or switch views.
                    </li>
                    <li>
                      <strong>Quick Shortcuts:</strong> Press <strong>P</strong>{" "}
                      to pause and revisit the animated tutorial anytime, or{" "}
                      <strong>Esc</strong> to return to the dashboard.
                    </li>
                  </ul>
                  <h3>3. Comfort &amp; Accessibility</h3>
                  <p>
                    All games are crafted to remain completely playable even
                    when sound is muted. Visual cues, clear contrast, light and
                    dark themes, and reduced-motion support ensure comfortable
                    sessions day or night.
                  </p>
                  <h3>4. Building Your Collection</h3>
                  <p>
                    Tap the heart icon on any game card to save it under{" "}
                    <strong>Favorites</strong>, check{" "}
                    <strong>Recent</strong> to jump back into titles you just
                    played, or hit <strong>Surprise me</strong> for a random
                    pick.
                  </p>
                </div>
              )}
              {page === "Contact" && (
                <div className="legal-body">
                  <p className="legal-lead">
                    Have feedback, spotted a bug, or want to suggest a brand-new
                    game idea for PlayFree Games? We would love to hear from
                    you!
                  </p>
                  <h3>1. Reach Us by Email</h3>
                  <p>
                    For general questions, bug reports, game suggestions, or
                    collaboration inquiries, send a message directly to:
                  </p>
                  <p>
                    <a
                      className="contact-link"
                      href="mailto:computerscienceconnect@gmail.com"
                    >
                      <Icon name="mail" />
                      computerscienceconnect@gmail.com
                    </a>
                  </p>
                  <h3>2. Helpful Details to Include</h3>
                  <ul>
                    <li>
                      The title of the game or page you were visiting.
                    </li>
                    <li>
                      Whether you were playing on a phone, tablet, or desktop
                      computer.
                    </li>
                    <li>
                      A quick description of the issue or your idea for making
                      the experience even better.
                    </li>
                  </ul>
                  <h3>3. Support Future Games</h3>
                  <p>
                    PlayFree Games is 100% free to play with zero intrusive
                    paywalls. If you enjoy spending time here and want to help
                    support ongoing development and new releases, you can treat
                    the creator to a coffee:
                  </p>
                  <p>
                    <a
                      className="cta inline-cta"
                      href={COFFEE_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Icon name="coffee" />
                      Buy me a coffee
                    </a>
                  </p>
                </div>
              )}
            </section>
          ) : (
            <>
              {home && (
                <>
                  <section id="hero">
                    <div>
                      <small>1P, 2P Online &amp; Party Rooms &nbsp; / &nbsp; {games.length} games</small>
                      <h1>
                        Free games.
                        <br />
                        <span>Instant fun.</span>
                      </h1>
                      <p>
                        Pick a solo adventure, duel a friend online, or join live party rooms.
                        <br />
                        No downloads. No sign-ups.
                      </p>
                      <div className="buttons">
                        <button
                          id="random"
                          onClick={() =>
                            launchGame(Math.floor(Math.random() * games.length))
                          }
                        >
                          <Icon name="dice" />
                          Surprise me
                        </button>
                        <button id="all" onClick={() => go("2 Player")}>
                          <Icon name="2 Player" />
                          2 Player Online
                        </button>
                        <button onClick={() => go("Online Multiplayer")}>
                          <Icon name="Online Multiplayer" />
                          Online Rooms
                        </button>
                      </div>
                    </div>
                    <img
                      src="/console.svg"
                      alt="Handheld arcade with a mountain sunset"
                    />
                  </section>

                  <section className="dino-featured" aria-label={`Featured Game ${INITIAL_SPOTLIGHT.name}`}>
                    <div>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                        <span className="mode-pill is-new">FEATURED PICK</span>
                        <span
                          className={`mode-pill ${
                            INITIAL_SPOTLIGHT.playMode === "single"
                              ? "is-single"
                              : INITIAL_SPOTLIGHT.playMode === "local2p"
                                ? "is-local2p"
                                : "is-online"
                          }`}
                        >
                          {INITIAL_SPOTLIGHT.playerLabel}
                        </span>
                        <span className="mode-pill">{cats[INITIAL_SPOTLIGHT.genre]}</span>
                      </div>
                      <h2>{INITIAL_SPOTLIGHT.name}</h2>
                      <p>
                        {SPOTLIGHT_DESCRIPTIONS[INITIAL_SPOTLIGHT.slug] ||
                          `Jump straight into ${INITIAL_SPOTLIGHT.name} right in your browser.`}
                      </p>
                      <div className="buttons">
                        <button className="cta" onClick={() => launchGame(INITIAL_SPOTLIGHT.id)}>
                          <Icon name="spark" />
                          Play {INITIAL_SPOTLIGHT.name}
                        </button>
                        {prefs.best[INITIAL_SPOTLIGHT.id] > 0 && (
                          <span className="mode-pill is-local2p">
                            Best {prefs.best[INITIAL_SPOTLIGHT.id].toLocaleString()}
                          </span>
                        )}
                      </div>
                    </div>
                    <div
                      className="spotlight-art"
                      dangerouslySetInnerHTML={{ __html: covers[INITIAL_SPOTLIGHT.id] }}
                    />
                  </section>
                </>
              )}
              <div className="row flex items-center justify-between">
                <h2>
                  {title}
                  <em>{ids.length}</em>
                </h2>
                <button id="view" onClick={() => flip("list")}>
                  <Icon name={prefs.list ? "Games" : "list"} />
                  {prefs.list ? "Grid view" : "List view"}
                </button>
              </div>
              <div className="mode-filters" role="group" aria-label="Filter by player count">
                {[
                  { id: "all", label: "All Player Modes" },
                  { id: "single", label: "1 Player (Solo)" },
                  { id: "local2p", label: "2 Player (Online)" },
                  { id: "online", label: "Online Multiplayer" },
                ].map((f) => (
                  <button
                    key={f.id}
                    className={`mode-filter-btn ${modeFilter === f.id ? "on" : ""}`}
                    onClick={() => setModeFilter(f.id)}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <div
                id="grid"
                className={
                  "grid gap-4 md:gap-5 " +
                  (prefs.list
                    ? "list"
                    : "grid-cols-2 md:grid-cols-3 xl:grid-cols-4")
                }
              >
                {ids.map((i) => (
                  <Card
                    key={i}
                    i={i}
                    onPlay={() => launchGame(i)}
                    onFav={() => favorite(i)}
                  />
                ))}
                {!ids.length && (
                  <p className="empty">
                    {q
                      ? "No matches. Try another game or category."
                      : page === "Recently Played"
                        ? "Games you play will appear here."
                        : page === "Favorites"
                          ? "Tap a heart on any game to save it here."
                          : "No games match this filter."}
                  </p>
                )}
              </div>
            </>
          )}
        </div>
      </main>
      <Player />
      {dinoOpen && (
        <Suspense fallback={<div className="dr-overlay" style={{ justifyContent: "center", alignItems: "center" }}><strong>Loading Dino Rush...</strong></div>}>
          <DinoRushGame
            bestScore={prefs.best[DINO_RUSH_ID] || 0}
            onSaveScore={(score) => recordRecentAndBest(DINO_RUSH_ID, score)}
            onExit={() => setDinoOpen(false)}
          />
        </Suspense>
      )}
      {onlineSession && (
        <Suspense fallback={<div className="dr-overlay" style={{ justifyContent: "center", alignItems: "center" }}><strong>Loading {onlineSession.game.name}...</strong></div>}>
          <OnlineShell
            game={onlineSession.game}
            initialRoomCode={onlineSession.roomCode}
            onExit={() => setOnlineSession(null)}
          />
        </Suspense>
      )}
      <dialog id="help" ref={help}>
        <h2>How to play</h2>
        <p>
          Choose a game and press Play. Use the controls or the keys shown.
          Press P to pause and Esc to exit.
        </p>
        <p>
          Favorites, recent games and best scores are saved locally and synced
          to an anonymous server profile when connected. Clearing browser data
          removes access to that profile.
        </p>
        <button onClick={() => help.current.close()}>Got it</button>
      </dialog>
      <dialog id="coffee-modal" ref={coffee} aria-labelledby="coffee-title">
        <div className="coffee-badge">
          <Icon name="coffee" size={28} />
        </div>
        <h2 id="coffee-title">Support me to add more free games</h2>
        <p>
          Support me to add more free games! PlayFree is 100% free with zero
          ads—if you&apos;re having fun, a coffee helps keep new games coming.
        </p>
        <div className="coffee-actions">
          <a
            className="cta inline-cta"
            href={COFFEE_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => coffee.current.close()}
          >
            <Icon name="coffee" />
            Buy me a coffee
          </a>
          <button onClick={() => coffee.current.close()}>Maybe later</button>
        </div>
      </dialog>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
