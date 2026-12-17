import test, { after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { io as ioClient } from "socket.io-client";
import { GAME_CATALOG, AVAILABLE_GAMES } from "../shared/gameCatalog.js";
import { validateCatalogSeo } from "../shared/gameSeoData.js";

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
  const p = { fav: [0, 3, 34, 35], rec: [12, 25, 36], best: { 12: 99, 34: 45, 35: 1420 } };
  assert.equal((await api(p)).status, 200);
  assert.deepEqual(await (await api()).json(), p);
  assert.equal(await (await api(undefined, "b")).json(), null);
  assert.equal((await api({ ...p, fav: [GAME_CATALOG.length] })).status, 400);
  assert.equal((await api(undefined, "z")).status, 401);
  await api({ ...p, best: { 12: 10, 34: 12, 35: 500 } });
  assert.deepEqual(await (await api()).json(), p);
});

test("Catalog integrity across Single, 2P, and Online games", () => {
  assert.equal(GAME_CATALOG.length, 85);
  assert.equal(new Set(GAME_CATALOG.map((g) => g.id)).size, 85);
  assert.equal(new Set(GAME_CATALOG.map((g) => g.slug)).size, 85);
  assert.equal(AVAILABLE_GAMES.length, 47);
  assert.equal(AVAILABLE_GAMES.filter((g) => g.playMode === "single").length, 28);
  assert.equal(AVAILABLE_GAMES.filter((g) => g.playMode === "local2p").length, 13);
  assert.equal(AVAILABLE_GAMES.filter((g) => g.playMode === "online").length, 6);
  assert.deepEqual(validateCatalogSeo(), []);
});

test("Prerendered SEO routes, sitemaps, robots.txt, and genuine 404 responses", async () => {
  if (!server.listening) {
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  }
  const url = "http://127.0.0.1:" + server.address().port;

  for (const p of [
    "/",
    "/games",
    "/games/dino-rush",
    "/games/chess",
    "/category/arcade",
    "/guides/how-to-play-chess-for-beginners",
    "/sitemap.xml",
    "/robots.txt",
  ]) {
    const res = await fetch(url + p);
    assert.equal(res.status, 200, `Expected 200 for ${p}`);
  }

  const dinoHtml = await (await fetch(url + "/games/dino-rush")).text();
  assert.match(dinoHtml, /<title>Dino Rush/);
  assert.match(dinoHtml, /<link rel="canonical" href="https:\/\/play-free\.games\/games\/dino-rush"/);
  assert.match(dinoHtml, /"@type":"VideoGame"/);

  const notFound = await fetch(url + "/does-not-exist-seo-check");
  assert.equal(notFound.status, 404);
});

test("Socket.IO multiplayer room lifecycle, 2P online sync, and word-chain", async (t) => {
  if (!server.listening) {
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  }
  const url = "http://127.0.0.1:" + server.address().port;

  const c1 = ioClient(url, { transports: ["websocket"] });
  const c2 = ioClient(url, { transports: ["websocket"] });
  t.after(() => {
    c1.disconnect();
    c2.disconnect();
  });

  await Promise.all([
    new Promise((res) => c1.on("connect", res)),
    new Promise((res) => c2.on("connect", res)),
  ]);

  // 1. Test Online Word Chain room creation, joining, ready, countdown, and move validation
  const created = await new Promise((res) =>
    c1.emit("room:create", { gameSlug: "word-chain", nickname: "Aarav", avatar: "dino", sessionId: "s1" }, res),
  );
  assert.equal(created.ok, true);
  assert.equal(created.room.code.length, 6);

  const joined = await new Promise((res) =>
    c2.emit("room:join", { roomCode: created.room.code, nickname: "Diya", avatar: "cat", sessionId: "s2" }, res),
  );
  assert.equal(joined.ok, true);
  assert.equal(joined.room.players.length, 2);

  await new Promise((res) => c2.emit("room:ready", { ready: true }, res));
  const startedStateP = new Promise((res) => {
    const handler = (st) => {
      if (st?.slug === "word-chain") {
        c1.off("game:state", handler);
        res(st);
      }
    };
    c1.on("game:state", handler);
  });

  const startRes = await new Promise((res) => c1.emit("room:start", {}, res));
  assert.equal(startRes.ok, true);
  const initialState = await startedStateP;
  assert.equal(initialState.turnPlayerId, "s1");

  // Valid word starting with required letter
  const validWord = initialState.requiredLetter.toLowerCase() + "apple";
  const wordRes = await new Promise((res) =>
    c1.emit("game:action", { type: "word", word: validWord }, res),
  );
  assert.equal(wordRes.ok, true);

  // 2. Test 2-Player Online Chess room via quickmatch
  const c3 = ioClient(url, { transports: ["websocket"] });
  const c4 = ioClient(url, { transports: ["websocket"] });
  t.after(() => {
    c3.disconnect();
    c4.disconnect();
  });
  await Promise.all([
    new Promise((res) => c3.on("connect", res)),
    new Promise((res) => c4.on("connect", res)),
  ]);

  const q1 = await new Promise((res) =>
    c3.emit("room:quickmatch", { gameSlug: "chess", nickname: "P1", avatar: "fox", sessionId: "s3" }, res),
  );
  const q2 = await new Promise((res) =>
    c4.emit("room:quickmatch", { gameSlug: "chess", nickname: "P2", avatar: "owl", sessionId: "s4" }, res),
  );
  assert.equal(q1.ok, true);
  assert.equal(q2.room.code, q1.room.code);
  assert.equal(q2.room.players.length, 2);

  const chessStartedP = new Promise((res) => {
    const handler = (st) => {
      if (st?.slug === "chess" && st?.is2POnline) {
        c4.off("game:state", handler);
        res(st);
      }
    };
    c4.on("game:state", handler);
  });
  await new Promise((res) => c3.emit("room:start", {}, res));
  const chessViewP2 = await chessStartedP;
  assert.equal(chessViewP2.myRole, 2);

  // Verify omitting or passing null callback to game:action never crashes server
  c3.emit("game:action", { type: "syncState", state: { turn: "b" } });
  c4.emit("game:action", { type: "p2Action", action: { kind: "pull" } }, null);
  await new Promise((res) => setTimeout(res, 120));
});

test("Site presence visitor counter increments and decrements accurately", async (t) => {
  if (!server.listening) {
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  }
  const url = "http://127.0.0.1:" + server.address().port;

  const p1 = ioClient(url, { transports: ["websocket"] });
  const p2 = ioClient(url, { transports: ["websocket"] });
  t.after(() => {
    p1.disconnect();
    p2.disconnect();
  });

  await Promise.all([
    new Promise((res) => p1.on("connect", res)),
    new Promise((res) => p2.on("connect", res)),
  ]);

  const count1P = new Promise((res) => {
    p1.once("presence:count", (n) => res(n));
  });
  p1.emit("presence:join");
  const c1Val = await count1P;
  assert.ok(c1Val >= 1);

  const count2P = new Promise((res) => {
    p1.once("presence:count", (n) => res(n));
  });
  p2.emit("presence:join");
  const c2Val = await count2P;
  assert.equal(c2Val, c1Val + 1);

  const afterLeaveP = new Promise((res) => {
    p1.once("presence:count", (n) => res(n));
  });
  p2.disconnect();
  const cAfter = await afterLeaveP;
  assert.equal(cAfter, c1Val);
});
