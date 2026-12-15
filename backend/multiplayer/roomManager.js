import { GAME_CATALOG } from "../../shared/gameCatalog.js";
import { createGameEngine, handleGameAction, handleGameTick } from "./onlineGamesEngine.js";

const ROOM_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const ALLOWED_AVATARS = new Set(["dino", "cat", "bot", "fox", "crab", "owl", "frog", "bear"]);
const ALLOWED_EMOJIS = new Set(["🔥", "👏", "😂", "😮", "🎉", "❤️", "⚡", "👑"]);

function genRoomCode(existing) {
  for (let i = 0; i < 40; i++) {
    let code = "";
    for (let j = 0; j < 6; j++) code += ROOM_CHARS[Math.floor(Math.random() * ROOM_CHARS.length)];
    if (!existing.has(code)) return code;
  }
  return String(Date.now()).slice(-6);
}

function sanitizeNick(raw) {
  const s = String(raw || "Player").replace(/[^\w\s-]/g, "").trim().slice(0, 16);
  return s || "Player";
}

function sanitizeAvatar(raw) {
  return ALLOWED_AVATARS.has(raw) ? raw : "dino";
}

function getGameMeta(slug) {
  return GAME_CATALOG.find((g) => g.slug === slug && (g.playMode === "online" || g.playMode === "local2p")) || null;
}

function ack(cb, data) {
  if (typeof cb === "function") cb(data);
}

function safeObj(val) {
  return val && typeof val === "object" && !Array.isArray(val) ? val : {};
}

export function attachMultiplayer(io) {
  const rooms = new Map();
  const socketIndex = new Map(); // socket.id -> { roomCode, sessionId }
  const rateLimits = new Map(); // socket.id -> { count, windowStart }

  function allowRate(socketId, limit = 30) {
    const now = Date.now();
    let rec = rateLimits.get(socketId);
    if (!rec || now - rec.windowStart > 1000) {
      rec = { count: 1, windowStart: now };
      rateLimits.set(socketId, rec);
      return true;
    }
    rec.count += 1;
    return rec.count <= limit;
  }

  function serializeRoom(room) {
    return {
      code: room.code,
      gameSlug: room.gameSlug,
      gameName: room.gameName,
      isPublic: room.isPublic,
      minPlayers: room.minPlayers,
      maxPlayers: room.maxPlayers,
      phase: room.phase, // lobby | countdown | playing | ended
      countdown: room.countdown,
      hostId: room.hostId,
      players: room.players.map((p) => ({
        sessionId: p.sessionId,
        nickname: p.nickname,
        avatar: p.avatar,
        ready: p.ready,
        connected: p.connected,
        score: p.score,
        rematchVote: p.rematchVote,
      })),
    };
  }

  function broadcastRoom(room) {
    io.to(room.code).emit("room:state", serializeRoom(room));
  }

  function broadcastGameState(room) {
    if (!room.engine) return;
    for (const p of room.players) {
      if (!p.connected || !p.socketId) continue;
      const view = room.engine.getPlayerView
        ? room.engine.getPlayerView(p.sessionId)
        : room.engine.publicState;
      io.to(p.socketId).emit("game:state", view);
    }
  }

  function cleanupRoomTimers(room) {
    if (room.tickTimer) { clearInterval(room.tickTimer); room.tickTimer = null; }
    if (room.countdownTimer) { clearInterval(room.countdownTimer); room.countdownTimer = null; }
    if (room.emptyTimer) { clearTimeout(room.emptyTimer); room.emptyTimer = null; }
  }

  function startMatch(room) {
    if (room.phase === "countdown" || room.phase === "playing") return;
    room.phase = "countdown";
    room.countdown = 3;
    for (const p of room.players) {
      p.rematchVote = false;
      p.score = 0;
    }
    broadcastRoom(room);

    room.countdownTimer = setInterval(() => {
      room.countdown -= 1;
      if (room.countdown <= 0) {
        clearInterval(room.countdownTimer);
        room.countdownTimer = null;
        room.phase = "playing";
        room.lastActivity = Date.now();
        room.engine = createGameEngine(room, {
          onEnd(scoresBySession, winnerId, summary) {
            room.phase = "ended";
            for (const p of room.players) {
              if (typeof scoresBySession?.[p.sessionId] === "number") {
                p.score = scoresBySession[p.sessionId];
              }
            }
            if (room.tickTimer) { clearInterval(room.tickTimer); room.tickTimer = null; }
            broadcastRoom(room);
            broadcastGameState(room);
            io.to(room.code).emit("game:ended", { winnerId, summary, players: serializeRoom(room).players });
          },
          onUpdate() {
            room.lastActivity = Date.now();
            for (const p of room.players) {
              if (room.engine?.scores?.[p.sessionId] != null) {
                p.score = room.engine.scores[p.sessionId];
              }
            }
            broadcastGameState(room);
          },
        });
        broadcastRoom(room);
        broadcastGameState(room);
        room.tickTimer = setInterval(() => {
          if (room.phase !== "playing" || !room.engine) return;
          handleGameTick(room);
        }, 50);
      } else {
        broadcastRoom(room);
      }
    }, 1000);
  }

  function removePlayerOrStartGrace(socket, permanent = false) {
    const ref = socketIndex.get(socket.id);
    if (!ref) return;
    socketIndex.delete(socket.id);
    const room = rooms.get(ref.roomCode);
    if (!room) return;
    const player = room.players.find((p) => p.sessionId === ref.sessionId);
    if (!player) return;

    if (permanent) {
      room.players = room.players.filter((p) => p.sessionId !== ref.sessionId);
      if (room.hostId === ref.sessionId && room.players.length > 0) {
        const nextHost = room.players.find((p) => p.connected) || room.players[0];
        room.hostId = nextHost.sessionId;
      }
      if (room.players.length === 0) {
        cleanupRoomTimers(room);
        rooms.delete(room.code);
        return;
      }
      broadcastRoom(room);
      return;
    }

    player.connected = false;
    player.socketId = null;
    player.disconnectedAt = Date.now();

    if (room.hostId === player.sessionId) {
      const nextHost = room.players.find((p) => p.connected);
      if (nextHost) room.hostId = nextHost.sessionId;
    }

    broadcastRoom(room);

    if (room.players.every((p) => !p.connected)) {
      clearTimeout(room.emptyTimer);
      room.emptyTimer = setTimeout(() => {
        const cur = rooms.get(room.code);
        if (cur && cur.players.every((p) => !p.connected)) {
          cleanupRoomTimers(cur);
          rooms.delete(cur.code);
        }
      }, 45000);
    }
  }

  // Periodic sweep for inactive rooms (> 15 mins idle)
  const sweepTimer = setInterval(() => {
    const now = Date.now();
    for (const [code, room] of rooms.entries()) {
      // Expire disconnected players after 45s in lobby
      if (room.phase === "lobby") {
        room.players = room.players.filter((p) => p.connected || now - (p.disconnectedAt || 0) < 45000);
      }
      if (room.players.length === 0 || now - room.lastActivity > 15 * 60 * 1000) {
        cleanupRoomTimers(room);
        rooms.delete(code);
      }
    }
  }, 30000);
  sweepTimer.unref?.();

  io.on("connection", (socket) => {
    socket.on("room:create", (rawPayload, cb) => {
      const payload = safeObj(rawPayload);
      if (!allowRate(socket.id, 10)) return ack(cb, { ok: false, error: "Too many requests" });
      const meta = getGameMeta(payload.gameSlug);
      if (!meta) return ack(cb, { ok: false, error: "Invalid multiplayer game" });
      const sessionId = String(payload.sessionId || socket.id).slice(0, 64);
      const code = genRoomCode(rooms);
      const room = {
        code,
        gameSlug: meta.slug,
        gameName: meta.name,
        isPublic: Boolean(payload.isPublic),
        minPlayers: meta.minPlayers,
        maxPlayers: meta.maxPlayers,
        phase: "lobby",
        countdown: 0,
        hostId: sessionId,
        createdAt: Date.now(),
        lastActivity: Date.now(),
        players: [
          {
            sessionId,
            socketId: socket.id,
            nickname: sanitizeNick(payload.nickname),
            avatar: sanitizeAvatar(payload.avatar),
            ready: true,
            connected: true,
            score: 0,
            rematchVote: false,
          },
        ],
        engine: null,
        tickTimer: null,
        countdownTimer: null,
        emptyTimer: null,
      };
      rooms.set(code, room);
      socket.join(code);
      socketIndex.set(socket.id, { roomCode: code, sessionId });
      ack(cb, { ok: true, room: serializeRoom(room), sessionId });
      broadcastRoom(room);
    });

    socket.on("room:join", (rawPayload, cb) => {
      const payload = safeObj(rawPayload);
      if (!allowRate(socket.id, 15)) return ack(cb, { ok: false, error: "Too many requests" });
      const code = String(payload.roomCode || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
      const room = rooms.get(code);
      if (!room) return ack(cb, { ok: false, error: "Room not found. Check the 6-character code." });

      const sessionId = String(payload.sessionId || socket.id).slice(0, 64);
      const existing = room.players.find((p) => p.sessionId === sessionId);
      if (existing) {
        existing.connected = true;
        existing.socketId = socket.id;
        existing.nickname = sanitizeNick(payload.nickname || existing.nickname);
        existing.avatar = sanitizeAvatar(payload.avatar || existing.avatar);
        clearTimeout(room.emptyTimer);
        socket.join(code);
        socketIndex.set(socket.id, { roomCode: code, sessionId });
        room.lastActivity = Date.now();
        ack(cb, { ok: true, room: serializeRoom(room), sessionId, reconnected: true });
        broadcastRoom(room);
        if (room.phase === "playing" || room.phase === "ended") broadcastGameState(room);
        return;
      }

      if (room.phase !== "lobby") return ack(cb, { ok: false, error: "Match already in progress" });
      if (room.players.length >= room.maxPlayers) return ack(cb, { ok: false, error: "Room is full" });

      room.players.push({
        sessionId,
        socketId: socket.id,
        nickname: sanitizeNick(payload.nickname),
        avatar: sanitizeAvatar(payload.avatar),
        ready: false,
        connected: true,
        score: 0,
        rematchVote: false,
      });
      clearTimeout(room.emptyTimer);
      socket.join(code);
      socketIndex.set(socket.id, { roomCode: code, sessionId });
      room.lastActivity = Date.now();
      ack(cb, { ok: true, room: serializeRoom(room), sessionId });
      broadcastRoom(room);
    });

    socket.on("room:quickmatch", (rawPayload, cb) => {
      const payload = safeObj(rawPayload);
      if (!allowRate(socket.id, 10)) return ack(cb, { ok: false, error: "Too many requests" });
      const meta = getGameMeta(payload.gameSlug);
      if (!meta) return ack(cb, { ok: false, error: "Invalid game" });
      const sessionId = String(payload.sessionId || socket.id).slice(0, 64);

      let found = null;
      for (const r of rooms.values()) {
        if (
          r.isPublic &&
          r.gameSlug === meta.slug &&
          r.phase === "lobby" &&
          r.players.length < r.maxPlayers &&
          !r.players.some((p) => p.sessionId === sessionId)
        ) {
          found = r;
          break;
        }
      }

      if (!found) {
        const code = genRoomCode(rooms);
        found = {
          code,
          gameSlug: meta.slug,
          gameName: meta.name,
          isPublic: true,
          minPlayers: meta.minPlayers,
          maxPlayers: meta.maxPlayers,
          phase: "lobby",
          countdown: 0,
          hostId: sessionId,
          createdAt: Date.now(),
          lastActivity: Date.now(),
          players: [
            {
              sessionId,
              socketId: socket.id,
              nickname: sanitizeNick(payload.nickname),
              avatar: sanitizeAvatar(payload.avatar),
              ready: true,
              connected: true,
              score: 0,
              rematchVote: false,
            },
          ],
          engine: null,
          tickTimer: null,
          countdownTimer: null,
          emptyTimer: null,
        };
        rooms.set(code, found);
      } else {
        found.players.push({
          sessionId,
          socketId: socket.id,
          nickname: sanitizeNick(payload.nickname),
          avatar: sanitizeAvatar(payload.avatar),
          ready: true,
          connected: true,
          score: 0,
          rematchVote: false,
        });
        found.lastActivity = Date.now();
      }
      socket.join(found.code);
      socketIndex.set(socket.id, { roomCode: found.code, sessionId });
      ack(cb, { ok: true, room: serializeRoom(found), sessionId });
      broadcastRoom(found);
    });

    socket.on("room:ready", (rawPayload, cb) => {
      const payload = safeObj(rawPayload);
      const ref = socketIndex.get(socket.id);
      const room = ref && rooms.get(ref.roomCode);
      if (!room || room.phase !== "lobby") return ack(cb, { ok: false });
      const p = room.players.find((pl) => pl.sessionId === ref.sessionId);
      if (!p) return ack(cb, { ok: false });
      p.ready = typeof payload.ready === "boolean" ? payload.ready : !p.ready;
      room.lastActivity = Date.now();
      broadcastRoom(room);
      ack(cb, { ok: true });
    });

    socket.on("room:start", (_rawPayload, cb) => {
      const ref = socketIndex.get(socket.id);
      const room = ref && rooms.get(ref.roomCode);
      if (!room || room.hostId !== ref.sessionId) return ack(cb, { ok: false, error: "Only host can start" });
      if (room.players.length < room.minPlayers) {
        return ack(cb, { ok: false, error: `Need at least ${room.minPlayers} players to start` });
      }
      if (!room.players.every((p) => p.ready || p.sessionId === room.hostId)) {
        return ack(cb, { ok: false, error: "All players must be Ready" });
      }
      startMatch(room);
      ack(cb, { ok: true });
    });

    socket.on("room:kick", (rawPayload, cb) => {
      const payload = safeObj(rawPayload);
      const ref = socketIndex.get(socket.id);
      const room = ref && rooms.get(ref.roomCode);
      if (!room || room.hostId !== ref.sessionId || room.phase !== "lobby") return ack(cb, { ok: false });
      const target = room.players.find((p) => p.sessionId === payload.targetSessionId && p.sessionId !== room.hostId);
      if (!target) return ack(cb, { ok: false });
      if (target.socketId) {
        io.to(target.socketId).emit("room:kicked");
        socketIndex.delete(target.socketId);
        io.sockets.sockets.get(target.socketId)?.leave(room.code);
      }
      room.players = room.players.filter((p) => p.sessionId !== target.sessionId);
      broadcastRoom(room);
      ack(cb, { ok: true });
    });

    socket.on("room:react", (rawPayload) => {
      const payload = safeObj(rawPayload);
      if (!allowRate(socket.id, 8)) return;
      const ref = socketIndex.get(socket.id);
      const room = ref && rooms.get(ref.roomCode);
      if (!room) return;
      const p = room.players.find((pl) => pl.sessionId === ref.sessionId);
      const emoji = ALLOWED_EMOJIS.has(payload.emoji) ? payload.emoji : null;
      if (!p || !emoji) return;
      io.to(room.code).emit("room:reaction", {
        id: `${Date.now()}-${Math.random()}`,
        sessionId: p.sessionId,
        nickname: p.nickname,
        emoji,
      });
    });

    socket.on("room:rematchVote", () => {
      const ref = socketIndex.get(socket.id);
      const room = ref && rooms.get(ref.roomCode);
      if (!room || room.phase !== "ended") return;
      const p = room.players.find((pl) => pl.sessionId === ref.sessionId);
      if (!p) return;
      p.rematchVote = !p.rematchVote;
      const connectedCount = room.players.filter((pl) => pl.connected).length;
      const voteCount = room.players.filter((pl) => pl.connected && pl.rematchVote).length;
      if (connectedCount >= room.minPlayers && voteCount >= connectedCount) {
        startMatch(room);
      } else {
        broadcastRoom(room);
      }
    });

    socket.on("game:action", (rawPayload, cb) => {
      const payload = safeObj(rawPayload);
      if (!allowRate(socket.id, 60)) return ack(cb, { ok: false, error: "Rate limited" });
      const ref = socketIndex.get(socket.id);
      const room = ref && rooms.get(ref.roomCode);
      if (!room || room.phase !== "playing" || !room.engine) return ack(cb, { ok: false });
      const res = handleGameAction(room, ref.sessionId, payload);
      ack(cb, res || { ok: true });
    });

    socket.on("room:leave", () => {
      const ref = socketIndex.get(socket.id);
      if (ref) socket.leave(ref.roomCode);
      removePlayerOrStartGrace(socket, true);
    });

    socket.on("disconnect", () => {
      rateLimits.delete(socket.id);
      removePlayerOrStartGrace(socket, false);
    });
  });

  return { rooms };
}
