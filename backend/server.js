import { createServer } from "node:http";
import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { dirname, extname, join, resolve } from "node:path";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Server as SocketIOServer } from "socket.io";
import { attachGeoHuntSockets } from "./geohuntRooms.js";

const currentFile = fileURLToPath(import.meta.url);
const currentDir = dirname(currentFile);
const root = join(currentDir, "../frontend/dist");
const dir = process.env.DATA_DIR || join(currentDir, "data");
mkdirSync(dir, { recursive: true });
const db = new DatabaseSync(join(dir, "playfree.sqlite"));
const allowedOrigins = new Set([
  "https://play-free.games",
  "https://www.play-free.games",
  "http://localhost:3000",
  "http://localhost:4173",
  "http://localhost:5173",
  "http://127.0.0.1:3000",
  "http://127.0.0.1:4173",
  "http://127.0.0.1:5173",
]);
if (process.env.FRONTEND_ORIGIN) {
  for (const o of process.env.FRONTEND_ORIGIN.split(",")) {
    const trimmed = o.trim();
    if (trimmed) allowedOrigins.add(trimmed);
  }
}

db.exec(
  "CREATE TABLE IF NOT EXISTS profiles (id TEXT PRIMARY KEY, profile TEXT NOT NULL)",
);
const get = db.prepare("SELECT profile FROM profiles WHERE id=?");
const put = db.prepare(
  "INSERT OR REPLACE INTO profiles (id,profile) VALUES (?,?)",
);
const mime = {
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".html": "text/html",
  ".ttf": "font/ttf",
  ".png": "image/png",
};
const GAME_COUNT = 36;
const validID = (n) => Number.isInteger(n) && n >= 0 && n < GAME_COUNT;
const validList = (a) =>
  Array.isArray(a) &&
  a.length <= GAME_COUNT &&
  a.every(validID) &&
  new Set(a).size === a.length;
function valid(p) {
  return (
    p &&
    validList(p.rec) &&
    validList(p.fav) &&
    p.best &&
    typeof p.best === "object" &&
    !Array.isArray(p.best) &&
    Object.entries(p.best).every(
      ([k, v]) =>
        String(+k) === k && validID(+k) && Number.isSafeInteger(v) && v >= 0,
    )
  );
}
export const server = createServer(async (req, res) => {
  function corsHeaders() {
    const origin = req.headers.origin;
    const headers = { Vary: "Origin" };
    if (allowedOrigins.has(origin)) {
      headers["Access-Control-Allow-Origin"] = origin;
      headers["Access-Control-Allow-Methods"] = "GET, PUT, OPTIONS";
      headers["Access-Control-Allow-Headers"] = "Authorization, Content-Type";
    }
    return headers;
  }
  function json(code, data) {
    res.writeHead(code, {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      ...corsHeaders(),
    });
    res.end(JSON.stringify(data));
  }
  try {
    const urlObj = new URL(req.url, "http://127.0.0.1");
    const path = urlObj.pathname;
    if (path.startsWith("/socket.io/")) return;
    if (path.startsWith("/api/") && req.method === "OPTIONS") {
      res.writeHead(204, corsHeaders());
      return res.end();
    }
    if (path === "/api/health") return json(200, { ok: true, geohuntRooms: true });
    if (path === "/api/geohunt/validate" && req.method === "GET") {
      const lat = Number(urlObj.searchParams.get("lat"));
      const lng = Number(urlObj.searchParams.get("lng"));
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
        return json(400, { error: "Invalid coordinates" });
      }
      const serverKey = process.env.GOOGLE_MAPS_SERVER_KEY;
      if (!serverKey || process.env.ENABLE_SV_METADATA !== "true") {
        return json(200, { ok: true, source: "dataset-verified" });
      }
      const metaUrl = `https://maps.googleapis.com/maps/api/streetview/metadata?location=${lat},${lng}&radius=75&key=${encodeURIComponent(serverKey)}`;
      const metaRes = await fetch(metaUrl, { signal: AbortSignal.timeout(4000) });
      const meta = await metaRes.json();
      return json(200, {
        ok: meta.status === "OK",
        status: meta.status,
        source: "streetview-metadata",
      });
    }
    if (path === "/api/profile") {
      const auth = req.headers.authorization || "";
      if (!/^Bearer [a-f0-9]{64}$/.test(auth))
        return json(401, { error: "Missing or invalid profile key" });
      const id = createHash("sha256").update(auth).digest("hex");
      const existing = JSON.parse(get.get(id)?.profile || "null");
      if (req.method === "GET") return json(200, existing);
      if (req.method !== "PUT") return json(405, { error: "Use GET or PUT" });
      if (req.headers["content-type"]?.split(";")[0] !== "application/json")
        return json(415, { error: "Expected JSON" });
      let body = "";
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 8192) return json(413, { error: "Too large" });
      }
      let p;
      try {
        p = JSON.parse(body);
      } catch {
        return json(400, { error: "Invalid JSON" });
      }
      if (!valid(p)) return json(400, { error: "Invalid profile" });
      const { fav, rec, best } = p;
      for (const [k, v] of Object.entries(existing?.best || {}))
        best[k] = Math.max(v, best[k] || 0);
      put.run(id, JSON.stringify({ fav, rec, best }));
      return json(200, { ok: true });
    }
    const file = path === "/" ? "index.html" : path.slice(1);
    if (
      !["GET", "HEAD"].includes(req.method) ||
      !/^([\w.-]+\/)*[\w.-]+\.(html|js|css|svg|ttf|png)$/.test(file)
    )
      return json(404, { error: "Not found" });
    const bytes = await readFile(join(root, file));
    res.writeHead(200, {
      "Content-Type": mime[extname(file)],
      "X-Content-Type-Options": "nosniff",
    });
    res.end(bytes);
  } catch (err) {
    json(err.code === "ENOENT" ? 404 : 500, { error: "Request failed" });
  }
});

export const io = new SocketIOServer(server, {
  cors: {
    origin(origin, callback) {
      if (!origin || allowedOrigins.has(origin)) callback(null, true);
      else callback(new Error("Origin not allowed"));
    },
    methods: ["GET", "POST"],
  },
});
attachGeoHuntSockets(io);

server.on("close", () => {
  try {
    if (db.isOpen) db.close();
  } catch {}
});
if (process.argv[1] && resolve(process.argv[1]) === currentFile)
  server.listen(
    Number(process.env.PORT || 3000),
    "0.0.0.0",
    () => console.log("PlayFree listening on port " + server.address().port),
  );
