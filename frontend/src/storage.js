export const prefs = { fav: [], rec: [], best: {} };
let token,
  ready = false,
  dirty = false,
  writing = false;
try {
  Object.assign(prefs, JSON.parse(localStorage.playfree || "{}"));
  token = localStorage.playerKey ||= Array.from(
    crypto.getRandomValues(new Uint8Array(32)),
    (n) => n.toString(16).padStart(2, "0"),
  ).join("");
  dirty = localStorage.pending === "1";
} catch {}
const headers = {
  Authorization: "Bearer " + token,
  "Content-Type": "application/json",
};
const apiBase = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");
const endpoint = `${apiBase}/api/profile`;
export async function connect(refresh, status) {
  if (!token) return status("Session only");
  try {
    const res = await fetch(endpoint, {
      headers,
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) throw Error();
    const remote = await res.json();
    if (remote && !dirty) {
      prefs.rec.splice(0, prefs.rec.length, ...remote.rec);
      prefs.fav.splice(0, prefs.fav.length, ...remote.fav);
      prefs.best = remote.best;
      localStorage.playfree = JSON.stringify(prefs);
      refresh();
    }
    ready = true;
    if (dirty || (!remote && (prefs.rec.length || prefs.fav.length)))
      return sync(status);
    status("Connected");
  } catch {
    ready = true;
    status("Local only");
  }
}
export async function sync(status) {
  try {
    localStorage.playfree = JSON.stringify(prefs);
    localStorage.pending = "1";
  } catch {
    return status("Session only");
  }
  dirty = true;
  if (!ready || writing || !token) return;
  writing = true;
  try {
    while (dirty) {
      dirty = false;
      const { fav, rec, best } = prefs;
      const res = await fetch(endpoint, {
        method: "PUT",
        headers,
        body: JSON.stringify({ fav, rec, best }),
        keepalive: true,
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) throw Error();
    }
    localStorage.pending = "0";
    status("Saved");
  } catch {
    dirty = true;
    status("Local only");
  } finally {
    writing = false;
  }
}
