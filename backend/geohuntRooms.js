import {
  ROUNDS_PER_MATCH,
  DEFAULT_ROUND_SECONDS,
  TIMED_ROUND_SECONDS,
  haversineDistanceMeters,
  calculateRoundScore,
  pickMatchLocations,
  buildLocalityOptions,
} from "../shared/geohuntMath.js";
import { GEOHUNT_LOCATIONS } from "../shared/geohuntLocations.js";

const ROOM_CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const MAX_PLAYERS = 8;
const ROOM_TTL_MS = 2 * 60 * 60 * 1000;

function generateRoomCode(rooms) {
  for (let attempt = 0; attempt < 20; attempt++) {
    let code = "";
    for (let i = 0; i < 6; i++) {
      code += ROOM_CODE_CHARS[Math.floor(Math.random() * ROOM_CODE_CHARS.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return String(Date.now()).slice(-6);
}

function cleanNickname(name) {
  const s = String(name || "").trim().replace(/\s+/g, " ").slice(0, 20);
  return s || "Player";
}

function publicPlayerList(room) {
  return [...room.players.values()].map((p) => ({
    id: p.id,
    nickname: p.nickname,
    totalScore: p.totalScore,
    isHost: p.id === room.hostId,
    submittedRound: room.roundGuesses.has(p.id),
    connected: p.connected,
  }));
}

function publicRoomSnapshot(room) {
  return {
    code: room.code,
    hostId: room.hostId,
    cityScope: room.cityScope,
    mode: room.mode,
    status: room.status,
    roundIndex: room.roundIndex,
    totalRounds: ROUNDS_PER_MATCH,
    players: publicPlayerList(room),
  };
}

export function attachGeoHuntSockets(io) {
  const rooms = new Map();

  // Periodic stale room cleanup
  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [code, room] of rooms.entries()) {
      if (now - room.updatedAt > ROOM_TTL_MS) {
        if (room.roundTimer) clearTimeout(room.roundTimer);
        rooms.delete(code);
      }
    }
  }, 60 * 1000);
  cleanupTimer.unref?.();

  function revealRound(room) {
    if (room.status !== "playing") return;
    if (room.roundTimer) {
      clearTimeout(room.roundTimer);
      room.roundTimer = null;
    }
    room.status = "reveal";
    room.updatedAt = Date.now();

    const actual = room.locations[room.roundIndex];
    const results = [];
    for (const p of room.players.values()) {
      const guess = room.roundGuesses.get(p.id);
      let distanceMeters = null;
      let score = 0;
      let localityCorrect = false;

      if (guess) {
        if (Number.isFinite(guess.lat) && Number.isFinite(guess.lng)) {
          distanceMeters = haversineDistanceMeters(actual.lat, actual.lng, guess.lat, guess.lng);
        }
        localityCorrect =
          room.mode === "locality" &&
          String(guess.localityGuess || "").toLowerCase() === actual.locality.toLowerCase();

        score = calculateRoundScore(distanceMeters ?? Infinity, {
          mode: room.mode,
          timeLeftSeconds: guess.timeLeftSeconds,
          maxTimeSeconds: room.durationSeconds,
          localityCorrect,
        });
        p.totalScore += score;
      }

      const entry = {
        playerId: p.id,
        nickname: p.nickname,
        lat: guess?.lat ?? null,
        lng: guess?.lng ?? null,
        localityGuess: guess?.localityGuess ?? null,
        localityCorrect,
        distanceMeters,
        score,
        totalScore: p.totalScore,
        timedOut: !guess,
      };
      results.push(entry);
    }

    results.sort((a, b) => b.score - a.score);
    room.roundHistory.push({
      roundIndex: room.roundIndex,
      actual,
      results,
    });

    io.to(room.code).emit("room:roundReveal", {
      roundIndex: room.roundIndex,
      totalRounds: ROUNDS_PER_MATCH,
      actual,
      results,
      players: publicPlayerList(room),
      isLastRound: room.roundIndex >= ROUNDS_PER_MATCH - 1,
    });
  }

  function startRound(room, index) {
    if (room.roundTimer) {
      clearTimeout(room.roundTimer);
      room.roundTimer = null;
    }
    room.roundIndex = index;
    room.status = "playing";
    room.roundGuesses.clear();
    room.durationSeconds =
      room.mode === "timed" ? TIMED_ROUND_SECONDS : DEFAULT_ROUND_SECONDS;
    room.roundStartedAt = Date.now();
    room.roundEndsAt = room.roundStartedAt + room.durationSeconds * 1000;
    room.updatedAt = Date.now();

    const loc = room.locations[index];
    const localityOptions =
      room.mode === "locality"
        ? buildLocalityOptions(loc, GEOHUNT_LOCATIONS, 4)
        : null;

    io.to(room.code).emit("room:roundStart", {
      roundIndex: index,
      totalRounds: ROUNDS_PER_MATCH,
      durationSeconds: room.durationSeconds,
      roundEndsAt: room.roundEndsAt,
      mode: room.mode,
      cityScope: room.cityScope,
      location: {
        id: loc.id,
        city: loc.city,
        lat: loc.lat,
        lng: loc.lng,
        heading: loc.heading,
      },
      localityOptions,
      players: publicPlayerList(room),
    });

    room.roundTimer = setTimeout(() => {
      revealRound(room);
    }, room.durationSeconds * 1000 + 400);
  }

  function finishMatch(room) {
    if (room.roundTimer) {
      clearTimeout(room.roundTimer);
      room.roundTimer = null;
    }
    room.status = "finished";
    room.updatedAt = Date.now();
    const leaderboard = publicPlayerList(room).sort((a, b) => b.totalScore - a.totalScore);
    io.to(room.code).emit("room:matchEnd", {
      code: room.code,
      cityScope: room.cityScope,
      mode: room.mode,
      leaderboard,
      rounds: room.roundHistory,
    });
  }

  io.on("connection", (socket) => {
    let activeRoomCode = null;

    function leaveCurrentRoom() {
      if (!activeRoomCode) return;
      const room = rooms.get(activeRoomCode);
      socket.leave(activeRoomCode);
      if (room) {
        const player = room.players.get(socket.id);
        if (player) {
          if (room.status === "lobby") {
            room.players.delete(socket.id);
          } else {
            player.connected = false;
          }
          if (room.hostId === socket.id) {
            const nextHost = [...room.players.values()].find((p) => p.connected) ||
              [...room.players.values()][0];
            if (nextHost) room.hostId = nextHost.id;
          }
          const anyConnected = [...room.players.values()].some((p) => p.connected);
          if (!anyConnected || room.players.size === 0) {
            if (room.roundTimer) clearTimeout(room.roundTimer);
            rooms.delete(activeRoomCode);
          } else {
            room.updatedAt = Date.now();
            io.to(room.code).emit("room:state", publicRoomSnapshot(room));
          }
        }
      }
      activeRoomCode = null;
    }

    socket.on("room:create", (payload = {}, ack) => {
      try {
        leaveCurrentRoom();
        const code = generateRoomCode(rooms);
        const cityScope = ["mumbai", "navi-mumbai", "both"].includes(payload.cityScope)
          ? payload.cityScope
          : "both";
        const mode = ["solo", "locality", "timed"].includes(payload.mode)
          ? payload.mode
          : "solo";
        const nickname = cleanNickname(payload.nickname);

        const room = {
          code,
          hostId: socket.id,
          cityScope,
          mode,
          status: "lobby",
          roundIndex: 0,
          durationSeconds: mode === "timed" ? TIMED_ROUND_SECONDS : DEFAULT_ROUND_SECONDS,
          locations: [],
          usedIds: [],
          roundGuesses: new Map(),
          roundHistory: [],
          roundTimer: null,
          roundStartedAt: 0,
          roundEndsAt: 0,
          updatedAt: Date.now(),
          players: new Map([
            [
              socket.id,
              {
                id: socket.id,
                nickname,
                totalScore: 0,
                connected: true,
              },
            ],
          ]),
        };

        rooms.set(code, room);
        activeRoomCode = code;
        socket.join(code);
        const snap = publicRoomSnapshot(room);
        ack?.({ ok: true, room: snap, playerId: socket.id });
      } catch (err) {
        ack?.({ ok: false, error: err.message || "Could not create room" });
      }
    });

    socket.on("room:join", (payload = {}, ack) => {
      try {
        const code = String(payload.roomCode || "").trim().toUpperCase();
        const room = rooms.get(code);
        if (!room) return ack?.({ ok: false, error: "Room not found or expired." });
        if (room.status !== "lobby") {
          return ack?.({ ok: false, error: "Match already in progress." });
        }
        if (room.players.size >= MAX_PLAYERS) {
          return ack?.({ ok: false, error: "Room is full (max 8 players)." });
        }
        leaveCurrentRoom();
        const nickname = cleanNickname(payload.nickname);
        room.players.set(socket.id, {
          id: socket.id,
          nickname,
          totalScore: 0,
          connected: true,
        });
        room.updatedAt = Date.now();
        activeRoomCode = code;
        socket.join(code);
        const snap = publicRoomSnapshot(room);
        io.to(code).emit("room:state", snap);
        ack?.({ ok: true, room: snap, playerId: socket.id });
      } catch (err) {
        ack?.({ ok: false, error: err.message || "Could not join room" });
      }
    });

    socket.on("room:updateSettings", (payload = {}, ack) => {
      const room = activeRoomCode ? rooms.get(activeRoomCode) : null;
      if (!room || room.hostId !== socket.id || room.status !== "lobby") {
        return ack?.({ ok: false, error: "Only host can change lobby settings." });
      }
      if (["mumbai", "navi-mumbai", "both"].includes(payload.cityScope)) {
        room.cityScope = payload.cityScope;
      }
      if (["solo", "locality", "timed"].includes(payload.mode)) {
        room.mode = payload.mode;
      }
      room.updatedAt = Date.now();
      const snap = publicRoomSnapshot(room);
      io.to(room.code).emit("room:state", snap);
      ack?.({ ok: true, room: snap });
    });

    socket.on("room:start", (_payload, ack) => {
      const room = activeRoomCode ? rooms.get(activeRoomCode) : null;
      if (!room || room.hostId !== socket.id) {
        return ack?.({ ok: false, error: "Only host can start the match." });
      }
      const picked = pickMatchLocations(GEOHUNT_LOCATIONS, {
        cityScope: room.cityScope,
        count: ROUNDS_PER_MATCH,
        excludeIds: room.usedIds,
      });
      if (picked.length < ROUNDS_PER_MATCH) {
        room.usedIds = [];
        room.locations = pickMatchLocations(GEOHUNT_LOCATIONS, {
          cityScope: room.cityScope,
          count: ROUNDS_PER_MATCH,
        });
      } else {
        room.locations = picked;
      }
      room.usedIds.push(...room.locations.map((l) => l.id));
      room.roundHistory = [];
      for (const p of room.players.values()) p.totalScore = 0;

      ack?.({ ok: true });
      startRound(room, 0);
    });

    socket.on("room:submitGuess", (payload = {}, ack) => {
      const room = activeRoomCode ? rooms.get(activeRoomCode) : null;
      if (!room || room.status !== "playing") {
        return ack?.({ ok: false, error: "Round is not active." });
      }
      if (payload.roundIndex !== room.roundIndex) {
        return ack?.({ ok: false, error: "Stale round submission." });
      }
      if (room.roundGuesses.has(socket.id)) {
        return ack?.({ ok: true, alreadySubmitted: true });
      }
      const lat = Number(payload.lat);
      const lng = Number(payload.lng);
      const hasCoords = Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
      const localityGuess = payload.localityGuess ? String(payload.localityGuess).slice(0, 60) : null;

      if (room.mode !== "locality" && !hasCoords) {
        return ack?.({ ok: false, error: "Invalid coordinates." });
      }
      if (room.mode === "locality" && !localityGuess) {
        return ack?.({ ok: false, error: "Select a locality first." });
      }

      const timeLeftSeconds = Math.max(0, (room.roundEndsAt - Date.now()) / 1000);
      room.roundGuesses.set(socket.id, {
        lat: hasCoords ? lat : null,
        lng: hasCoords ? lng : null,
        localityGuess,
        timeLeftSeconds,
      });
      room.updatedAt = Date.now();

      io.to(room.code).emit("room:state", publicRoomSnapshot(room));
      ack?.({ ok: true });

      const connectedPlayers = [...room.players.values()].filter((p) => p.connected);
      const allSubmitted =
        connectedPlayers.length > 0 &&
        connectedPlayers.every((p) => room.roundGuesses.has(p.id));
      if (allSubmitted) {
        revealRound(room);
      }
    });

    socket.on("room:nextRound", (_payload, ack) => {
      const room = activeRoomCode ? rooms.get(activeRoomCode) : null;
      if (!room || room.hostId !== socket.id || room.status !== "reveal") {
        return ack?.({ ok: false, error: "Cannot advance round right now." });
      }
      if (room.roundIndex + 1 < ROUNDS_PER_MATCH) {
        ack?.({ ok: true });
        startRound(room, room.roundIndex + 1);
      } else {
        ack?.({ ok: true });
        finishMatch(room);
      }
    });

    socket.on("room:rematch", (_payload, ack) => {
      const room = activeRoomCode ? rooms.get(activeRoomCode) : null;
      if (!room || room.hostId !== socket.id) {
        return ack?.({ ok: false, error: "Only host can start a rematch." });
      }
      room.status = "lobby";
      room.roundIndex = 0;
      room.roundGuesses.clear();
      room.roundHistory = [];
      for (const p of room.players.values()) p.totalScore = 0;
      room.updatedAt = Date.now();
      const snap = publicRoomSnapshot(room);
      io.to(room.code).emit("room:state", snap);
      ack?.({ ok: true, room: snap });
    });

    socket.on("room:leave", () => {
      leaveCurrentRoom();
    });

    socket.on("disconnect", () => {
      leaveCurrentRoom();
    });
  });

  return { rooms };
}
