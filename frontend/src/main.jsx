import React, { useState, useEffect, useRef, useReducer, memo } from "react";
import { createRoot } from "react-dom/client";
import { games, cats, genres, tags, navs } from "./catalog";
import { icon, art } from "./art";
import { init } from "./engine";
import { prefs, connect, sync } from "./storage";
import "./style.css";
const COFFEE_URL = "https://buymeacoffee.com/ojesh";
const legalPages = [
  { name: "Privacy Policy", icon: "shield" },
  { name: "Terms of Service", icon: "scales" },
  { name: "Usage Guidelines", icon: "scroll" },
  { name: "Disclaimer & Cookies", icon: "info" },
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
  return (
    <article>
      <button aria-label={"Play " + games[i]} onClick={onPlay}>
        <div dangerouslySetInnerHTML={{ __html: covers[i] }} />
        <b>{games[i]}</b>
        <span className="genre">
          {cats[genres[i]]}
          {prefs.best[i] ? " · Best " + prefs.best[i] : ""}
        </span>
      </button>
      <button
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
  const [page, setPage] = useState("Home"),
    [query, search] = useState(""),
    [status, setStatus] = useState("Local only"),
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
  const q = query.trim().toLowerCase(),
    isLegal = !q && legalNames.includes(page),
    home = !q && page === "Home",
    title = q ? "Search results" : home ? "All games" : page;
  let ids = games.map((_, i) => i);
  if (q)
    ids = ids.filter((i) =>
      (games[i] + " " + cats[genres[i]] + " " + (tags[i] || ""))
        .toLowerCase()
        .includes(q),
    );
  else if (page === "Recent") ids = prefs.rec;
  else if (page === "Favorites") ids = prefs.fav;
  else if (cats.includes(page))
    ids = ids.filter((i) => genres[i] === cats.indexOf(page));
  const links = (items) =>
    items.map((n, j) => (
      <button
        key={n}
        className={!q && page === n ? "on" : ""}
        onClick={() => go(n)}
      >
        <Icon name={n === "All games" ? "Games" : n} />
        {n}
        {items === cats && <em>{genres.filter((v) => v === j).length}</em>}
      </button>
    ));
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
                <>
                  <p>
                    PlayFree Games requires no sign-ups, passwords, or personal
                    accounts. Game favorites, recent history, and best scores are
                    stored locally in your browser via <code>localStorage</code>.
                  </p>
                  <p>
                    When connected to our API, your browser syncs those game
                    preferences under a randomly generated anonymous bearer key.
                    The server stores only a SHA-256 hash of that key alongside
                    your game IDs and scores. Clearing your browser storage
                    removes access to that anonymous profile.
                  </p>
                  <p>
                    We also use Microsoft Clarity to understand aggregated usage
                    patterns and improve gameplay and mobile usability.
                  </p>
                </>
              )}
              {page === "Terms of Service" && (
                <>
                  <p>
                    PlayFree Games is provided free of charge for personal,
                    non-commercial entertainment directly in your web browser.
                  </p>
                  <p>
                    All games and site features are provided on an &ldquo;as
                    is&rdquo; basis without warranties of uninterrupted
                    availability. High scores are client-supplied for personal
                    records only.
                  </p>
                  <p>
                    Do not attempt to disrupt the API service, scrape
                    automated requests, or abuse server endpoints.
                  </p>
                </>
              )}
              {page === "Usage Guidelines" && (
                <>
                  <p>
                    Every game supports keyboard, mouse, and mobile touch
                    controls. Press <strong>P</strong> to pause during a run or{" "}
                    <strong>Esc</strong> to return to the dashboard.
                  </p>
                  <p>
                    All games are designed to be playable without audio and to
                    respect your system&apos;s reduced-motion settings. Toggle
                    sound or dark mode anytime from the top header.
                  </p>
                </>
              )}
              {page === "Disclaimer & Cookies" && (
                <>
                  <p>
                    Browser storage (<code>localStorage</code>) is used
                    exclusively to remember your dark/light theme, sound mute
                    preference, favorites, recent games, best scores, and
                    anonymous sync key.
                  </p>
                  <p>
                    Third-party analytics via Microsoft Clarity (
                    <code>clarity.ms</code>) may set cookies or collect
                    anonymized interaction telemetry to help us improve site
                    performance. External links such as Buy Me a Coffee are
                    governed by their own policies.
                  </p>
                </>
              )}
              {page === "Contact" && (
                <>
                  <p>
                    Have a game suggestion, bug report, or feedback about
                    PlayFree Games? Reach out directly by email:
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
                  <p>
                    If you enjoy playing PlayFree and want to support future
                    games and hosting, you can also support the creator on Buy
                    Me a Coffee:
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
                </>
              )}
            </section>
          ) : (
            <>
              {home && (
                <section id="hero">
                  <div>
                    <small>Single player &nbsp; / &nbsp; {games.length} games</small>
                    <h1>
                      Free games.
                      <br />
                      <span>Instant fun.</span>
                    </h1>
                    <p>
                      Pick a game and play right in your browser.
                      <br />
                      No downloads. No sign-ups.
                    </p>
                    <div className="buttons">
                      <button
                        id="random"
                        onClick={() =>
                          player.current.start(
                            Math.floor(Math.random() * games.length),
                          )
                        }
                      >
                        <Icon name="dice" />
                        Surprise me
                      </button>
                      <button id="all" onClick={() => go("All games")}>
                        <Icon name="Games" />
                        All games
                      </button>
                    </div>
                  </div>
                  <img
                    src="/console.svg"
                    alt="Handheld arcade with a mountain sunset"
                  />
                </section>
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
                    onPlay={() => player.current.start(i)}
                    onFav={() => favorite(i)}
                  />
                ))}
                {!ids.length && (
                  <p className="empty">
                    {q
                      ? "No matches. Try another game or category."
                      : page === "Recent"
                        ? "Games you play will appear here."
                        : "Tap a heart on any game to save it here."}
                  </p>
                )}
              </div>
            </>
          )}
        </div>
      </main>
      <Player />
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
        <h2 id="coffee-title">Enjoying PlayFree?</h2>
        <p>
          PlayFree is free with zero ads and 35 playable browser games. If
          you&apos;re having fun, consider fueling the next batch of games with
          a coffee!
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
