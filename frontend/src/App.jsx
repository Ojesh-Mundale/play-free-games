import React, { useState, useEffect, useRef, useReducer, memo, Suspense, lazy, useMemo } from "react";
import { games, catalog, cats, navs, DINO_RUSH_ID } from "./catalog";
import { icon, art } from "./art";
import { prefs, connect, sync } from "./storage";
import {
  HOME_SEO,
  MODE_PAGES,
  CATEGORY_DEFINITIONS,
  INFO_PAGES,
  GUIDES,
  COFFEE_URL,
  getEnrichedGame,
} from "../../shared/gameSeoData.js";
import { normalizePath, resolveRoute } from "./seo/routes";
import SEOHead from "./seo/SEOHead";
import { initAnalytics, trackEvent, trackPageView } from "./seo/analytics";
import GameDetailView from "./pages/GameDetailView";
import { GuidesHubView, GuideArticleView } from "./pages/GuidesView";
import { InfoPageView, CategoriesHubView, NotFoundView } from "./pages/InfoPages";

const DinoRushGame = lazy(() => import("./games/dino-rush/DinoRushGame"));
const OnlineShell = lazy(() => import("./games/online/shared/OnlineShell"));
const Local2PShell = lazy(() => import("./games/two-player/shared/Local2PShell"));

const SPOTLIGHT_DESCRIPTIONS = {
  "dino-rush":
    "Sprint across 10 dynamic biomes, brave 10 weather systems, master 15 power-ups, and conquer 25+ obstacles.",
};

const covers = games.map((_, i) => art(i));

const NAV_PATH_MAP = {
  "Home": "/",
  "All Games": "/games",
  "Single Player": "/single-player",
  "2 Player": "/two-player",
  "Online Multiplayer": "/multiplayer",
  "Recently Played": "/recent",
  "Favorites": "/favorites",
  "New Games": "/new-games",
};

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
        <button id="back" type="button">✕ Exit</button>
        <strong id="nameplate" />
        <button id="pause" type="button">Pause</button>
      </div>
      <div className="row flex items-center gap-2">
        <b id="score" />
        <span id="best" />
        <button id="reset" type="button">Restart</button>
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

function Card({ i, mounted, onOpenPage, onPlay, onFav }) {
  const meta = catalog[i];
  const selected = mounted && prefs.fav.includes(i);
  const best = mounted ? prefs.best[i] : 0;
  const modeClass =
    meta?.playMode === "local2p"
      ? "is-local2p"
      : meta?.playMode === "online"
        ? "is-online"
        : "is-single";
  const href = `/games/${meta.slug}`;

  return (
    <article className="pf-game-card">
      <a
        className="card-play"
        href={href}
        aria-label={`${meta.name} – Play free online`}
        onClick={(e) => {
          e.preventDefault();
          onOpenPage(href);
        }}
      >
        <div dangerouslySetInnerHTML={{ __html: covers[i] }} />
        <div className="card-body">
          <b>{games[i]}</b>
          <span className="genre">
            {cats[meta.genre]}
            {best ? " · Best " + best : ""}
          </span>
          <div className="card-badges">
            <span className={`mode-pill ${modeClass}`}>{meta?.playerLabel || "1P"}</span>
            {meta?.isNew && <span className="mode-pill is-new">NEW</span>}
          </div>
        </div>
      </a>
      <div className="pf-card-footer">
        <button
          type="button"
          className="pf-quick-play"
          aria-label={`Launch ${games[i]} now`}
          onClick={onPlay}
        >
          ▶ Play Now
        </button>
      </div>
      <button
        type="button"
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

export default function App({ initialPath = "/", initialSearch = "" }) {
  const [pathname, setPathname] = useState(() => normalizePath(initialPath));
  const [searchStr, setSearchStr] = useState(initialSearch || "");
  const [mounted, setMounted] = useState(false);
  const [query, setQuery] = useState("");
  const [modeFilter, setModeFilter] = useState("all");
  const [status, setStatus] = useState("Local only");
  const [dinoOpen, setDinoOpen] = useState(false);
  const [onlineSession, setOnlineSession] = useState(null);
  const [local2pGame, setLocal2pGame] = useState(null);
  const [engineReadyMsg, setEngineReadyMsg] = useState("");
  const [, refresh] = useReducer((n) => n + 1, 0);

  const playerRef = useRef(null);
  const enginePromiseRef = useRef(null);
  const inputRef = useRef(null);
  const helpRef = useRef(null);
  const coffeeRef = useRef(null);
  const playsRef = useRef(0);

  const route = useMemo(() => resolveRoute(pathname, searchStr), [pathname, searchStr]);

  function save() {
    sync(setStatus);
    refresh();
  }

  function hideDrawer() {
    if (typeof document !== "undefined") {
      document.body.classList.remove("opened");
    }
  }

  function toggleDrawer() {
    if (typeof document !== "undefined") {
      document.body.classList.toggle(window.innerWidth <= 900 ? "opened" : "closed");
    }
  }

  function navigate(targetPath, { replace = false } = {}) {
    const [rawPath, rawSearch] = String(targetPath || "/").split("?");
    const nextPath = normalizePath(rawPath);
    const nextSearch = rawSearch ? `?${rawSearch}` : "";
    if (typeof window !== "undefined") {
      const fullUrl = nextPath + nextSearch;
      if (replace) window.history.replaceState({}, "", fullUrl);
      else window.history.pushState({}, "", fullUrl);
      window.scrollTo(0, 0);
    }
    setPathname(nextPath);
    setSearchStr(nextSearch);
    setQuery("");
    setModeFilter("all");
    hideDrawer();
    const resolved = resolveRoute(nextPath, nextSearch);
    trackPageView(nextPath, resolved.title);
    if (resolved.type === "category") {
      trackEvent("category_selected", { category: resolved.category?.slug });
    }
  }

  useEffect(() => {
    setMounted(true);
    initAnalytics();
    document.body.classList.toggle("dark", !!prefs.dark);

    const params = new URLSearchParams(window.location.search);
    const initialRoom = params.get("room") || "";
    const initialGameSlug = params.get("game") || "";
    const qParam = params.get("q") || "";
    if (qParam) setQuery(qParam);
    if (initialRoom) {
      const targetGame =
        catalog.find((g) => g.slug === initialGameSlug) ||
        catalog.find((g) => g.playMode === "online");
      if (targetGame) {
        setOnlineSession({ game: targetGame, roomCode: initialRoom });
      }
    }

    connect(refresh, setStatus);
    const onOnline = () => connect(refresh, setStatus);
    const onPopState = () => {
      setPathname(normalizePath(window.location.pathname));
      setSearchStr(window.location.search || "");
      setQuery("");
      setModeFilter("all");
      hideDrawer();
    };
    const onKeyDown = (e) => {
      if (document.querySelector("dialog[open]")) return;
      if (
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") ||
        (e.key === "/" && e.target !== inputRef.current && e.target?.tagName !== "INPUT")
      ) {
        e.preventDefault();
        document.body.classList.remove("closed");
        if (window.innerWidth <= 900) document.body.classList.add("opened");
        inputRef.current?.focus();
        inputRef.current?.select();
      }
      if (e.key === "Escape") hideDrawer();
    };

    window.addEventListener("online", onOnline);
    window.addEventListener("popstate", onPopState);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("popstate", onPopState);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  useEffect(() => {
    if (mounted) {
      document.body.classList.toggle("dark", !!prefs.dark);
    }
  }, [mounted, prefs.dark]);

  async function ensureClassicEngine() {
    if (playerRef.current) return playerRef.current;
    if (!enginePromiseRef.current) {
      setEngineReadyMsg("Loading game engine...");
      enginePromiseRef.current = import("./engine").then(({ init }) => {
        const ctrl = init(prefs, save, refresh, () => {
          playsRef.current += 1;
          const n = playsRef.current;
          if (n === 2 || (n > 2 && (n - 2) % 4 === 0)) {
            setTimeout(() => {
              if (!document.querySelector("dialog[open]")) coffeeRef.current?.showModal();
            }, 260);
          }
        });
        playerRef.current = ctrl;
        setEngineReadyMsg("");
        return ctrl;
      });
    }
    return enginePromiseRef.current;
  }

  function flip(k) {
    prefs[k] = !prefs[k];
    save();
  }

  function favorite(i) {
    const j = prefs.fav.indexOf(i);
    if (j < 0) {
      prefs.fav.unshift(i);
      trackEvent("favorite_added", { game_slug: catalog[i]?.slug || String(i) });
    } else {
      prefs.fav.splice(j, 1);
    }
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

  async function launchGame(i, { fullscreen = false } = {}) {
    const meta = catalog[i];
    if (!meta) return;
    trackEvent("game_open", { game_slug: meta.slug, play_mode: meta.playMode });

    if (meta.engineType === "dino-rush") {
      recordRecentAndBest(i);
      setDinoOpen(true);
      if (fullscreen) {
        setTimeout(() => {
          document.querySelector(".dr-overlay")?.requestFullscreen?.().catch(() => {});
        }, 180);
      }
      return;
    }
    if (meta.engineType === "online2p" || meta.playMode === "local2p") {
      recordRecentAndBest(i);
      setLocal2pGame(meta);
      if (fullscreen) {
        setTimeout(() => {
          document.querySelector(".tp-overlay")?.requestFullscreen?.().catch(() => {});
        }, 180);
      }
      return;
    }
    if (meta.engineType === "online" || meta.playMode === "online") {
      recordRecentAndBest(i);
      setOnlineSession({ game: meta, roomCode: "" });
      return;
    }
    const ctrl = await ensureClassicEngine();
    ctrl.start(i);
    if (fullscreen) {
      document.getElementById("player")?.requestFullscreen?.().catch(() => {});
    }
  }

  const q = query.trim().toLowerCase();
  const spotlight = catalog[DINO_RUSH_ID];

  const navCount = (n) => {
    if (n === "All Games") return catalog.length;
    if (n === "Single Player") return catalog.filter((g) => g.playMode === "single").length;
    if (n === "2 Player") return catalog.filter((g) => g.playMode === "local2p").length;
    if (n === "Online Multiplayer") return catalog.filter((g) => g.playMode === "online").length;
    if (n === "Recently Played") return mounted ? prefs.rec.length : 0;
    if (n === "Favorites") return mounted ? prefs.fav.length : 0;
    if (n === "New Games") return catalog.filter((g) => g.isNew).length;
    const catDef = CATEGORY_DEFINITIONS.find((c) => c.name === n);
    if (catDef) return catalog.filter(catDef.filter).length;
    return null;
  };

  // Determine grid items for listing views (Home, Search, Mode Hubs, Category Pages, Personal Views)
  let listIds = [];
  if (q) {
    listIds = catalog
      .filter((g) =>
        (g.name + " " + cats[g.genre] + " " + g.playerLabel + " " + g.tags).toLowerCase().includes(q),
      )
      .map((g) => g.id);
  } else if (route.type === "personal") {
    const sourceList = route.personalMode === "fav" ? (mounted ? prefs.fav : []) : mounted ? prefs.rec : [];
    listIds = sourceList.filter((id) => Boolean(catalog[id]));
  } else if (route.type === "mode" || route.type === "category") {
    listIds = route.games.map((g) => g.id);
  } else if (route.type === "home") {
    listIds = catalog.map((g) => g.id);
  }

  if (modeFilter !== "all") {
    listIds = listIds.filter((i) => catalog[i]?.playMode === modeFilter);
  }

  const renderCard = (i) => (
    <Card
      key={i}
      i={i}
      mounted={mounted}
      onOpenPage={(href) => navigate(href)}
      onPlay={() => launchGame(i)}
      onFav={() => favorite(i)}
    />
  );

  const coreGenres = CATEGORY_DEFINITIONS.filter((c) => c.isCoreGenre);
  const themeGenres = CATEGORY_DEFINITIONS.filter((c) => !c.isCoreGenre);

  const challengeScore = useMemo(() => {
    const p = new URLSearchParams(searchStr || "");
    const raw = Number(p.get("challenge") || 0);
    return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 0;
  }, [searchStr]);

  const showListing =
    Boolean(q) ||
    route.type === "home" ||
    route.type === "mode" ||
    route.type === "category" ||
    route.type === "personal";

  return (
    <>
      <SEOHead route={route} />

      <aside>
        <div className="row logo flex items-center">
          <a
            id="brand"
            href="/"
            onClick={(e) => {
              e.preventDefault();
              navigate("/");
            }}
          >
            <Icon name="Arcade" size={31} fill="#ffda57" />
            PlayFree
          </a>
          <button id="fold" type="button" aria-label="Close sidebar" onClick={toggleDrawer}>
            <Icon name="panel" />
          </button>
        </div>

        <label id="search">
          <Icon name="search" />
          <input
            ref={inputRef}
            type="search"
            aria-label="Search games"
            placeholder="Search games"
            value={query}
            onChange={(e) => {
              const val = e.target.value;
              setQuery(val);
              if (val.trim().length >= 3) {
                trackEvent("search_performed", { query: val.trim().slice(0, 40) });
              }
              if (typeof window !== "undefined") window.scrollTo(0, 0);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                hideDrawer();
                inputRef.current?.blur();
              }
              if (e.key === "Escape") navigate("/");
            }}
          />
          <kbd>Ctrl K</kbd>
        </label>

        <nav aria-label="Main navigation">
          {navs.map((n) => {
            const href = NAV_PATH_MAP[n] || "/";
            const count = navCount(n);
            const active = !q && route.navActive === n;
            return (
              <a
                key={n}
                href={href}
                className={active ? "on" : ""}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(href);
                }}
              >
                <Icon name={n} />
                {n}
                {count != null ? <em>{count}</em> : null}
              </a>
            );
          })}
          <a
            href="/guides"
            className={!q && route.navActive === "Guides" ? "on" : ""}
            onClick={(e) => {
              e.preventDefault();
              navigate("/guides");
            }}
          >
            <Icon name="scroll" />
            Guides
            <em>{GUIDES.length}</em>
          </a>
        </nav>

        <h2 className="pf-side-heading">Categories</h2>
        <div id="filters">
          {coreGenres.map((c) => {
            const count = navCount(c.name);
            const active = !q && route.navActive === c.name;
            const href = `/category/${c.slug}`;
            return (
              <a
                key={c.slug}
                href={href}
                className={active ? "on" : ""}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(href);
                }}
              >
                <Icon name={c.name} />
                {c.name}
                {count != null ? <em>{count}</em> : null}
              </a>
            );
          })}
          <a
            href="/categories"
            className={!q && route.navActive === "Categories" ? "on" : ""}
            onClick={(e) => {
              e.preventDefault();
              navigate("/categories");
            }}
          >
            <Icon name="globe" />
            All Categories
            <em>{CATEGORY_DEFINITIONS.length}</em>
          </a>
        </div>

        <h2 className="pf-side-heading">Legal &amp; Info</h2>
        <div id="legal">
          {INFO_PAGES.map((item) => {
            const active = !q && route.navActive === item.name;
            return (
              <a
                key={item.path}
                href={item.path}
                className={active ? "on" : ""}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(item.path);
                }}
              >
                <Icon name={item.icon} />
                {item.navLabel}
              </a>
            );
          })}
        </div>

        <div id="bottom">
          <a
            className="coffee-drawer"
            href={COFFEE_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={hideDrawer}
          >
            <Icon name="coffee" />
            Buy me a coffee
          </a>
          <button
            id="info"
            type="button"
            onClick={() => {
              hideDrawer();
              helpRef.current?.showModal();
            }}
          >
            <Icon name="info" />
            How to play
          </button>
        </div>
      </aside>

      <div id="veil" onClick={hideDrawer} />

      <main>
        <header className="flex items-center gap-2 sm:gap-3">
          <button id="menu" type="button" aria-label="Open navigation menu" onClick={toggleDrawer}>
            <Icon name="hamburger" size={20} />
          </button>
          <b>{q ? "Search results" : route.headerTitle}</b>
          <span id="local">{engineReadyMsg || status}</span>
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
            type="button"
            title={mounted && prefs.mute ? "Enable sound" : "Mute sound"}
            onClick={async () => {
              flip("mute");
              if (playerRef.current) playerRef.current.beep();
            }}
          >
            <Icon name={mounted && prefs.mute ? "mute" : "sound"} />
          </button>
          <button type="button" title="Toggle theme" onClick={() => flip("dark")}>
            <Icon name={mounted && prefs.dark ? "sun" : "moon"} />
          </button>
        </header>

        <div className="wrap">
          {!q && route.type === "game" ? (
            <GameDetailView
              game={getEnrichedGame(route.game.id)}
              bestScore={mounted ? prefs.best[route.game.id] || 0 : 0}
              challengeScore={challengeScore}
              isFavorite={mounted && prefs.fav.includes(route.game.id)}
              onPlay={(id) => launchGame(id)}
              onPlayFullscreen={(id) => launchGame(id, { fullscreen: true })}
              onToggleFavorite={(id) => favorite(id)}
              onNavigate={(href) => navigate(href)}
              renderGameCard={renderCard}
            />
          ) : !q && route.type === "guides" ? (
            <GuidesHubView onNavigate={(href) => navigate(href)} />
          ) : !q && route.type === "guide" ? (
            <GuideArticleView
              guide={route.guide}
              onNavigate={(href) => navigate(href)}
              renderGameCard={renderCard}
            />
          ) : !q && route.type === "categories" ? (
            <CategoriesHubView onNavigate={(href) => navigate(href)} />
          ) : !q && route.type === "info" ? (
            <InfoPageView infoPage={route.infoPage} Icon={Icon} onNavigate={(href) => navigate(href)} />
          ) : !q && route.type === "not-found" ? (
            <NotFoundView onNavigate={(href) => navigate(href)} />
          ) : showListing ? (
            <>
              {!q && route.type === "home" && (
                <>
                  <section id="hero">
                    <div>
                      <small>1P, 2P Online &amp; Party Rooms &nbsp; / &nbsp; {games.length} games</small>
                      <h1>
                        Play Free
                        <br />
                        <span>Online Games</span>
                      </h1>
                      <p>{HOME_SEO.subtitle}</p>
                      <div className="buttons">
                        <button
                          id="random"
                          type="button"
                          onClick={() => launchGame(Math.floor(Math.random() * games.length))}
                        >
                          <Icon name="dice" />
                          Surprise me
                        </button>
                        <a
                          id="all"
                          className="pf-hero-link-btn"
                          href="/two-player"
                          onClick={(e) => {
                            e.preventDefault();
                            navigate("/two-player");
                          }}
                        >
                          <Icon name="2 Player" />
                          2 Player Online
                        </a>
                        <a
                          className="pf-hero-link-btn"
                          href="/multiplayer"
                          onClick={(e) => {
                            e.preventDefault();
                            navigate("/multiplayer");
                          }}
                        >
                          <Icon name="Online Multiplayer" />
                          Online Rooms
                        </a>
                      </div>
                    </div>
                    <img
                      src="/console.svg"
                      alt="Handheld arcade console with a mountain sunset"
                      width="480"
                      height="360"
                      fetchPriority="high"
                    />
                  </section>

                  <section className="dino-featured" aria-label={`Featured Game ${spotlight.name}`}>
                    <div>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                        <span className="mode-pill is-new">FEATURED PICK</span>
                        <span className="mode-pill is-single">{spotlight.playerLabel}</span>
                        <span className="mode-pill">{cats[spotlight.genre]}</span>
                      </div>
                      <h2>
                        <a
                          href={`/games/${spotlight.slug}`}
                          className="pf-spotlight-link"
                          onClick={(e) => {
                            e.preventDefault();
                            navigate(`/games/${spotlight.slug}`);
                          }}
                        >
                          {spotlight.name}
                        </a>
                      </h2>
                      <p>{SPOTLIGHT_DESCRIPTIONS[spotlight.slug]}</p>
                      <div className="buttons">
                        <button type="button" className="cta" onClick={() => launchGame(spotlight.id)}>
                          <Icon name="spark" />
                          Play {spotlight.name}
                        </button>
                        <a
                          href={`/games/${spotlight.slug}`}
                          className="pf-hero-link-btn"
                          onClick={(e) => {
                            e.preventDefault();
                            navigate(`/games/${spotlight.slug}`);
                          }}
                        >
                          Controls &amp; Tips
                        </a>
                      </div>
                    </div>
                    <a
                      href={`/games/${spotlight.slug}`}
                      className="spotlight-art"
                      aria-label={`Open ${spotlight.name} page`}
                      onClick={(e) => {
                        e.preventDefault();
                        navigate(`/games/${spotlight.slug}`);
                      }}
                      dangerouslySetInnerHTML={{ __html: covers[spotlight.id] }}
                    />
                  </section>
                </>
              )}

              {!q && (route.type === "mode" || route.type === "category") && (
                <section className="pf-hub-banner">
                  <nav className="pf-breadcrumbs" aria-label="Breadcrumb">
                    {route.breadcrumbs.map((b, idx) => (
                      <React.Fragment key={b.path}>
                        {idx > 0 && <span aria-hidden="true">/</span>}
                        {idx === route.breadcrumbs.length - 1 ? (
                          <span aria-current="page">{b.name}</span>
                        ) : (
                          <a
                            href={b.path}
                            onClick={(e) => {
                              e.preventDefault();
                              navigate(b.path);
                            }}
                          >
                            {b.name}
                          </a>
                        )}
                      </React.Fragment>
                    ))}
                  </nav>
                  <h1 className="pf-page-h1">{route.modePage?.h1 || route.category?.h1}</h1>
                  <p className="pf-hub-lead">{route.modePage?.intro || route.category?.intro}</p>
                </section>
              )}

              {!q && route.type === "personal" && (
                <section className="pf-hub-banner">
                  <h1 className="pf-page-h1">{route.headerTitle}</h1>
                  <p className="pf-hub-lead">
                    {route.personalMode === "fav"
                      ? "Games you marked with a heart are saved locally in your browser."
                      : "Jump straight back into games you opened recently."}
                  </p>
                </section>
              )}

              <div className="row flex items-center justify-between">
                <h2>
                  {q ? "Search results" : route.type === "home" ? "All Games" : `${route.headerTitle} Catalog`}
                  <em>{listIds.length}</em>
                </h2>
                <button id="view" type="button" onClick={() => flip("list")}>
                  <Icon name={mounted && prefs.list ? "Games" : "list"} />
                  {mounted && prefs.list ? "Grid view" : "List view"}
                </button>
              </div>

              <div className="mode-filters" role="group" aria-label="Filter by player count">
                {[
                  { id: "all", label: "All Player Modes" },
                  { id: "single", label: "1 Player (Solo)" },
                  { id: "local2p", label: "2 Player (Local & Online)" },
                  { id: "online", label: "Online Multiplayer" },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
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
                  (mounted && prefs.list ? "list" : "grid-cols-2 md:grid-cols-3 xl:grid-cols-4")
                }
              >
                {listIds.map(renderCard)}
                {!listIds.length && (
                  <p className="empty">
                    {q
                      ? "No matches. Try another game or category."
                      : route.personalMode === "rec"
                        ? "Games you play will appear here."
                        : route.personalMode === "fav"
                          ? "Tap a heart on any game to save it here."
                          : "No games match this filter."}
                  </p>
                )}
              </div>

              {!q && route.type === "home" && (
                <div className="pf-home-seo-sections">
                  <section className="pf-detail-box">
                    <div className="pf-section-head">
                      <h2>Explore by Player Mode &amp; Theme</h2>
                      <a
                        href="/categories"
                        className="pf-inline-link"
                        onClick={(e) => {
                          e.preventDefault();
                          navigate("/categories");
                        }}
                      >
                        All Categories →
                      </a>
                    </div>
                    <div className="pf-tag-row">
                      {MODE_PAGES.map((m) => (
                        <a
                          key={m.path}
                          href={m.path}
                          className="pf-cat-chip is-yellow"
                          onClick={(e) => {
                            e.preventDefault();
                            navigate(m.path);
                          }}
                        >
                          {m.navName}
                        </a>
                      ))}
                      {CATEGORY_DEFINITIONS.map((c) => (
                        <a
                          key={c.slug}
                          href={`/category/${c.slug}`}
                          className="pf-cat-chip"
                          onClick={(e) => {
                            e.preventDefault();
                            navigate(`/category/${c.slug}`);
                          }}
                        >
                          {c.name} ({catalog.filter(c.filter).length})
                        </a>
                      ))}
                    </div>
                  </section>

                  <section className="pf-detail-box">
                    <div className="pf-section-head">
                      <h2>Gaming Guides &amp; High-Score Tips</h2>
                      <a
                        href="/guides"
                        className="pf-inline-link"
                        onClick={(e) => {
                          e.preventDefault();
                          navigate("/guides");
                        }}
                      >
                        View All Guides →
                      </a>
                    </div>
                    <div className="pf-guides-grid">
                      {GUIDES.slice(0, 3).map((gd) => (
                        <article key={gd.slug} className="pf-guide-card">
                          <h3>
                            <a
                              href={`/guides/${gd.slug}`}
                              onClick={(e) => {
                                e.preventDefault();
                                navigate(`/guides/${gd.slug}`);
                              }}
                            >
                              {gd.title}
                            </a>
                          </h3>
                          <p>{gd.excerpt}</p>
                        </article>
                      ))}
                    </div>
                  </section>

                  <section className="pf-detail-box">
                    <h2>Why Play on PlayFree Games?</h2>
                    <p>
                      PlayFree Games brings together {catalog.length} free HTML5 browser games built for fast loading on
                      phones, laptops, and Chromebooks. Jump into solo challenges like{" "}
                      <a href="/games/dino-rush" onClick={(e) => { e.preventDefault(); navigate("/games/dino-rush"); }}>
                        Dino Rush
                      </a>
                      , share one screen or connect a 2P online room for{" "}
                      <a href="/games/chess" onClick={(e) => { e.preventDefault(); navigate("/games/chess"); }}>
                        Chess
                      </a>{" "}
                      and{" "}
                      <a href="/games/carrom" onClick={(e) => { e.preventDefault(); navigate("/games/carrom"); }}>
                        Carrom
                      </a>
                      , or host instant party rooms with up to 12 friends in{" "}
                      <a href="/games/draw-and-guess" onClick={(e) => { e.preventDefault(); navigate("/games/draw-and-guess"); }}>
                        Draw &amp; Guess
                      </a>{" "}
                      and{" "}
                      <a href="/games/secret-imposter" onClick={(e) => { e.preventDefault(); navigate("/games/secret-imposter"); }}>
                        Secret Imposter
                      </a>
                      —always with zero downloads and zero registration.
                    </p>
                  </section>

                  <section className="pf-detail-box pf-faq-section">
                    <h2>Frequently Asked Questions</h2>
                    <div className="pf-faq-list">
                      {HOME_SEO.faqs.map((f, idx) => (
                        <details key={idx} open={idx === 0}>
                          <summary>{f.q}</summary>
                          <p>{f.a}</p>
                        </details>
                      ))}
                    </div>
                  </section>
                </div>
              )}

              {!q && (route.modePage?.faqs?.length || route.category?.faqs?.length) ? (
                <div className="pf-home-seo-sections">
                  <section className="pf-detail-box pf-faq-section">
                    <h2>Frequently Asked Questions</h2>
                    <div className="pf-faq-list">
                      {(route.modePage?.faqs || route.category?.faqs).map((f, idx) => (
                        <details key={idx} open={idx === 0}>
                          <summary>{f.q}</summary>
                          <p>{f.a}</p>
                        </details>
                      ))}
                    </div>
                  </section>
                  {themeGenres.length > 0 && (
                    <section className="pf-detail-box">
                      <h2>More Curated Collections</h2>
                      <div className="pf-tag-row">
                        {CATEGORY_DEFINITIONS.map((c) => (
                          <a
                            key={c.slug}
                            href={`/category/${c.slug}`}
                            className="pf-cat-chip"
                            onClick={(e) => {
                              e.preventDefault();
                              navigate(`/category/${c.slug}`);
                            }}
                          >
                            {c.name} Games
                          </a>
                        ))}
                      </div>
                    </section>
                  )}
                </div>
              ) : null}
            </>
          ) : null}

          <footer className="pf-footer">
            <div className="pf-footer-grid">
              <div>
                <strong>PlayFree Games</strong>
                <p>
                  58 free instant browser games across solo, 2-player, and online multiplayer rooms.
                  No downloads or accounts required.
                </p>
              </div>
              <div>
                <h3>Play Modes</h3>
                <ul>
                  <li><a href="/games" onClick={(e) => { e.preventDefault(); navigate("/games"); }}>All Games</a></li>
                  <li><a href="/single-player" onClick={(e) => { e.preventDefault(); navigate("/single-player"); }}>Single Player</a></li>
                  <li><a href="/two-player" onClick={(e) => { e.preventDefault(); navigate("/two-player"); }}>2 Player Games</a></li>
                  <li><a href="/multiplayer" onClick={(e) => { e.preventDefault(); navigate("/multiplayer"); }}>Online Multiplayer</a></li>
                  <li><a href="/new-games" onClick={(e) => { e.preventDefault(); navigate("/new-games"); }}>New Games</a></li>
                </ul>
              </div>
              <div>
                <h3>Categories</h3>
                <ul>
                  {CATEGORY_DEFINITIONS.slice(0, 6).map((c) => (
                    <li key={c.slug}>
                      <a href={`/category/${c.slug}`} onClick={(e) => { e.preventDefault(); navigate(`/category/${c.slug}`); }}>
                        {c.name} Games
                      </a>
                    </li>
                  ))}
                  <li><a href="/categories" onClick={(e) => { e.preventDefault(); navigate("/categories"); }}>All Categories</a></li>
                </ul>
              </div>
              <div>
                <h3>Resources &amp; Info</h3>
                <ul>
                  <li><a href="/guides" onClick={(e) => { e.preventDefault(); navigate("/guides"); }}>Gaming Guides</a></li>
                  <li><a href="/about" onClick={(e) => { e.preventDefault(); navigate("/about"); }}>About PlayFree</a></li>
                  <li><a href="/contact" onClick={(e) => { e.preventDefault(); navigate("/contact"); }}>Contact</a></li>
                  <li><a href="/privacy" onClick={(e) => { e.preventDefault(); navigate("/privacy"); }}>Privacy Policy</a></li>
                  <li><a href="/terms" onClick={(e) => { e.preventDefault(); navigate("/terms"); }}>Terms of Service</a></li>
                  <li><a href="/sitemap.xml">Sitemap XML</a></li>
                </ul>
              </div>
            </div>
            <div className="pf-footer-bottom">
              <span>© 2026 PlayFree Games · play-free.games</span>
              <a href={COFFEE_URL} target="_blank" rel="noopener noreferrer">
                Support PlayFree (Buy me a coffee)
              </a>
            </div>
          </footer>
        </div>
      </main>

      <Player />

      {dinoOpen && (
        <Suspense
          fallback={
            <div className="dr-overlay" style={{ justifyContent: "center", alignItems: "center" }}>
              <strong>Loading Dino Rush...</strong>
            </div>
          }
        >
          <DinoRushGame
            bestScore={mounted ? prefs.best[DINO_RUSH_ID] || 0 : 0}
            onSaveScore={(score) => recordRecentAndBest(DINO_RUSH_ID, score)}
            onExit={() => setDinoOpen(false)}
          />
        </Suspense>
      )}

      {local2pGame && (
        <Suspense
          fallback={
            <div className="tp-overlay" style={{ justifyContent: "center", alignItems: "center" }}>
              <strong>Loading {local2pGame.name}...</strong>
            </div>
          }
        >
          <Local2PShell
            game={local2pGame}
            onExit={() => setLocal2pGame(null)}
            onSwitchOnline={() => {
              const target = local2pGame;
              setLocal2pGame(null);
              setOnlineSession({ game: target, roomCode: "" });
            }}
          />
        </Suspense>
      )}

      {onlineSession && (
        <Suspense
          fallback={
            <div className="dr-overlay" style={{ justifyContent: "center", alignItems: "center" }}>
              <strong>Loading {onlineSession.game.name}...</strong>
            </div>
          }
        >
          <OnlineShell
            game={onlineSession.game}
            initialRoomCode={onlineSession.roomCode}
            onExit={() => setOnlineSession(null)}
            onSwitchLocal={
              onlineSession.game.playMode === "local2p"
                ? () => {
                    const target = onlineSession.game;
                    setOnlineSession(null);
                    setLocal2pGame(target);
                  }
                : undefined
            }
          />
        </Suspense>
      )}

      <dialog id="help" ref={helpRef}>
        <h2>How to play</h2>
        <p>
          Choose a game and press Play. Use the controls or the keys shown. Press P to pause and Esc
          to exit.
        </p>
        <p>
          Favorites, recent games and best scores are saved locally and synced to an anonymous server
          profile when connected. Clearing browser data removes access to that profile.
        </p>
        <button type="button" onClick={() => helpRef.current?.close()}>
          Got it
        </button>
      </dialog>

      <dialog id="coffee-modal" ref={coffeeRef} aria-labelledby="coffee-title">
        <div className="coffee-badge">
          <Icon name="coffee" size={28} />
        </div>
        <h2 id="coffee-title">Support me to add more free games</h2>
        <p>
          Support me to add more free games! PlayFree is 100% free with zero ads—if you&apos;re
          having fun, a coffee helps keep new games coming.
        </p>
        <div className="coffee-actions">
          <a
            className="cta inline-cta"
            href={COFFEE_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => coffeeRef.current?.close()}
          >
            <Icon name="coffee" />
            Buy me a coffee
          </a>
          <button type="button" onClick={() => coffeeRef.current?.close()}>
            Maybe later
          </button>
        </div>
      </dialog>
    </>
  );
}
