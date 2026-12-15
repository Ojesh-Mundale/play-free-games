export const GOOGLE_MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "").trim();
export const ENABLE_MAPS_JS_API = import.meta.env.VITE_ENABLE_MAPS_JS_API === "true";
export const ENABLE_SV_METADATA = import.meta.env.VITE_ENABLE_SV_METADATA === "true";
export const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

export const CITY_SCOPES = [
  {
    id: "mumbai",
    title: "Mumbai",
    tag: "100 verified spots",
    subtitle: "Colaba to Dahisar · Stations, Sea Link, Markets & Lanes",
    color: "#ffda57",
    center: [19.065, 72.865],
    zoom: 12,
    bounds: [
      [18.88, 72.76],
      [19.28, 72.99],
    ],
  },
  {
    id: "navi-mumbai",
    title: "Navi Mumbai",
    tag: "100 verified spots",
    subtitle: "Airoli to Panvel · Palm Beach, Vashi, Kharghar & Ulwe",
    color: "#a1edcf",
    center: [19.052, 73.048],
    zoom: 12,
    bounds: [
      [18.95, 72.97],
      [19.19, 73.16],
    ],
  },
  {
    id: "both",
    title: "Both Cities",
    tag: "200 verified spots",
    subtitle: "Full Mumbai & Navi Mumbai metropolitan street grid",
    color: "#d4c0ff",
    center: [19.055, 72.945],
    zoom: 11,
    bounds: [
      [18.88, 72.76],
      [19.28, 73.16],
    ],
  },
];

export const GAME_MODES = [
  {
    id: "solo",
    title: "Solo Challenge",
    badge: "Classic · 60s",
    description: "5 rounds across your chosen city. Explore 360° Street View and pin the exact spot.",
    color: "#ffda57",
  },
  {
    id: "daily",
    title: "Daily Mumbai",
    badge: "Daily Seed · 60s",
    description: "Same 5 Mumbai streets for every player today. Compare your daily score out of 25,000.",
    color: "#a1edcf",
  },
  {
    id: "multiplayer",
    title: "Private Room",
    badge: "Socket.IO · Live",
    description: "Create a room code & invite link to race friends simultaneously across 5 rounds.",
    color: "#82bfff",
  },
  {
    id: "locality",
    title: "Guess the Locality",
    badge: "Neighbourhood · 60s",
    description: "Spot the neighbourhood fast from 4 choices with speed-boosted scoring up to 5,000/round.",
    color: "#d4c0ff",
  },
  {
    id: "timed",
    title: "Timed Challenge",
    badge: "Blitz · 30s",
    description: "Half the clock! 30 seconds per round with speed bonus for close, rapid pins.",
    color: "#ffc5a8",
  },
];

export const CATEGORY_LABELS = {
  residential: "Residential Street",
  station: "Railway Station Area",
  market: "Market & Bazaar",
  highway: "Highway & Arterial",
  landmark: "Landmark & Heritage",
  bridge: "Bridge & Flyover",
  road: "City Road",
};

export function getCityMeta(cityScope) {
  return CITY_SCOPES.find((c) => c.id === cityScope) || CITY_SCOPES[2];
}

export function buildStreetViewEmbedUrl(location, apiKey = GOOGLE_MAPS_API_KEY) {
  const params = new URLSearchParams({
    key: apiKey,
    location: `${location.lat},${location.lng}`,
    heading: String(location.heading ?? 0),
    pitch: "0",
    fov: "90",
  });
  return `https://www.google.com/maps/embed/v1/streetview?${params.toString()}`;
}

let mapsJsPromise = null;
export function loadGoogleMapsJs(apiKey = GOOGLE_MAPS_API_KEY) {
  if (!ENABLE_MAPS_JS_API || !apiKey) {
    return Promise.reject(new Error("Maps JS API is disabled or key missing"));
  }
  if (window.google?.maps?.Map) return Promise.resolve(window.google.maps);
  if (mapsJsPromise) return mapsJsPromise;

  mapsJsPromise = new Promise((resolve, reject) => {
    const cbName = "__playfreeMapsReady";
    window[cbName] = () => {
      delete window[cbName];
      if (window.google?.maps) resolve(window.google.maps);
      else reject(new Error("Google Maps object unavailable"));
    };
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&callback=${cbName}&loading=async`;
    script.async = true;
    script.defer = true;
    script.onerror = () => {
      mapsJsPromise = null;
      reject(new Error("Failed to load Google Maps JavaScript API"));
    };
    document.head.appendChild(script);
  });

  return mapsJsPromise;
}

export async function validatePanoramaBeforeRound(location) {
  if (!location || !Number.isFinite(location.lat) || !Number.isFinite(location.lng)) {
    return { ok: false, reason: "invalid-coords" };
  }
  // Bounds check for Mumbai & Navi Mumbai
  if (location.lat < 18.85 || location.lat > 19.32 || location.lng < 72.74 || location.lng > 73.18) {
    return { ok: false, reason: "out-of-bounds" };
  }

  // Optional Street View availability check via Maps JS StreetViewService (only when opted in)
  if (ENABLE_MAPS_JS_API && GOOGLE_MAPS_API_KEY) {
    try {
      const maps = await loadGoogleMapsJs();
      const sv = new maps.StreetViewService();
      const ok = await new Promise((resolve) => {
        sv.getPanorama(
          { location: { lat: location.lat, lng: location.lng }, radius: 75, source: maps.StreetViewSource.OUTDOOR },
          (_data, status) => resolve(status === maps.StreetViewStatus.OK),
        );
      });
      return { ok, reason: ok ? "sv-service-ok" : "no-panorama" };
    } catch {
      return { ok: true, reason: "sv-service-fallback" };
    }
  }

  // Optional backend metadata check (only when backend has GOOGLE_MAPS_SERVER_KEY + ENABLE_SV_METADATA=true)
  if (ENABLE_SV_METADATA) {
    try {
      const res = await fetch(
        `${API_BASE}/api/geohunt/validate?lat=${location.lat}&lng=${location.lng}`,
        { signal: AbortSignal.timeout(3500) },
      );
      if (res.ok) {
        const data = await res.json();
        return { ok: Boolean(data.ok), reason: data.source || "metadata" };
      }
    } catch {
      // Single-player must remain independent of backend availability
    }
  }

  return { ok: true, reason: "dataset-verified" };
}
