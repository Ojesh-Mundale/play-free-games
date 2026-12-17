import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import { io } from "socket.io-client";
import { Maximize2, Minimize2, X } from "lucide-react";
import { AVATARS, AvatarIcon } from "./avatars";
import { generateQrMatrix } from "./qrSvg";
import { trackEvent } from "../../../seo/analytics";
import { useFullscreen } from "../../../utils/fullscreen";
import "./online.css";

const ONLINE_GAMES = {
  "draw-and-guess": lazy(() => import("../draw-and-guess/DrawAndGuessOnline")),
  "secret-imposter": lazy(() => import("../secret-imposter/SecretImposterOnline")),
  "typing-battle": lazy(() => import("../typing-battle/TypingBattleOnline")),
  "memory-battle": lazy(() => import("../memory-battle/MemoryBattleOnline")),
  "word-chain": lazy(() => import("../word-chain/WordChainOnline")),
  "mini-golf-online": lazy(() => import("../mini-golf-online/MiniGolfOnlineGame")),
  "blind-builder": lazy(() => import("../blind-builder/BlindBuilderOnline")),
  "invisible-tag": lazy(() => import("../invisible-tag/InvisibleTagOnline")),
  "territory-capture": lazy(() => import("../territory-capture/TerritoryCaptureOnline")),
  "brain-battle": lazy(() => import("../brain-battle/BrainBattleOnline")),
};

const Online2PBridge = lazy(() => import("./Online2PBridge"));
const Ai2PBridge = lazy(() => import("./Ai2PBridge"));

const EMOJIS = ["🔥", "👏", "😂", "😮", "🎉", "❤️", "⚡", "👑"];

function getSessionId() {
  try {
    let sid = sessionStorage.getItem("playfree_mp_sid");
    if (!sid) {
      sid = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, "0")).join("");
      sessionStorage.setItem("playfree_mp_sid", sid);
    }
    return sid;
  } catch {
    return `mp-${Math.random().toString(36).slice(2, 10)}`;
  }
}

export default function OnlineShell({ game, initialRoomCode = "", onExit }) {
  const wrapRef = useRef(null);
  const socketRef = useRef(null);
  const sessionId = useMemo(() => getSessionId(), []);
  const { isFullscreen, toggleFullscreen } = useFullscreen(wrapRef);
  const [aiSession, setAiSession] = useState(false);
  const [connStatus, setConnStatus] = useState("connecting"); // connecting | connected | error
  const [nickname, setNickname] = useState(() => {
    try { return localStorage.getItem("playfree_mp_nick") || "Player"; } catch { return "Player"; }
  });
  const [avatar, setAvatar] = useState(() => {
    try { return localStorage.getItem("playfree_mp_avatar") || "dino"; } catch { return "dino"; }
  });
  const [joinCode, setJoinCode] = useState(initialRoomCode.toUpperCase());
  const [room, setRoom] = useState(null);
  const [gameState, setGameState] = useState(null);
  const [endSummary, setEndSummary] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [reactions, setReactions] = useState([]);

  const apiBase = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

  useEffect(() => {
    const socket = io(apiBase || window.location.origin, {
      transports: ["websocket", "polling"],
      reconnectionAttempts: 10,
      reconnectionDelay: 1200,
      timeout: 12000,
    });
    socketRef.current = socket;

    socket.on("connect", () => {
      setConnStatus("connected");
      setErrorMsg("");
      if (initialRoomCode && !room) {
        socket.emit(
          "room:join",
          { roomCode: initialRoomCode, nickname, avatar, sessionId },
          (res) => {
            if (res?.ok) setRoom(res.room);
            else if (res?.error) setErrorMsg(res.error);
          },
        );
      }
    });

    socket.on("connect_error", () => {
      setConnStatus("connecting");
    });

    socket.on("room:state", (nextRoom) => {
      setRoom(nextRoom);
      if (nextRoom.phase === "lobby" || nextRoom.phase === "countdown") {
        setEndSummary(null);
      }
    });

    socket.on("game:state", (st) => {
      setGameState(st);
    });

    socket.on("game:ended", (payload) => {
      setEndSummary(payload);
    });

    socket.on("room:reaction", (r) => {
      setReactions((prev) => [...prev.slice(-4), r]);
      setTimeout(() => {
        setReactions((prev) => prev.filter((item) => item.id !== r.id));
      }, 2800);
    });

    socket.on("room:kicked", () => {
      setRoom(null);
      setGameState(null);
      setErrorMsg("You were removed from the room by the host.");
    });

    const onEsc = (e) => {
      if (e.key === "Escape") {
        socket.emit("room:leave");
        onExit();
      }
    };
    window.addEventListener("keydown", onEsc);

    return () => {
      window.removeEventListener("keydown", onEsc);
      socket.emit("room:leave");
      socket.disconnect();
    };
  }, [apiBase, sessionId]);

  const saveIdentity = (nick, av) => {
    try {
      localStorage.setItem("playfree_mp_nick", nick);
      localStorage.setItem("playfree_mp_avatar", av);
    } catch {}
  };

  const createRoom = (isPublic = false) => {
    setErrorMsg("");
    saveIdentity(nickname, avatar);
    socketRef.current?.emit(
      "room:create",
      { gameSlug: game.slug, nickname, avatar, sessionId, isPublic },
      (res) => {
        if (res?.ok) {
          setRoom(res.room);
          trackEvent("multiplayer_room_created", { game_slug: game.slug, is_public: isPublic });
        } else setErrorMsg(res?.error || "Could not create room");
      },
    );
  };

  const joinRoom = (e) => {
    e?.preventDefault();
    setErrorMsg("");
    saveIdentity(nickname, avatar);
    socketRef.current?.emit(
      "room:join",
      { roomCode: joinCode, nickname, avatar, sessionId },
      (res) => {
        if (res?.ok) {
          setRoom(res.room);
          trackEvent("multiplayer_room_joined", { game_slug: game.slug, method: "code" });
        } else setErrorMsg(res?.error || "Could not join room");
      },
    );
  };

  const quickMatch = () => {
    setErrorMsg("");
    saveIdentity(nickname, avatar);
    socketRef.current?.emit(
      "room:quickmatch",
      { gameSlug: game.slug, nickname, avatar, sessionId },
      (res) => {
        if (res?.ok) {
          setRoom(res.room);
          trackEvent("multiplayer_room_joined", { game_slug: game.slug, method: "quickmatch" });
        } else setErrorMsg(res?.error || "Matchmaking failed");
      },
    );
  };

  const inviteUrl = room
    ? `${window.location.origin}/games/${encodeURIComponent(game.slug)}?room=${room.code}&game=${encodeURIComponent(game.slug)}`
    : "";

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      trackEvent("invite_link_copied", { game_slug: game.slug });
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  const qrMatrix = useMemo(() => (showQr && inviteUrl ? generateQrMatrix(inviteUrl) : null), [showQr, inviteUrl]);

  const emitAction = (payload, cb) => {
    if (typeof cb === "function") socketRef.current?.emit("game:action", payload, cb);
    else socketRef.current?.emit("game:action", payload);
  };

  const isHost = room && room.hostId === sessionId;
  const me = room?.players.find((p) => p.sessionId === sessionId);
  const OnlineComp = ONLINE_GAMES[game.slug];

  return (
    <div ref={wrapRef} className="on-overlay" role="dialog" aria-label={`${game.name} Online`}>
      <header className="on-topbar">
        <div className="on-row">
          <button
            type="button"
            className="on-btn on-btn-coral"
            aria-label="Exit game"
            onClick={() => {
              socketRef.current?.emit("room:leave");
              onExit();
            }}
          >
            <X size={16} strokeWidth={2.4} aria-hidden="true" />
            <span>Exit</span>
          </button>
          <strong style={{ fontSize: 18 }}>{game.name}</strong>
          <span className="on-pill" style={{ background: "#d4c0ff" }}>
            {game.playMode === "local2p" ? "2P Online" : game.playerLabel}
          </span>
          {room && <span className="on-pill" style={{ background: "#ffda57" }}>Room: {room.code}</span>}
        </div>

        <div className="on-row">
          <button
            type="button"
            className="on-btn on-icon-btn"
            onClick={toggleFullscreen}
            title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
            aria-label={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
          >
            {isFullscreen ? <Minimize2 size={18} strokeWidth={2.2} aria-hidden="true" /> : <Maximize2 size={18} strokeWidth={2.2} aria-hidden="true" />}
          </button>
          {aiSession && (
            <button
              type="button"
              className="on-btn on-btn-mint"
              onClick={() => setAiSession(false)}
            >
              Play Online Instead
            </button>
          )}
          {room && (
            <button
              type="button"
              className="on-btn on-btn-coral"
              onClick={() => {
                socketRef.current?.emit("room:leave");
                setRoom(null);
                setGameState(null);
                setEndSummary(null);
              }}
            >
              Leave Room
            </button>
          )}
        </div>
      </header>

      <div className="on-body">
        {aiSession ? (
          <Suspense fallback={<div className="on-card">Loading {game.name} vs AI...</div>}>
            <Ai2PBridge slug={game.slug} />
          </Suspense>
        ) : connStatus !== "connected" ? (
          <div className="on-card" style={{ textAlign: "center", padding: "36px 20px" }}>
            <div className="on-spinner" />
            <h2 style={{ justifyContent: "center", margin: "0 0 8px" }}>
              Connecting Online...
            </h2>
            <p style={{ margin: "0 auto 16px", maxWidth: 420 }}>
              Setting up your online room connection. This takes just a moment.
            </p>
            {game.playMode === "local2p" && (
              <button className="on-btn on-btn-yellow" onClick={() => setAiSession(true)}>
                🤖 Play vs AI Bot Right Now
              </button>
            )}
          </div>
        ) : !room ? (
          <div className="on-card">
            <h2 style={{ marginTop: 0 }}>Play {game.name}</h2>
            <div className="on-grid-2">
              <div>
                <label style={{ display: "block", fontWeight: 700, marginBottom: 6 }}>
                  Your Name
                </label>
                <input
                  className="on-input"
                  value={nickname}
                  maxLength={16}
                  onChange={(e) => setNickname(e.target.value)}
                />
                <div style={{ fontWeight: 700, margin: "12px 0 6px" }}>Pick Avatar</div>
                <div className="on-avatar-grid">
                  {AVATARS.map((av) => (
                    <button
                      key={av.id}
                      className={`on-avatar-btn ${avatar === av.id ? "is-selected" : ""}`}
                      title={av.name}
                      onClick={() => setAvatar(av.id)}
                    >
                      <AvatarIcon id={av.id} size={40} />
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 10, justifyContent: "center" }}>
                {game.playMode === "local2p" && (
                  <button className="on-btn on-btn-yellow" style={{ padding: 13 }} onClick={() => setAiSession(true)}>
                    🤖 Play vs AI Bot (Solo)
                  </button>
                )}
                <button className="on-btn on-btn-mint" style={{ padding: 13 }} onClick={quickMatch}>
                  ⚡ Quick Match (Play Online)
                </button>
                <button className="on-btn on-btn-yellow" style={{ padding: 13 }} onClick={() => createRoom(false)}>
                  Create Private Room (Invite Friend)
                </button>
                <form onSubmit={joinRoom} className="on-row" style={{ marginTop: 6 }}>
                  <input
                    className="on-input"
                    style={{ flex: 1, textTransform: "uppercase", letterSpacing: 2 }}
                    placeholder="ROOM CODE"
                    maxLength={6}
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  />
                  <button className="on-btn on-btn-violet" type="submit" disabled={joinCode.trim().length < 4}>
                    Join Room
                  </button>
                </form>
                {errorMsg && <p style={{ color: "#ef4444", fontWeight: 700, margin: 0 }}>{errorMsg}</p>}
              </div>
            </div>
          </div>
        ) : room.phase === "lobby" || room.phase === "countdown" ? (
          <div className="on-card">
            <div className="on-row" style={{ justifyContent: "space-between", marginBottom: 14 }}>
              <div>
                <h2 style={{ margin: 0 }}>
                  Waiting Lobby · Code: <span style={{ background: "#ffda57", color: "#25221f", padding: "2px 8px", borderRadius: 8, border: "2px solid #25221f" }}>{room.code}</span>
                </h2>
                <p style={{ margin: "4px 0 0", fontSize: 13 }}>
                  {room.isPublic ? "Public Matchmaking Room" : "Private Invite Room"} · Min {room.minPlayers}, Max {room.maxPlayers} players
                </p>
              </div>
              <div className="on-row">
                <button className="on-btn on-btn-mint" onClick={copyLink}>
                  {copied ? "✓ Link Copied!" : "Copy Invite Link"}
                </button>
                <button className="on-btn" onClick={() => setShowQr((s) => !s)}>
                  {showQr ? "Hide QR" : "QR Invite"}
                </button>
              </div>
            </div>

            {showQr && qrMatrix && (
              <div style={{ textAlign: "center", marginBottom: 16 }}>
                <div className="on-qr-box">
                  <svg width="168" height="168" viewBox={`0 0 ${qrMatrix.length} ${qrMatrix.length}`}>
                    <rect width={qrMatrix.length} height={qrMatrix.length} fill="#fff" />
                    {qrMatrix.map((row, r) =>
                      row.map((val, c) => (val ? <rect key={`${r}-${c}`} x={c} y={r} width="1" height="1" fill="#25221f" /> : null)),
                    )}
                  </svg>
                </div>
                <div style={{ fontSize: 12, marginTop: 6, color: "var(--soft)" }}>Scan to join Room {room.code}</div>
              </div>
            )}

            {room.phase === "countdown" && (
              <div
                style={{
                  padding: 18,
                  borderRadius: 12,
                  border: "3px solid #25221f",
                  background: "#ffda57",
                  color: "#25221f",
                  textAlign: "center",
                  fontSize: 28,
                  fontWeight: 900,
                  marginBottom: 14,
                }}
              >
                Starting in {room.countdown}...
              </div>
            )}

            <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 16 }}>
              {room.players.map((p) => (
                <div key={p.sessionId} className="on-player-row">
                  <div className="on-row">
                    <AvatarIcon id={p.avatar} size={34} />
                    <div>
                      <strong>
                        {p.nickname} {p.sessionId === room.hostId ? "👑" : ""} {p.sessionId === sessionId ? "(You)" : ""}
                      </strong>
                      <div style={{ fontSize: 11, color: "var(--soft)" }}>
                        {p.connected ? "Connected" : "Reconnecting..."}
                      </div>
                    </div>
                  </div>
                  <div className="on-row">
                    <span className="on-pill" style={{ background: p.ready ? "#a1edcf" : "#e2e8f0" }}>
                      {p.ready ? "READY" : "WAITING"}
                    </span>
                    {isHost && p.sessionId !== sessionId && (
                      <button className="on-btn on-btn-coral" onClick={() => socketRef.current?.emit("room:kick", { targetSessionId: p.sessionId })}>
                        Kick
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="on-row" style={{ justifyContent: "space-between" }}>
              <button
                className={`on-btn ${me?.ready ? "on-btn-mint" : "on-btn-yellow"}`}
                onClick={() => socketRef.current?.emit("room:ready", {})}
              >
                {me?.ready ? "Unready" : "Ready Up"}
              </button>
              {isHost && (
                <button
                  className="on-btn on-btn-yellow"
                  onClick={() =>
                    socketRef.current?.emit("room:start", {}, (res) => {
                      if (res?.ok === false) setErrorMsg(res.error || "Cannot start yet");
                    })
                  }
                >
                  Start Match Now
                </button>
              )}
            </div>
            {errorMsg && <p style={{ color: "#ef4444", fontWeight: 700, marginTop: 8 }}>{errorMsg}</p>}
          </div>
        ) : room.phase === "playing" ? (
          game.playMode === "local2p" ? (
            <Suspense fallback={<div className="on-card">Loading {game.name}...</div>}>
              <Online2PBridge slug={game.slug} gameState={gameState} onAction={emitAction} />
            </Suspense>
          ) : OnlineComp ? (
            <Suspense fallback={<div className="on-card">Loading {game.name}...</div>}>
              <OnlineComp gameState={gameState} room={room} sessionId={sessionId} onAction={emitAction} />
            </Suspense>
          ) : (
            <div className="on-card">Game component missing</div>
          )
        ) : (
          <div className="on-card" style={{ textAlign: "center" }}>
            <h2 style={{ justifyContent: "center" }}>Match Finished!</h2>
            <p>{endSummary?.summary || "Final Standings"}</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 8, maxWidth: 420, margin: "14px auto" }}>
              {[...room.players]
                .sort((a, b) => b.score - a.score)
                .map((p, idx) => (
                  <div key={p.sessionId} className="on-player-row">
                    <div className="on-row">
                      <strong>#{idx + 1}</strong>
                      <AvatarIcon id={p.avatar} size={30} />
                      <strong>{p.nickname}</strong>
                    </div>
                    <div className="on-row">
                      <span className="on-pill" style={{ background: "#ffda57" }}>{p.score} pts</span>
                      {p.rematchVote && <span className="on-pill" style={{ background: "#a1edcf" }}>Rematch ✓</span>}
                    </div>
                  </div>
                ))}
            </div>
            <button
              className="on-btn on-btn-yellow"
              onClick={() => socketRef.current?.emit("room:rematchVote")}
            >
              {me?.rematchVote ? "Cancel Rematch Vote" : "Vote Rematch"} (
              {room.players.filter((p) => p.rematchVote).length}/{room.players.filter((p) => p.connected).length})
            </button>
          </div>
        )}

        {room && (
          <div className="on-reactions-bar" style={{ marginTop: 12 }}>
            {EMOJIS.map((em) => (
              <button
                key={em}
                className="on-btn"
                style={{ padding: "5px 10px", fontSize: 16 }}
                onClick={() => socketRef.current?.emit("room:react", { emoji: em })}
              >
                {em}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="on-toast-layer">
        {reactions.map((r) => (
          <div key={r.id} className="on-reaction-pop">
            {r.nickname}: {r.emoji}
          </div>
        ))}
      </div>
    </div>
  );
}
