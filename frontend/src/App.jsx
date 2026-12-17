import React, { useState, useEffect, useRef, useReducer, memo, Suspense, lazy, useMemo } from "react";
import { io } from "socket.io-client";
import { Maximize2, Minimize2, Pause, Play, RotateCcw, X } from "lucide-react";
import { games, catalog, availableGames, cats, navs, DINO_RUSH_ID, DESI_STREETS_ID } from "./catalog";
import { icon, art } from "./art";
import { prefs, connect, sync } from "./storage";
import {
  HOME_SEO,
  CATEGORY_DEFINITIONS,
  COFFEE_URL,
  getEnrichedGame,
} from "../../shared/gameSeoData.js";
import { normalizePath, resolveRoute } from "./seo/routes";
import SEOHead from "./seo/SEOHead";
import { initAnalytics, trackEvent, trackPageView } from "./seo/analytics";
import { enterFullscreen, useFullscreen } from "./utils/fullscreen";
import Breadcrumbs from "./components/Breadcrumbs";
import GameDetailView from "./pages/GameDetailView";
import { GuidesHubView, GuideArticleView } from "./pages/GuidesView";
import { InfoPageView, CategoriesHubView, NotFoundView } from "./pages/InfoPages";

const DinoRushGame = lazy(() => import("./games/dino-rush/DinoRushGame"));
const DesiStreets3D = lazy(() => import("./games/desi-streets-3d/DesiStreets3D"));
const OnlineShell = lazy(() => import("./games/online/shared/OnlineShell"));
const Worlds3DHost = lazy(() => import("./games/worlds3d/Worlds3DHost"));
const FamousSoloHost = lazy(() => import("./games/famous-solo/FamousSoloHost"));

const SPOTLIGHT_DESCRIPTIONS = {
  "desi-streets-3d":
    "Explore a vibrant 3D Indian open world with Rapier physics, 9 drivable vehicles, markets, villages, trains, weather & day-night cycles.",
  "dino-rush":
    "Sprint across 10 dynamic biomes, dodge 25+ obstacles, and master 15 power-ups.",
};

const FEATURED_ORDER = [
  "desi-streets-3d",
  "sandbox-city",
  "stunt-arena-3d",
  "endless-highway",
  "wild-fox-3d",
  "neon-slope-3d",
  "metro-surfer",
  "crossy-hop",
  "cube-beat",
  "jetpack-dash",
  "moto-stunt-x",
  "bridge-mad",
  "trap-devil",
  "swing-hook",
  "rope-candy",
  "jungle-mart",
  "element-mix",
  "cookie-factory",
  "shadow-duel",
  "street-brawl",
  "dino-rush",
  "hill-driver",
  "city-driver",
  "jungle-dash",
  "snake-classic",
  "flappy-dash",
  "brick-breaker",
  "game-2048",
  "perfect-parking",
  "stack-the-city",
  "chess",
  "carrom",
  "air-hockey",
  "table-tennis",
  "connect-four",
  "checkers",
  "dots-and-boxes",
  "mini-golf",
  "finger-football",
  "tug-of-war",
  "reaction-duel",
  "draw-and-guess",
  "word-chain",
  "memory-battle",
  "typing-battle",
  "brain-battle",
  "mini-golf-online",
];
const ORDER_INDEX = new Map(FEATURED_ORDER.map((slug, idx) => [slug, idx]));
const orderedAvailableGames = [...availableGames].sort(
  (a, b) => (ORDER_INDEX.get(a.slug) ?? 999) - (ORDER_INDEX.get(b.slug) ?? 999),
);

const ADVENTURE_SLUGS = new Set([
  "desi-streets-3d",
  "sandbox-city",
  "endless-highway",
  "wild-fox-3d",
  "stunt-arena-3d",
  "metro-surfer",
  "moto-stunt-x",
  "bridge-mad",
  "dino-rush",
  "hill-driver",
  "city-driver",
  "jungle-dash",
  "perfect-parking",
]);

const covers = games.map((_, i) => art(i));

const NAV_PATH_MAP = {
  "Home": "/",
  "All Games": "/games",
  "Single Player": "/single-player",
  "2 Player Online": "/two-player",
  "Multiplayer": "/multiplayer",
  "Recently Played": "/recent",
  "Favorites": "/favorites",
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
  const dlgRef = useRef(null);
  const { isFullscreen, toggleFullscreen } = useFullscreen(dlgRef);
  return (
    <dialog ref={dlgRef} id="player" aria-labelledby="nameplate">
      <div className="pf-player-head">
        <div className="pf-player-group">
          <button id="back" type="button" aria-label="Exit game">
            <X size={16} strokeWidth={2.4} aria-hidden="true" />
            <span>Exit</span>
          </button>
          <strong id="nameplate" />
        </div>
        <div className="pf-player-group">
          <button
            id="fullscreen-btn"
            type="button"
            className="pf-icon-btn"
            title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
            aria-label={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
            onClick={toggleFullscreen}
          >
            {isFullscreen ? (
              <Minimize2 size={18} strokeWidth={2.2} aria-hidden="true" />
            ) : (
              <Maximize2 size={18} strokeWidth={2.2} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
      <div className="pf-player-sub">
        <div className="pf-player-group">
          <b id="score" />
          <span id="best" />
        </div>
        <div className="pf-player-group">
          <button id="pause" type="button" aria-label="Pause game">
            <Pause size={15} strokeWidth={2.4} aria-hidden="true" />
            <span>Pause</span>
          </button>
          <button id="reset" type="button" aria-label="Restart game">
            <RotateCcw size={15} strokeWidth={2.4} aria-hidden="true" />
            <span>Restart</span>
          </button>
        </div>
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

function Card({ i, mounted, onOpenPage, onPlay, onPlayFullscreen, onFav }) {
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
          aria-label={`Play ${games[i]}`}
          onClick={onPlay}
        >
          <Play size={14} strokeWidth={2.5} aria-hidden="true" />
          <span>Play</span>
        </button>
        <button
          type="button"
          className="pf-card-fullscreen"
          title="Fullscreen"
          aria-label={`Play ${games[i]} in Fullscreen`}
          onClick={onPlayFullscreen}
        >
          <Maximize2 size={17} strokeWidth={2.2} aria-hidden="true" />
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
  const [, setStatus] = useState("Online");
  const [onlineCount, setOnlineCount] = useState(null);
  const [dinoOpen, setDinoOpen] = useState(false);
  const [desiOpen, setDesiOpen] = useState(false);
  const [world3dGame, setWorld3dGame] = useState(null);
  const [famousSoloGame, setFamousSoloGame] = useState(null);
  const [onlineSession, setOnlineSession] = useState(null);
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
    const presenceSocket = io(
      (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "") || window.location.origin,
      { reconnectionAttempts: 10, reconnectionDelay: 1200, timeout: 12000 },
    );
    presenceSocket.on("connect", () => presenceSocket.emit("presence:join"));
    presenceSocket.on("presence:count", (count) => {
      setOnlineCount(Number.isInteger(count) && count > 0 ? count : null);
    });
    presenceSocket.on("disconnect", () => setOnlineCount(null));
    presenceSocket.on("connect_error", () => setOnlineCount(null));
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
      presenceSocket.disconnect();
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
    if (fullscreen) {
      enterFullscreen(document.documentElement);
    }

    if (meta.engineType === "desi-streets-3d") {
      recordRecentAndBest(i);
      setDesiOpen(true);
      return;
    }
    if (meta.engineType === "worlds3d") {
      recordRecentAndBest(i);
      setWorld3dGame(meta);
      return;
    }
    if (meta.engineType === "famous-solo") {
      recordRecentAndBest(i);
      setFamousSoloGame(meta);
      return;
    }
    if (meta.engineType === "dino-rush") {
      recordRecentAndBest(i);
      setDinoOpen(true);
      return;
    }
    if (
      meta.engineType === "online" ||
      meta.engineType === "online2p" ||
      meta.playMode === "online" ||
      meta.playMode === "local2p"
    ) {
      recordRecentAndBest(i);
      setOnlineSession({ game: meta, roomCode: "" });
      return;
    }
    const ctrl = await ensureClassicEngine();
    ctrl.start(i);
  }

  const q = query.trim().toLowerCase();
  const spotlight = catalog[DESI_STREETS_ID] || catalog[DINO_RUSH_ID];

  const navCount = (n) => {
    if (n === "All Games") return availableGames.length;
    if (n === "Single Player") return availableGames.filter((g) => g.playMode === "single").length;
    if (n === "2 Player Online") return availableGames.filter((g) => g.playMode === "local2p").length;
    if (n === "Multiplayer") return availableGames.filter((g) => g.playMode === "online").length;
    if (n === "Recently Played") return mounted ? prefs.rec.filter((id) => availableGames.some((g) => g.id === id)).length : 0;
    if (n === "Favorites") return mounted ? prefs.fav.filter((id) => availableGames.some((g) => g.id === id)).length : 0;
    const catDef = CATEGORY_DEFINITIONS.find((c) => c.name === n);
    if (catDef) return availableGames.filter(catDef.filter).length;
    return null;
  };

  // Determine grid items for listing views (Home, Search, Mode Hubs, Category Pages, Personal Views)
  let listIds = [];
  if (q) {
    listIds = orderedAvailableGames
      .filter((g) =>
        (g.name + " " + cats[g.genre] + " " + g.playerLabel + " " + g.tags).toLowerCase().includes(q),
      )
      .map((g) => g.id);
  } else if (route.type === "personal") {
    const sourceList = route.personalMode === "fav" ? (mounted ? prefs.fav : []) : mounted ? prefs.rec : [];
    listIds = sourceList.filter((id) => availableGames.some((g) => g.id === id));
  } else if (route.type === "mode" || route.type === "category") {
    listIds = [...route.games]
      .sort((a, b) => (ORDER_INDEX.get(a.slug) ?? 999) - (ORDER_INDEX.get(b.slug) ?? 999))
      .map((g) => g.id);
  } else if (route.type === "home") {
    listIds = orderedAvailableGames.map((g) => g.id);
  }

  if (modeFilter === "adventure") {
    listIds = listIds.filter((i) => ADVENTURE_SLUGS.has(catalog[i]?.slug));
  } else if (modeFilter !== "all") {
    listIds = listIds.filter((i) => catalog[i]?.playMode === modeFilter);
  }

  const renderCard = (i) => (
    <Card
      key={i}
      i={i}
      mounted={mounted}
      onOpenPage={(href) => navigate(href)}
      onPlay={() => launchGame(i)}
      onPlayFullscreen={() => launchGame(i, { fullscreen: true })}
      onFav={() => favorite(i)}
    />
  );

  const coreGenres = CATEGORY_DEFINITIONS.filter((c) => c.isCoreGenre);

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
            href="/category/driving-adventure"
            className={!q && route.navActive === "Driving & Adventure" ? "on" : ""}
            onClick={(e) => {
              e.preventDefault();
              navigate("/category/driving-adventure");
            }}
          >
            <Icon name="spark" />
            Adventure
            <em>{availableGames.filter((g) => ADVENTURE_SLUGS.has(g.slug)).length}</em>
          </a>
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
        <header className="pf-topbar">
          <button id="menu" type="button" aria-label="Open navigation menu" onClick={toggleDrawer}>
            <Icon name="hamburger" size={20} />
          </button>
          <b>{q ? "Search results" : route.headerTitle}</b>
          {engineReadyMsg && <span className="pf-loading-pill">{engineReadyMsg}</span>}
          <div className="pf-header-right">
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
              aria-label={mounted && prefs.mute ? "Enable sound" : "Mute sound"}
              onClick={async () => {
                flip("mute");
                if (playerRef.current) playerRef.current.beep();
              }}
            >
              <Icon name={mounted && prefs.mute ? "mute" : "sound"} />
            </button>
            <button
              type="button"
              title="Toggle theme"
              aria-label="Toggle theme"
              onClick={() => flip("dark")}
            >
              <Icon name={mounted && prefs.dark ? "sun" : "moon"} />
            </button>
            {onlineCount > 0 && (
              <span id="online-count" aria-live="polite" title={`${onlineCount} online now`}>
                <span aria-hidden="true" />
                {onlineCount} online
              </span>
            )}
          </div>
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
                      <small>Solo, 2P Online &amp; Multiplayer · {availableGames.length} classic games</small>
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
                          onClick={() => launchGame(availableGames[Math.floor(Math.random() * availableGames.length)].id)}
                        >
                          <Icon name="dice" />
                          Play Random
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
                          <Icon name="2 Player Online" />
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
                          <Icon name="Multiplayer" />
                          Multiplayer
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
                        <span className="mode-pill is-new">FEATURED</span>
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
                          Play Now
                        </button>
                        <button
                          type="button"
                          className="pf-hero-link-btn pf-icon-btn"
                          title="Fullscreen"
                          aria-label={`Play ${spotlight.name} in Fullscreen`}
                          onClick={() => launchGame(spotlight.id, { fullscreen: true })}
                        >
                          <Maximize2 size={18} strokeWidth={2.2} aria-hidden="true" />
                        </button>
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
                  <Breadcrumbs items={route.breadcrumbs} onNavigate={navigate} />
                  <h1 className="pf-page-h1">{route.modePage?.h1 || route.category?.h1}</h1>
                  <p className="pf-hub-lead">{route.modePage?.intro || route.category?.intro}</p>
                </section>
              )}

              {!q && route.type === "personal" && (
                <section className="pf-hub-banner">
                  <h1 className="pf-page-h1">{route.headerTitle}</h1>
                  <p className="pf-hub-lead">
                    {route.personalMode === "fav"
                      ? "Games you marked with a heart are saved in your browser."
                      : "Jump straight back into games you played recently."}
                  </p>
                </section>
              )}

              <div className="row flex items-center justify-between">
                <h2>
                  {q ? "Search results" : route.type === "home" ? "Games" : route.headerTitle}
                  <em>{listIds.length}</em>
                </h2>
                <button id="view" type="button" onClick={() => flip("list")}>
                  <Icon name={mounted && prefs.list ? "Games" : "list"} />
                  {mounted && prefs.list ? "Grid" : "List"}
                </button>
              </div>

              <div className="mode-filters" role="group" aria-label="Filter games">
                {[
                  { id: "all", label: "All Games" },
                  { id: "adventure", label: "Adventure & Driving" },
                  { id: "single", label: "Single Player" },
                  { id: "local2p", label: "2 Player Online" },
                  { id: "online", label: "Multiplayer" },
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
            </>
          ) : null}

          <footer className="pf-footer">
            <div className="pf-footer-grid">
              <div>
                <strong>PlayFree Games</strong>
                <p>
                  {availableGames.length} instant browser games across solo adventures, 2-player online duels, and multiplayer rooms.
                </p>
              </div>
              <div>
                <h3>Play Modes</h3>
                <ul>
                  <li><a href="/games" onClick={(e) => { e.preventDefault(); navigate("/games"); }}>All Games</a></li>
                  <li><a href="/single-player" onClick={(e) => { e.preventDefault(); navigate("/single-player"); }}>Single Player</a></li>
                  <li><a href="/two-player" onClick={(e) => { e.preventDefault(); navigate("/two-player"); }}>2 Player Online</a></li>
                  <li><a href="/multiplayer" onClick={(e) => { e.preventDefault(); navigate("/multiplayer"); }}>Multiplayer</a></li>
                  <li><a href="/category/driving-adventure" onClick={(e) => { e.preventDefault(); navigate("/category/driving-adventure"); }}>Driving &amp; Adventure</a></li>
                </ul>
              </div>
              <div>
                <h3>Categories</h3>
                <ul>
                  {coreGenres.map((c) => (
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
                <h3>Info</h3>
                <ul>
                  <li><a href="/guides" onClick={(e) => { e.preventDefault(); navigate("/guides"); }}>Guides</a></li>
                  <li><a href="/about" onClick={(e) => { e.preventDefault(); navigate("/about"); }}>About</a></li>
                  <li><a href="/contact" onClick={(e) => { e.preventDefault(); navigate("/contact"); }}>Contact</a></li>
                  <li><a href="/privacy" onClick={(e) => { e.preventDefault(); navigate("/privacy"); }}>Privacy</a></li>
                  <li><a href="/terms" onClick={(e) => { e.preventDefault(); navigate("/terms"); }}>Terms</a></li>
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

      {desiOpen && (
        <Suspense
          fallback={
            <div className="dr-overlay" style={{ justifyContent: "center", alignItems: "center" }}>
              <strong>Loading Desi Streets 3D World...</strong>
            </div>
          }
        >
          <DesiStreets3D
            onSaveProgress={(rupees) => recordRecentAndBest(DESI_STREETS_ID, rupees)}
            onExit={() => setDesiOpen(false)}
          />
        </Suspense>
      )}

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

      {world3dGame && (
        <Suspense
          fallback={
            <div className="dr-overlay" style={{ justifyContent: "center", alignItems: "center" }}>
              <strong>Loading {world3dGame.name}...</strong>
            </div>
          }
        >
          <Worlds3DHost
            game={world3dGame}
            bestScore={mounted ? prefs.best[world3dGame.id] || 0 : 0}
            onSaveScore={(score) => recordRecentAndBest(world3dGame.id, score)}
            onExit={() => setWorld3dGame(null)}
          />
        </Suspense>
      )}

      {famousSoloGame && (
        <Suspense
          fallback={
            <div className="dr-overlay" style={{ justifyContent: "center", alignItems: "center" }}>
              <strong>Loading {famousSoloGame.name}...</strong>
            </div>
          }
        >
          <FamousSoloHost
            game={famousSoloGame}
            bestScore={mounted ? prefs.best[famousSoloGame.id] || 0 : 0}
            onSaveScore={(score) => recordRecentAndBest(famousSoloGame.id, score)}
            onExit={() => setFamousSoloGame(null)}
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
