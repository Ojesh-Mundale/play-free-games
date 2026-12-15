import React, { useEffect, useMemo, useRef, useState } from "react";
import { io } from "socket.io-client";
import {
  ROUNDS_PER_MATCH,
  MAX_ROUND_SCORE,
  MAX_MATCH_SCORE,
  DEFAULT_ROUND_SECONDS,
  TIMED_ROUND_SECONDS,
  haversineDistanceMeters,
  calculateRoundScore,
  formatDistance,
  getTodayIST,
  pickMatchLocations,
  buildLocalityOptions,
} from "../../../shared/geohuntMath";
import { GEOHUNT_LOCATIONS } from "../../../shared/geohuntLocations";
import {
  API_BASE,
  CITY_SCOPES,
  GAME_MODES,
  CATEGORY_LABELS,
  GOOGLE_MAPS_API_KEY,
  ENABLE_MAPS_JS_API,
  getCityMeta,
  validatePanoramaBeforeRound,
} from "./config";
import StreetViewPane from "./StreetViewPane";
import GuessMapPane from "./GuessMapPane";
import ShareResultCard from "./ShareResultCard";

function useAnimatedNumber(target, durationMs = 700) {
  const [val, setVal] = useState(target);
  useEffect(() => {
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced || !Number.isFinite(target)) {
      setVal(target);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(target * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, durationMs]);
  return val;
}

function getDailyRecord() {
  try {
    const raw = JSON.parse(localStorage.getItem("geohunt_daily") || "null");
    if (raw && raw.date === getTodayIST()) return raw;
  } catch {}
  return null;
}

function saveDailyRecord(score) {
  try {
    const today = getTodayIST();
    const prev = getDailyRecord();
    const best = Math.max(score, prev?.score || 0);
    localStorage.setItem("geohunt_daily", JSON.stringify({ date: today, score: best }));
  } catch {}
}

export default function GeoHuntGame({
  bestScore = 0,
  initialRoomCode = "",
  initialMode = "solo",
  onSaveScore,
  onExit,
}) {
  const [screen, setScreen] = useState(initialRoomCode ? "setup" : "setup");
  const [selectedCity, setSelectedCity] = useState("both");
  const [selectedMode, setSelectedMode] = useState(
    initialRoomCode ? "multiplayer" : initialMode || "solo",
  );
  const [showApiNotes, setShowApiNotes] = useState(false);

  // Solo / Daily / Locality / Timed match state
  const [matchLocations, setMatchLocations] = useState([]);
  const [roundIndex, setRoundIndex] = useState(0);
  const [roundHistory, setRoundHistory] = useState([]);
  const [totalScore, setTotalScore] = useState(0);
  const [guessCoords, setGuessCoords] = useState(null);
  const [localityOptions, setLocalityOptions] = useState([]);
  const [localityChoice, setLocalityChoice] = useState(null);
  const [mapExpanded, setMapExpanded] = useState(false);
  const [viewNonce, setViewNonce] = useState(0);
  const [timeLeft, setTimeLeft] = useState(DEFAULT_ROUND_SECONDS);
  const [roundDuration, setRoundDuration] = useState(DEFAULT_ROUND_SECONDS);
  const [latestResult, setLatestResult] = useState(null);
  const [dailyDate, setDailyDate] = useState(getTodayIST());
  const [dailyBest, setDailyBest] = useState(() => getDailyRecord()?.score || 0);
  const [statusMessage, setStatusMessage] = useState("");

  // Multiplayer state
  const [nickname, setNickname] = useState(
    () => localStorage.getItem("geohunt_nick") || "Explorer",
  );
  const [joinCode, setJoinCode] = useState(initialRoomCode.toUpperCase());
  const [mpError, setMpError] = useState("");
  const [mpRoom, setMpRoom] = useState(null);
  const [mpPlayerId, setMpPlayerId] = useState(null);
  const [mpLocation, setMpLocation] = useState(null);
  const [mpSubmitted, setMpSubmitted] = useState(false);
  const [mpReveal, setMpReveal] = useState(null);
  const [mpLeaderboard, setMpLeaderboard] = useState(null);
  const [inviteCopied, setInviteCopied] = useState(false);

  const socketRef = useRef(null);
  const timerRef = useRef(null);
  const roundEndsAtRef = useRef(0);
  const autoSubmittedRef = useRef(false);

  const activeMode = mpRoom ? mpRoom.mode : selectedMode;
  const activeCity = mpRoom
    ? mpRoom.cityScope
    : selectedMode === "daily"
      ? "mumbai"
      : selectedCity;

  const currentLocation = mpRoom ? mpLocation : matchLocations[roundIndex];
  const isMultiplayer = Boolean(mpRoom);
  const isHost = Boolean(mpRoom && mpPlayerId && mpRoom.hostId === mpPlayerId);

  const animScore = useAnimatedNumber(latestResult?.score ?? 0, 650);
  const animDist = useAnimatedNumber(latestResult?.distanceMeters ?? 0, 650);

  // Cleanup timer & socket on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, []);

  // Countdown clock when playing
  useEffect(() => {
    if (screen !== "playing") {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    autoSubmittedRef.current = false;
    timerRef.current = setInterval(() => {
      const remaining = Math.max(0, (roundEndsAtRef.current - Date.now()) / 1000);
      setTimeLeft(remaining);
      if (remaining <= 0 && !autoSubmittedRef.current) {
        autoSubmittedRef.current = true;
        clearInterval(timerRef.current);
        timerRef.current = null;
        if (!isMultiplayer) {
          finalizeSinglePlayerRound(true);
        } else if (!mpSubmitted && (guessCoords || localityChoice)) {
          submitMultiplayerGuess();
        }
      }
    }, 100);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [screen, roundIndex, isMultiplayer, mpSubmitted, guessCoords, localityChoice]);

  async function validateAndPreparePool(rawLocations, scope) {
    const validated = [];
    const triedIds = new Set(rawLocations.map((l) => l.id));
    for (const loc of rawLocations) {
      const check = await validatePanoramaBeforeRound(loc);
      if (check.ok) {
        validated.push(loc);
      } else {
        const replacement = pickMatchLocations(GEOHUNT_LOCATIONS, {
          cityScope: scope,
          count: 1,
          excludeIds: [...triedIds],
        })[0];
        if (replacement) {
          triedIds.add(replacement.id);
          const repCheck = await validatePanoramaBeforeRound(replacement);
          validated.push(repCheck.ok ? replacement : loc);
        }
      }
    }
    return validated;
  }

  async function startSinglePlayerMatch(overrideMode = selectedMode, overrideCity = selectedCity) {
    const modeToRun = overrideMode === "multiplayer" ? "solo" : overrideMode;
    const scope = modeToRun === "daily" ? "mumbai" : overrideCity;
    const today = getTodayIST();
    setDailyDate(today);
    setSelectedMode(modeToRun);
    if (modeToRun !== "daily") setSelectedCity(scope);

    setScreen("validating");
    setStatusMessage("Validating Street View spots...");
    setRoundHistory([]);
    setTotalScore(0);
    setRoundIndex(0);
    setLatestResult(null);
    setMpRoom(null);

    const seed = modeToRun === "daily" ? `daily-mumbai-${today}` : null;
    const picked = pickMatchLocations(GEOHUNT_LOCATIONS, {
      cityScope: scope,
      count: ROUNDS_PER_MATCH,
      seed,
    });

    const verified = await validateAndPreparePool(picked, scope);
    setMatchLocations(verified);
    beginSinglePlayerRound(0, verified, modeToRun);
  }

  function beginSinglePlayerRound(idx, locs, modeToRun) {
    const dur = modeToRun === "timed" ? TIMED_ROUND_SECONDS : DEFAULT_ROUND_SECONDS;
    const loc = locs[idx];
    setRoundIndex(idx);
    setGuessCoords(null);
    setLocalityChoice(null);
    setMapExpanded(false);
    setViewNonce((v) => v + 1);
    setRoundDuration(dur);
    setTimeLeft(dur);
    roundEndsAtRef.current = Date.now() + dur * 1000;
    setLocalityOptions(
      modeToRun === "locality" ? buildLocalityOptions(loc, GEOHUNT_LOCATIONS, 4) : [],
    );
    setStatusMessage("");
    setScreen("playing");
  }

  function finalizeSinglePlayerRound(timedOut = false) {
    const actual = matchLocations[roundIndex];
    if (!actual) return;

    const hasPin = Boolean(guessCoords);
    const hasLocality = Boolean(localityChoice);
    const noGuessPlaced =
      timedOut && (activeMode === "locality" ? !hasLocality : !hasPin);

    let distanceMeters = null;
    if (hasPin) {
      distanceMeters = haversineDistanceMeters(
        actual.lat,
        actual.lng,
        guessCoords.lat,
        guessCoords.lng,
      );
    }

    const localityCorrect =
      activeMode === "locality" &&
      String(localityChoice || "").toLowerCase() === actual.locality.toLowerCase();

    const roundScore = noGuessPlaced
      ? 0
      : calculateRoundScore(distanceMeters ?? Infinity, {
          mode: activeMode,
          timeLeftSeconds: timedOut ? 0 : timeLeft,
          maxTimeSeconds: roundDuration,
          localityCorrect,
        });

    const newTotal = totalScore + roundScore;
    const entry = {
      roundIndex,
      actual,
      guess: guessCoords,
      localityGuess: localityChoice,
      localityCorrect,
      distanceMeters,
      score: roundScore,
      timedOut: noGuessPlaced,
    };

    setTotalScore(newTotal);
    setRoundHistory((prev) => [...prev, entry]);
    setLatestResult(entry);
    setMapExpanded(true);
    setScreen("reveal");

    if (roundIndex >= ROUNDS_PER_MATCH - 1) {
      onSaveScore?.(newTotal);
      if (activeMode === "daily") {
        saveDailyRecord(newTotal);
        setDailyBest(getDailyRecord()?.score || newTotal);
      }
    }
  }

  async function handleSkipUnavailableSpot() {
    if (isMultiplayer || screen !== "playing") return;
    const usedIds = matchLocations.map((l) => l.id);
    const replacement = pickMatchLocations(GEOHUNT_LOCATIONS, {
      cityScope: activeCity,
      count: 1,
      excludeIds: usedIds,
    })[0];
    if (!replacement) return;
    const updated = [...matchLocations];
    updated[roundIndex] = replacement;
    setMatchLocations(updated);
    beginSinglePlayerRound(roundIndex, updated, activeMode);
  }

  function nextSinglePlayerStep() {
    if (roundIndex + 1 < ROUNDS_PER_MATCH) {
      beginSinglePlayerRound(roundIndex + 1, matchLocations, activeMode);
    } else {
      setScreen("summary");
    }
  }

  // ---------------- Multiplayer Socket.IO ----------------
  function ensureSocket() {
    if (socketRef.current) return socketRef.current;
    const url = API_BASE || undefined;
    const s = io(url, {
      transports: ["websocket", "polling"],
      timeout: 6000,
    });

    s.on("connect_error", () => {
      setMpError(
        "Multiplayer server is offline. Start the backend server (`npm start`) or play Solo / Daily Mumbai offline!",
      );
    });

    s.on("room:state", (room) => {
      setMpRoom(room);
      if (room.status === "lobby") {
        setScreen("mp-lobby");
      }
    });

    s.on("room:roundStart", (payload) => {
      setMpError("");
      setMpLocation(payload.location);
      setRoundIndex(payload.roundIndex);
      setRoundDuration(payload.durationSeconds);
      setTimeLeft(payload.durationSeconds);
      roundEndsAtRef.current = Date.now() + payload.durationSeconds * 1000;
      setGuessCoords(null);
      setLocalityChoice(null);
      setLocalityOptions(payload.localityOptions || []);
      setMpSubmitted(false);
      setMpReveal(null);
      setMapExpanded(false);
      setViewNonce((v) => v + 1);
      setScreen("playing");
    });

    s.on("room:roundReveal", (payload) => {
      setMpReveal(payload);
      const me = payload.results.find((r) => r.playerId === s.id) || payload.results[0];
      setLatestResult({
        roundIndex: payload.roundIndex,
        actual: payload.actual,
        guess: me?.lat != null ? { lat: me.lat, lng: me.lng } : null,
        localityGuess: me?.localityGuess || null,
        localityCorrect: me?.localityCorrect || false,
        distanceMeters: me?.distanceMeters ?? null,
        score: me?.score ?? 0,
        timedOut: me?.timedOut ?? true,
      });
      setTotalScore(me?.totalScore ?? 0);
      setRoundHistory((prev) => [
        ...prev,
        {
          roundIndex: payload.roundIndex,
          actual: payload.actual,
          distanceMeters: me?.distanceMeters ?? null,
          score: me?.score ?? 0,
          timedOut: me?.timedOut ?? true,
        },
      ]);
      setMapExpanded(true);
      setScreen("reveal");
    });

    s.on("room:matchEnd", (payload) => {
      setMpLeaderboard(payload.leaderboard);
      const me = payload.leaderboard.find((p) => p.id === s.id);
      if (me) onSaveScore?.(me.totalScore);
      setScreen("summary");
    });

    socketRef.current = s;
    return s;
  }

  function handleCreateRoom() {
    setMpError("");
    localStorage.setItem("geohunt_nick", nickname.trim() || "Explorer");
    const s = ensureSocket();
    const roomMode = ["solo", "locality", "timed"].includes(selectedMode)
      ? selectedMode
      : "solo";
    s.emit(
      "room:create",
      { nickname, cityScope: selectedCity, mode: roomMode },
      (res) => {
        if (!res?.ok) {
          setMpError(res?.error || "Could not create room.");
          return;
        }
        setMpRoom(res.room);
        setMpPlayerId(res.playerId);
        setRoundHistory([]);
        setTotalScore(0);
        setMpLeaderboard(null);
        setScreen("mp-lobby");
      },
    );
  }

  function handleJoinRoom() {
    setMpError("");
    const code = joinCode.trim().toUpperCase();
    if (code.length < 4) {
      setMpError("Enter a valid room code.");
      return;
    }
    localStorage.setItem("geohunt_nick", nickname.trim() || "Explorer");
    const s = ensureSocket();
    s.emit("room:join", { roomCode: code, nickname }, (res) => {
      if (!res?.ok) {
        setMpError(res?.error || "Could not join room.");
        return;
      }
      setMpRoom(res.room);
      setMpPlayerId(res.playerId);
      setRoundHistory([]);
      setTotalScore(0);
      setMpLeaderboard(null);
      setScreen("mp-lobby");
    });
  }

  function submitMultiplayerGuess() {
    if (!socketRef.current || mpSubmitted) return;
    socketRef.current.emit(
      "room:submitGuess",
      {
        roundIndex,
        lat: guessCoords?.lat ?? null,
        lng: guessCoords?.lng ?? null,
        localityGuess: localityChoice,
      },
      (res) => {
        if (res?.ok) setMpSubmitted(true);
        else if (res?.error) setMpError(res.error);
      },
    );
  }

  function leaveMultiplayer() {
    socketRef.current?.emit("room:leave");
    setMpRoom(null);
    setMpPlayerId(null);
    setMpReveal(null);
    setMpLeaderboard(null);
    setScreen("setup");
  }

  const inviteUrl = useMemo(() => {
    if (!mpRoom?.code) return "";
    const u = new URL(window.location.href);
    u.searchParams.set("room", mpRoom.code);
    return u.toString();
  }, [mpRoom?.code]);

  async function copyInvite() {
    if (!inviteUrl) return;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setInviteCopied(true);
      setTimeout(() => setInviteCopied(false), 2000);
    } catch {}
  }

  const canSubmit =
    activeMode === "locality" ? Boolean(localityChoice) : Boolean(guessCoords);

  const timerPct =
    roundDuration > 0 ? Math.max(0, Math.min(100, (timeLeft / roundDuration) * 100)) : 0;
  const timerUrgent = timeLeft <= 10;

  return (
    <div className="gh-shell" role="region" aria-label="GeoHunt Game">
      {/* Top Bar */}
      <header className="gh-topbar">
        <div className="gh-topbar-left">
          <button
            className="gh-btn gh-btn-sm"
            onClick={() => {
              if (mpRoom) leaveMultiplayer();
              onExit?.();
            }}
          >
            ← PlayFree
          </button>
          <div className="gh-brand">
            <span className="gh-brand-dot" />
            <strong>GeoHunt</strong>
            <span className="gh-brand-sub">Mumbai &amp; Navi Mumbai</span>
          </div>
        </div>

        {(screen === "playing" || screen === "reveal") && (
          <div className="gh-hud-center">
            <div className="gh-round-pills" aria-label={`Round ${roundIndex + 1} of ${ROUNDS_PER_MATCH}`}>
              {Array.from({ length: ROUNDS_PER_MATCH }, (_, i) => (
                <span
                  key={i}
                  className={
                    "gh-rpill " +
                    (i < roundIndex
                      ? "is-done"
                      : i === roundIndex
                        ? "is-now"
                        : "")
                  }
                >
                  {i + 1}
                </span>
              ))}
            </div>
            <div className="gh-hud-stat">
              <small>SCORE</small>
              <strong>{totalScore.toLocaleString()}</strong>
            </div>
            <div className={`gh-timer-box ${timerUrgent && screen === "playing" ? "is-urgent" : ""}`}>
              <div className="gh-timer-top">
                <small>{screen === "playing" ? "TIME LEFT" : "ROUND DONE"}</small>
                <strong>{screen === "playing" ? `${Math.ceil(timeLeft)}s` : "✓"}</strong>
              </div>
              <div className="gh-timer-track">
                <div className="gh-timer-fill" style={{ width: `${screen === "playing" ? timerPct : 100}%` }} />
              </div>
            </div>
          </div>
        )}

        <div className="gh-topbar-right">
          {bestScore > 0 && (
            <span className="gh-pill gh-pill-yellow">Best {bestScore.toLocaleString()}</span>
          )}
          {screen === "playing" && (
            <>
              <button
                className="gh-btn gh-btn-sm"
                title="Reset Street View starting angle"
                onClick={() => setViewNonce((v) => v + 1)}
              >
                🧭 Reset View
              </button>
              {!isMultiplayer && (
                <button
                  className="gh-btn gh-btn-sm"
                  title="Swap this street if Street View imagery is unavailable"
                  onClick={handleSkipUnavailableSpot}
                >
                  ↻ Skip Spot
                </button>
              )}
            </>
          )}
        </div>
      </header>

      {/* SETUP SCREEN */}
      {screen === "setup" && (
        <div className="gh-setup">
          <div className="gh-setup-hero">
            <div>
              <span className="gh-pill gh-pill-mint">
                200 Verified Street Locations · Free Street View Embed
              </span>
              <h1>Drop into Mumbai &amp; Navi Mumbai.</h1>
              <p>
                Explore 360° surroundings, spot railway stations, markets, bridges
                and residential lanes, then pin your exact spot within 60 seconds.
              </p>
            </div>
            <div className="gh-daily-banner">
              <div>
                <small>DAILY MUMBAI CHALLENGE · {dailyDate}</small>
                <strong>
                  {dailyBest > 0
                    ? `Today's Best: ${dailyBest.toLocaleString()} / 25,000`
                    : "5 Fixed Mumbai Streets · Same Seed For All"}
                </strong>
              </div>
              <button
                className="gh-btn gh-btn-yellow"
                onClick={() => startSinglePlayerMatch("daily", "mumbai")}
              >
                Play Daily Mumbai →
              </button>
            </div>
          </div>

          {/* Step 1: Location Selection Cards */}
          <section className="gh-section">
            <div className="gh-section-head">
              <h2>1. Choose City Scope</h2>
              <span>100 verified locations per city · zero repeats per match</span>
            </div>
            <div className="gh-city-grid">
              {CITY_SCOPES.map((c) => {
                const active = selectedCity === c.id;
                const disabled = selectedMode === "daily" && c.id !== "mumbai";
                return (
                  <button
                    key={c.id}
                    type="button"
                    disabled={disabled}
                    className={`gh-city-card ${active ? "is-selected" : ""}`}
                    style={{ "--card-accent": c.color }}
                    onClick={() => setSelectedCity(c.id)}
                  >
                    <div className="gh-city-top">
                      <strong>{c.title}</strong>
                      <span className="gh-pill">{c.tag}</span>
                    </div>
                    <p>{c.subtitle}</p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Step 2: Game Mode Cards */}
          <section className="gh-section">
            <div className="gh-section-head">
              <h2>2. Select Game Mode</h2>
              <span>5 rounds · up to 5,000 pts/round · max 25,000</span>
            </div>
            <div className="gh-mode-grid">
              {GAME_MODES.map((m) => {
                const active = selectedMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    className={`gh-mode-card ${active ? "is-selected" : ""}`}
                    style={{ "--card-accent": m.color }}
                    onClick={() => {
                      setSelectedMode(m.id);
                      if (m.id === "daily") setSelectedCity("mumbai");
                    }}
                  >
                    <div className="gh-mode-top">
                      <strong>{m.title}</strong>
                      <span className="gh-pill">{m.badge}</span>
                    </div>
                    <p>{m.description}</p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Action / Multiplayer Panel */}
          {selectedMode === "multiplayer" ? (
            <section className="gh-mp-box">
              <div className="gh-mp-fields">
                <label className="gh-field">
                  <span>Your Nickname</span>
                  <input
                    type="text"
                    maxLength={20}
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    placeholder="Explorer"
                  />
                </label>
                <div className="gh-mp-actions-row">
                  <button className="gh-btn gh-btn-yellow" onClick={handleCreateRoom}>
                    + Create Private Room ({getCityMeta(selectedCity).title})
                  </button>
                  <div className="gh-join-group">
                    <input
                      type="text"
                      maxLength={8}
                      value={joinCode}
                      onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                      placeholder="ROOM CODE"
                      aria-label="Room code"
                    />
                    <button className="gh-btn gh-btn-mint" onClick={handleJoinRoom}>
                      Join Room
                    </button>
                  </div>
                </div>
              </div>
              {mpError && <p className="gh-error-banner">{mpError}</p>}
            </section>
          ) : (
            <div className="gh-launch-bar">
              <button
                className="gh-btn gh-btn-yellow gh-btn-lg"
                onClick={() => startSinglePlayerMatch(selectedMode, selectedCity)}
              >
                Start {GAME_MODES.find((m) => m.id === selectedMode)?.title} (
                {selectedMode === "daily" ? "Mumbai" : getCityMeta(selectedCity).title}) →
              </button>
              <button
                type="button"
                className="gh-btn"
                onClick={() => setShowApiNotes((s) => !s)}
              >
                {showApiNotes ? "Hide Map & API Info" : "Map & API Policy Info"}
              </button>
            </div>
          )}

          {showApiNotes && (
            <div className="gh-api-notes">
              <strong>API &amp; Cost Configuration</strong>
              <ul>
                <li>
                  <strong>Panoramas:</strong> Uses the free Google Maps Embed API
                  (Street View mode){" "}
                  {GOOGLE_MAPS_API_KEY
                    ? "— API key configured via environment variable."
                    : "— add VITE_GOOGLE_MAPS_API_KEY to .env."}
                </li>
                <li>
                  <strong>Guessing Map:</strong> Uses free OpenStreetMap + Leaflet
                  by default (no paid Maps JavaScript API enabled automatically).
                  Paid Google Maps JS API stays disabled unless{" "}
                  <code>VITE_ENABLE_MAPS_JS_API=true</code> is explicitly set.
                </li>
                <li>
                  <strong>Attribution &amp; Labels:</strong> Google Street View
                  interface controls &amp; attributions remain completely unobstructed.
                  Note that Google Maps Embed API may show a small street label
                  in the top-left corner of the panorama; hiding road labels
                  programmatically requires enabling the paid Maps JavaScript API.
                </li>
              </ul>
            </div>
          )}
        </div>
      )}

      {/* VALIDATING SCREEN */}
      {screen === "validating" && (
        <div className="gh-center-card">
          <div className="gh-spinner" />
          <h2>Preparing Your 5 Streets</h2>
          <p>{statusMessage || "Verifying Mumbai & Navi Mumbai locations..."}</p>
        </div>
      )}

      {/* MULTIPLAYER LOBBY */}
      {screen === "mp-lobby" && mpRoom && (
        <div className="gh-lobby-wrap">
          <div className="gh-lobby-card">
            <div className="gh-lobby-head">
              <div>
                <small>PRIVATE ROOM CODE</small>
                <h2>{mpRoom.code}</h2>
              </div>
              <div className="gh-lobby-btns">
                <button className="gh-btn gh-btn-mint" onClick={copyInvite}>
                  {inviteCopied ? "✓ Invite Link Copied!" : "🔗 Copy Invite Link"}
                </button>
                <button className="gh-btn" onClick={leaveMultiplayer}>
                  Leave Room
                </button>
              </div>
            </div>

            <div className="gh-lobby-settings">
              <div>
                <small>CITY SCOPE</small>
                {isHost ? (
                  <div className="gh-chip-row">
                    {CITY_SCOPES.map((c) => (
                      <button
                        key={c.id}
                        className={`gh-chip ${mpRoom.cityScope === c.id ? "is-on" : ""}`}
                        onClick={() =>
                          socketRef.current?.emit("room:updateSettings", {
                            cityScope: c.id,
                          })
                        }
                      >
                        {c.title}
                      </button>
                    ))}
                  </div>
                ) : (
                  <strong>{getCityMeta(mpRoom.cityScope).title}</strong>
                )}
              </div>
              <div>
                <small>MODE</small>
                {isHost ? (
                  <div className="gh-chip-row">
                    {["solo", "locality", "timed"].map((mId) => (
                      <button
                        key={mId}
                        className={`gh-chip ${mpRoom.mode === mId ? "is-on" : ""}`}
                        onClick={() =>
                          socketRef.current?.emit("room:updateSettings", { mode: mId })
                        }
                      >
                        {GAME_MODES.find((g) => g.id === mId)?.title}
                      </button>
                    ))}
                  </div>
                ) : (
                  <strong>
                    {GAME_MODES.find((g) => g.id === mpRoom.mode)?.title}
                  </strong>
                )}
              </div>
            </div>

            <div className="gh-lobby-players">
              <h3>Players ({mpRoom.players.length}/8)</h3>
              <div className="gh-player-list">
                {mpRoom.players.map((p) => (
                  <div key={p.id} className="gh-player-pill">
                    <span>{p.nickname}</span>
                    {p.isHost && <span className="gh-pill gh-pill-yellow">HOST</span>}
                  </div>
                ))}
              </div>
            </div>

            {mpError && <p className="gh-error-banner">{mpError}</p>}

            <div className="gh-lobby-footer">
              {isHost ? (
                <button
                  className="gh-btn gh-btn-yellow gh-btn-lg"
                  onClick={() => socketRef.current?.emit("room:start")}
                >
                  Start 5-Round Match →
                </button>
              ) : (
                <p>Waiting for host to start the match...</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* PLAYING & REVEAL WORKSPACE */}
      {(screen === "playing" || screen === "reveal") && currentLocation && (
        <div className={`gh-workspace ${mapExpanded ? "is-map-expanded" : ""}`}>
          {/* Unobstructed Street View Container */}
          <div className="gh-street-panel">
            <StreetViewPane location={currentLocation} viewNonce={viewNonce} />
          </div>

          {/* Separate Expandable Guessing / Reveal Dock */}
          <section className="gh-guess-panel" aria-label="Guessing Map and Controls">
            <div className="gh-guess-head">
              <div>
                <span className="gh-pill">
                  {getCityMeta(activeCity).title} ·{" "}
                  {GAME_MODES.find((m) => m.id === activeMode)?.title}
                </span>
              </div>
              <button
                type="button"
                className="gh-btn gh-btn-sm"
                onClick={() => setMapExpanded((v) => !v)}
              >
                {mapExpanded ? "↙ Compact Map" : "↗ Expand Map"}
              </button>
            </div>

            {screen === "playing" && activeMode === "locality" && (
              <div className="gh-locality-box">
                <small>PICK THE LOCALITY (OPTIONAL MAP PIN FOR DISTANCE)</small>
                <div className="gh-locality-grid">
                  {localityOptions.map((loc) => (
                    <button
                      key={loc}
                      type="button"
                      className={`gh-loc-btn ${localityChoice === loc ? "is-picked" : ""}`}
                      onClick={() => setLocalityChoice(loc)}
                    >
                      {loc}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="gh-map-holder">
              <GuessMapPane
                cityScope={activeCity}
                phase={screen}
                mode={activeMode}
                guess={guessCoords}
                actual={screen === "reveal" ? latestResult?.actual : null}
                multiplayerGuesses={mpReveal?.results || []}
                currentPlayerId={mpPlayerId}
                expanded={mapExpanded}
                onSelectCoords={setGuessCoords}
                disabled={screen !== "playing" || mpSubmitted}
              />
            </div>

            {screen === "playing" ? (
              <div className="gh-guess-footer">
                {mpRoom && (
                  <div className="gh-mp-status-bar">
                    {mpRoom.players.map((p) => (
                      <span
                        key={p.id}
                        className={`gh-mini-player ${p.submittedRound ? "is-ready" : ""}`}
                      >
                        {p.submittedRound ? "✓" : "…"} {p.nickname}
                      </span>
                    ))}
                  </div>
                )}
                <button
                  type="button"
                  disabled={!canSubmit || mpSubmitted}
                  className="gh-btn gh-btn-yellow gh-btn-submit"
                  onClick={() =>
                    isMultiplayer
                      ? submitMultiplayerGuess()
                      : finalizeSinglePlayerRound(false)
                  }
                >
                  {mpSubmitted
                    ? "Guess Locked · Waiting for Players..."
                    : canSubmit
                      ? "Submit Guess ✓"
                      : activeMode === "locality"
                        ? "Choose a Locality Above"
                        : "Click Map to Drop Your Pin"}
                </button>
              </div>
            ) : (
              latestResult && (
                <div className="gh-reveal-card">
                  <div className="gh-reveal-place">
                    <span className="gh-pill gh-pill-mint">
                      {CATEGORY_LABELS[latestResult.actual.category] || "Street"}
                    </span>
                    <h3>{latestResult.actual.name}</h3>
                    <p>
                      {latestResult.actual.locality},{" "}
                      {latestResult.actual.city === "navi-mumbai"
                        ? "Navi Mumbai"
                        : "Mumbai"}
                    </p>
                  </div>

                  <div className="gh-reveal-metrics">
                    <div className="gh-metric">
                      <small>DISTANCE</small>
                      <strong>
                        {latestResult.timedOut && latestResult.distanceMeters == null
                          ? "No guess"
                          : formatDistance(animDist)}
                      </strong>
                    </div>
                    <div className="gh-metric">
                      <small>ROUND SCORE</small>
                      <strong>+{Math.round(animScore).toLocaleString()}</strong>
                    </div>
                  </div>

                  <div className="gh-score-meter">
                    <div
                      className="gh-score-meter-fill"
                      style={{
                        width: `${Math.min(100, (latestResult.score / MAX_ROUND_SCORE) * 100)}%`,
                      }}
                    />
                  </div>

                  {mpReveal?.results && (
                    <div className="gh-mp-round-table">
                      {mpReveal.results.map((r, i) => (
                        <div key={r.playerId} className="gh-mp-row">
                          <span>
                            #{i + 1} {r.nickname}
                          </span>
                          <span>
                            {r.distanceMeters != null
                              ? formatDistance(r.distanceMeters)
                              : "—"}
                          </span>
                          <strong>+{r.score}</strong>
                        </div>
                      ))}
                    </div>
                  )}

                  {isMultiplayer ? (
                    isHost ? (
                      <button
                        className="gh-btn gh-btn-yellow gh-btn-submit"
                        onClick={() => socketRef.current?.emit("room:nextRound")}
                      >
                        {mpReveal?.isLastRound
                          ? "View Final Podium →"
                          : `Next Round (${roundIndex + 2}/${ROUNDS_PER_MATCH}) →`}
                      </button>
                    ) : (
                      <div className="gh-wait-note">
                        Waiting for host to advance...
                      </div>
                    )
                  ) : (
                    <button
                      className="gh-btn gh-btn-yellow gh-btn-submit"
                      onClick={nextSinglePlayerStep}
                    >
                      {roundIndex + 1 >= ROUNDS_PER_MATCH
                        ? "View Shareable Result Card →"
                        : `Next Round (${roundIndex + 2}/${ROUNDS_PER_MATCH}) →`}
                    </button>
                  )}
                </div>
              )
            )}
          </section>
        </div>
      )}

      {/* SUMMARY SCREEN */}
      {screen === "summary" && (
        <div className="gh-summary-wrap">
          <ShareResultCard
            rounds={roundHistory}
            totalScore={totalScore}
            cityScope={activeCity}
            mode={activeMode}
            dailyDate={activeMode === "daily" ? dailyDate : null}
            leaderboard={mpLeaderboard}
            onPlayAgain={
              isMultiplayer
                ? isHost
                  ? () => socketRef.current?.emit("room:rematch")
                  : undefined
                : () => startSinglePlayerMatch(activeMode, activeCity)
            }
            onChangeMode={() => {
              if (mpRoom) leaveMultiplayer();
              else setScreen("setup");
            }}
            onExit={() => {
              if (mpRoom) leaveMultiplayer();
              onExit?.();
            }}
          />
        </div>
      )}
    </div>
  );
}
