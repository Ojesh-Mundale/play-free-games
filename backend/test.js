import test, { after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { io as ioClient } from "socket.io-client";
import { GEOHUNT_LOCATIONS } from "../shared/geohuntLocations.js";
import {
  ROUNDS_PER_MATCH,
  MAX_ROUND_SCORE,
  haversineDistanceMeters,
  calculateRoundScore,
  pickMatchLocations,
  getTodayIST,
} from "../shared/geohuntMath.js";

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), "playfree-"));
const { server, io } = await import("./server.js");

after(async () => {
  await new Promise((resolve) => io.close(() => resolve()));
  server.closeAllConnections?.();
  if (server.listening) {
    await new Promise((resolve) => server.close(resolve));
  }
  if (process.platform !== "win32")
    rmSync(process.env.DATA_DIR, { recursive: true });
});

test("Frontend and isolated player profiles", async () => {
  if (!server.listening) {
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  }
  const url = "http://127.0.0.1:" + server.address().port;
  assert.equal((await fetch(url)).status, 200);
  for (const origin of [
    "https://play-free.games",
    "https://www.play-free.games",
    "http://localhost:5173",
  ]) {
    const health = await fetch(url + "/api/health", {
      headers: { Origin: origin },
    });
    assert.equal(health.status, 200);
    assert.equal(health.headers.get("access-control-allow-origin"), origin);
  }
  const allowedOrigin = "https://play-free.games";
  const preflight = await fetch(url + "/api/profile", {
    method: "OPTIONS",
    headers: {
      Origin: allowedOrigin,
      "Access-Control-Request-Method": "PUT",
      "Access-Control-Request-Headers": "authorization,content-type",
    },
  });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get("access-control-allow-origin"), allowedOrigin);
  const disallowed = await fetch(url + "/api/health", {
    headers: { Origin: "https://untrusted.example" },
  });
  assert.equal(disallowed.headers.get("access-control-allow-origin"), null);
  const api = (p, key = "a") =>
    fetch(url + "/api/profile", {
      method: p ? "PUT" : "GET",
      headers: {
        Authorization: "Bearer " + key.repeat(64),
        "Content-Type": "application/json",
      },
      body: JSON.stringify(p),
    });
  const p = { fav: [0, 3, 35], rec: [12, 25, 35], best: { 12: 99, 35: 22450 } };
  assert.equal((await api(p)).status, 200);
  assert.deepEqual(await (await api()).json(), p);
  assert.equal(await (await api(undefined, "b")).json(), null);
  assert.equal((await api({ ...p, fav: [36] })).status, 400);
  assert.equal((await api(undefined, "z")).status, 401);
  await api({ ...p, best: { 12: 10, 35: 12000 } });
  assert.deepEqual(await (await api()).json(), p);
});

test("GeoHunt location dataset integrity and math", () => {
  const mumbai = GEOHUNT_LOCATIONS.filter((l) => l.city === "mumbai");
  const navi = GEOHUNT_LOCATIONS.filter((l) => l.city === "navi-mumbai");
  assert.equal(mumbai.length, 100);
  assert.equal(navi.length, 100);
  assert.equal(new Set(GEOHUNT_LOCATIONS.map((l) => l.id)).size, 200);

  const requiredCats = ["residential", "station", "market", "highway", "landmark", "bridge", "road"];
  for (const cat of requiredCats) {
    assert.ok(mumbai.some((l) => l.category === cat), `Mumbai missing ${cat}`);
    assert.ok(navi.some((l) => l.category === cat), `Navi Mumbai missing ${cat}`);
  }

  for (const loc of GEOHUNT_LOCATIONS) {
    assert.ok(loc.lat >= 18.85 && loc.lat <= 19.32, `lat out of bounds: ${loc.id}`);
    assert.ok(loc.lng >= 72.74 && loc.lng <= 73.18, `lng out of bounds: ${loc.id}`);
  }

  // Haversine Gateway of India (18.922, 72.8347) to Vashi Station (19.063, 72.999) ~23 km
  const distM = haversineDistanceMeters(18.922, 72.8347, 19.063, 72.999);
  assert.ok(distM > 21000 && distM < 25000, `Unexpected Haversine distance: ${distM}`);
  assert.equal(calculateRoundScore(10), MAX_ROUND_SCORE);
  assert.equal(calculateRoundScore(0), MAX_ROUND_SCORE);
  assert.ok(calculateRoundScore(1000) > 3500 && calculateRoundScore(1000) < 4600);
  assert.equal(calculateRoundScore(0, { mode: "locality", localityCorrect: false }), 0);
  assert.equal(
    calculateRoundScore(0, {
      mode: "locality",
      localityCorrect: true,
      timeLeftSeconds: 60,
      maxTimeSeconds: 60,
    }),
    MAX_ROUND_SCORE,
  );

  // Zero repeats within a match
  const m1 = pickMatchLocations(GEOHUNT_LOCATIONS, { cityScope: "mumbai", count: ROUNDS_PER_MATCH });
  assert.equal(m1.length, 5);
  assert.equal(new Set(m1.map((x) => x.id)).size, 5);
  assert.ok(m1.every((x) => x.city === "mumbai"));

  // Deterministic daily seed
  const seed = `daily-mumbai-${getTodayIST()}`;
  const d1 = pickMatchLocations(GEOHUNT_LOCATIONS, { cityScope: "mumbai", seed });
  const d2 = pickMatchLocations(GEOHUNT_LOCATIONS, { cityScope: "mumbai", seed });
  assert.deepEqual(
    d1.map((x) => x.id),
    d2.map((x) => x.id),
  );
});

test("GeoHunt Socket.IO multiplayer room lifecycle", async (t) => {
  if (!server.listening) {
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  }
  const url = "http://127.0.0.1:" + server.address().port;

  const host = ioClient(url, { transports: ["websocket"] });
  const guest = ioClient(url, { transports: ["websocket"] });
  t.after(() => {
    host.disconnect();
    guest.disconnect();
  });

  await Promise.all([
    new Promise((res) => host.on("connect", res)),
    new Promise((res) => guest.on("connect", res)),
  ]);

  const created = await new Promise((res) =>
    host.emit("room:create", { nickname: "Aarav", cityScope: "both", mode: "solo" }, res),
  );
  assert.equal(created.ok, true);
  assert.equal(created.room.code.length, 6);

  const joined = await new Promise((res) =>
    guest.emit("room:join", { roomCode: created.room.code, nickname: "Diya" }, res),
  );
  assert.equal(joined.ok, true);
  assert.equal(joined.room.players.length, 2);

  const roundStartP = Promise.all([
    new Promise((res) => host.once("room:roundStart", res)),
    new Promise((res) => guest.once("room:roundStart", res)),
  ]);
  const started = await new Promise((res) => host.emit("room:start", {}, res));
  assert.equal(started.ok, true);

  const [hostRound, guestRound] = await roundStartP;
  assert.equal(hostRound.roundIndex, 0);
  assert.equal(hostRound.location.id, guestRound.location.id);
  // Ensure actual street name/locality is not leaked before reveal
  assert.equal(hostRound.location.name, undefined);
  assert.equal(hostRound.location.locality, undefined);

  const revealP = Promise.all([
    new Promise((res) => host.once("room:roundReveal", res)),
    new Promise((res) => guest.once("room:roundReveal", res)),
  ]);

  await Promise.all([
    new Promise((res) =>
      host.emit(
        "room:submitGuess",
        { roundIndex: 0, lat: hostRound.location.lat, lng: hostRound.location.lng },
        res,
      ),
    ),
    new Promise((res) =>
      guest.emit(
        "room:submitGuess",
        { roundIndex: 0, lat: 19.076, lng: 72.877 },
        res,
      ),
    ),
  ]);

  const [hostReveal, guestReveal] = await revealP;
  assert.ok(hostReveal.actual.name);
  assert.ok(hostReveal.actual.locality);
  assert.equal(hostReveal.results.length, 2);
  assert.equal(hostReveal.results[0].score, MAX_ROUND_SCORE);
  assert.equal(guestReveal.results.length, 2);
});
