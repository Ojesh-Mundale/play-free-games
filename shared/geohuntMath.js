export const EARTH_RADIUS_KM = 6371;
export const ROUNDS_PER_MATCH = 5;
export const MAX_ROUND_SCORE = 5000;
export const MAX_MATCH_SCORE = ROUNDS_PER_MATCH * MAX_ROUND_SCORE;
export const DEFAULT_ROUND_SECONDS = 60;
export const TIMED_ROUND_SECONDS = 30;

export function haversineDistanceKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function haversineDistanceMeters(lat1, lng1, lat2, lng2) {
  return haversineDistanceKm(lat1, lng1, lat2, lng2) * 1000;
}

export function formatDistance(meters) {
  if (!Number.isFinite(meters)) return "—";
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(2)} km`;
}

export function calculateRoundScore(
  distanceMeters,
  { mode = "solo", timeLeftSeconds = 0, maxTimeSeconds = DEFAULT_ROUND_SECONDS, localityCorrect = false } = {},
) {
  if (mode === "locality") {
    if (!localityCorrect) return 0;
    const ratio = maxTimeSeconds > 0 ? Math.max(0, Math.min(1, timeLeftSeconds / maxTimeSeconds)) : 0;
    return Math.min(MAX_ROUND_SCORE, 4000 + Math.round(1000 * ratio));
  }
  if (!Number.isFinite(distanceMeters) || distanceMeters < 0) return 0;
  if (distanceMeters <= 25) return MAX_ROUND_SCORE;
  let score = Math.round(MAX_ROUND_SCORE * Math.exp(-distanceMeters / 5500));
  if (mode === "timed" && distanceMeters <= 5000 && maxTimeSeconds > 0) {
    const speedRatio = Math.max(0, Math.min(1, timeLeftSeconds / maxTimeSeconds));
    score = Math.min(MAX_ROUND_SCORE, score + Math.round(250 * speedRatio));
  }
  return Math.max(0, Math.min(MAX_ROUND_SCORE, score));
}

export function getTodayIST(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

function hashSeed(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function filterLocationsByCity(locations, cityScope = "both") {
  if (cityScope === "mumbai") return locations.filter((l) => l.city === "mumbai");
  if (cityScope === "navi-mumbai") return locations.filter((l) => l.city === "navi-mumbai");
  return locations;
}

export function pickMatchLocations(
  locations,
  { cityScope = "both", count = ROUNDS_PER_MATCH, seed = null, excludeIds = [] } = {},
) {
  const excluded = new Set(excludeIds);
  const pool = filterLocationsByCity(locations, cityScope).filter((l) => !excluded.has(l.id));
  const copy = [...pool];
  const rng = seed ? mulberry32(hashSeed(String(seed))) : Math.random;
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  const chosen = [];
  const seenIds = new Set();
  for (const item of copy) {
    if (seenIds.has(item.id)) continue;
    seenIds.add(item.id);
    chosen.push(item);
    if (chosen.length >= count) break;
  }
  return chosen;
}

export function buildLocalityOptions(targetLocation, locations, optionCount = 4) {
  const sameScope = locations.filter((l) =>
    targetLocation.city ? l.city === targetLocation.city : true,
  );
  const uniqueLocalities = [...new Set(sameScope.map((l) => l.locality))].filter(
    (loc) => loc !== targetLocation.locality,
  );
  for (let i = uniqueLocalities.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [uniqueLocalities[i], uniqueLocalities[j]] = [uniqueLocalities[j], uniqueLocalities[i]];
  }
  const options = [targetLocation.locality, ...uniqueLocalities.slice(0, optionCount - 1)];
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  return options;
}

export function getScoreRank(totalScore) {
  if (totalScore >= 23500) return { title: "Mumbai Legend", badge: "🏆", color: "#ffda57" };
  if (totalScore >= 20000) return { title: "Local Line Pro", badge: "🚆", color: "#a1edcf" };
  if (totalScore >= 15000) return { title: "Street Navigator", badge: "🧭", color: "#82bfff" };
  if (totalScore >= 10000) return { title: "City Explorer", badge: "🗺️", color: "#d4c0ff" };
  return { title: "Weekend Sightseer", badge: "🚕", color: "#ffc5a8" };
}

export function scoreEmojiBar(score) {
  if (score >= 4500) return "🟩";
  if (score >= 3000) return "🟨";
  if (score >= 1500) return "🟧";
  return "🟥";
}
