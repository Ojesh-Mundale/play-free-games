import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
process.env.DATA_DIR = mkdtempSync(join(tmpdir(), "playfree-"));
const { server } = await import("./server.js");
test("Frontend and isolated player profiles", async (t) => {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => {
    server.close();
    if (process.platform !== "win32")
      rmSync(process.env.DATA_DIR, { recursive: true });
  });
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
  const p = { fav: [0, 3, 34], rec: [12, 25], best: { 12: 99, 34: 45 } };
  assert.equal((await api(p)).status, 200);
  assert.deepEqual(await (await api()).json(), p);
  assert.equal(await (await api(undefined, "b")).json(), null);
  assert.equal((await api({ ...p, fav: [35] })).status, 400);
  assert.equal((await api(undefined, "z")).status, 401);
  await api({ ...p, best: { 12: 10, 34: 12 } });
  assert.deepEqual(await (await api()).json(), p);
});
