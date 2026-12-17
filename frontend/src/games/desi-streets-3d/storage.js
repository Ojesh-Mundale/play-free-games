const STORAGE_KEY = "playfree_desi_streets_3d_v1";

export function defaultSaveState() {
  return {
    rupees: 250,
    playerPos: [0, 1.8, 12],
    playerYaw: Math.PI,
    unlockedVehicles: ["auto", "scooter", "bicycle", "car"],
    vehicleColors: {},
    outfit: "kurta-saffron",
    headgear: "hair",
    skinTone: "#e0a370",
    discoveredPlaces: ["neighborhood"],
    collectedIds: [],
    photosTaken: 0,
    missionsDone: 0,
    graphics: "medium",
    timeOfDay: 10.5, // 24h clock
  };
}

export function loadDesiSave() {
  const def = defaultSaveState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return def;
    const parsed = JSON.parse(raw);
    return {
      ...def,
      ...parsed,
      unlockedVehicles: Array.isArray(parsed.unlockedVehicles)
        ? [...new Set([...def.unlockedVehicles, ...parsed.unlockedVehicles])]
        : def.unlockedVehicles,
      discoveredPlaces: Array.isArray(parsed.discoveredPlaces)
        ? parsed.discoveredPlaces
        : def.discoveredPlaces,
      collectedIds: Array.isArray(parsed.collectedIds) ? parsed.collectedIds : [],
    };
  } catch {
    return def;
  }
}

export function writeDesiSave(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {}
}
