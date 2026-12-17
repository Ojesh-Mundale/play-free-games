import { CHUNK_SIZE, WORLD_SEED, WATER_LEVEL } from "./constants";

export function hash2D(ix, iz, salt = 0) {
  let h = (ix * 374761393 + iz * 668265263 + WORLD_SEED + salt * 1442695041) | 0;
  h = ((h ^ (h >> 13)) * 1274126177) | 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function smoothstep(t) {
  return t * t * (3 - 2 * t);
}

export function valueNoise2D(x, z, salt = 0) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = smoothstep(x - ix);
  const fz = smoothstep(z - iz);
  const a = hash2D(ix, iz, salt);
  const b = hash2D(ix + 1, iz, salt);
  const c = hash2D(ix, iz + 1, salt);
  const d = hash2D(ix + 1, iz + 1, salt);
  const top = a + (b - a) * fx;
  const bot = c + (d - c) * fx;
  return top + (bot - top) * fz;
}

export function fbm2D(x, z, octaves = 3, salt = 0) {
  let val = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    val += valueNoise2D(x * freq, z * freq, salt + i * 31) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2.02;
  }
  return val / norm;
}

export function riverCenterX(z) {
  return 175 + Math.sin(z * 0.016) * 18;
}

export function isOnRoad(x, z) {
  // Primary city & highway cross-grid roads
  if (Math.abs(x) < 6.5 && z < 192 && z > -180) return true;
  if (Math.abs(z) < 6.5 && x > -180 && x < 290) return true;
  if (Math.abs(z + 64) < 5.5 && Math.abs(x) < 130) return true; // Market road
  if (Math.abs(x - 120) < 6.5 && Math.abs(z) < 195) return true; // Highway corridor
  if (Math.abs(x + 60) < 5 && z > -120 && z < 120) return true;
  if (Math.abs(z - 80) < 5 && x > -160 && x < 130) return true;
  return false;
}

export function isOnRailway(z) {
  return Math.abs(z + 136) < 3.6;
}

export function getDistrictAt(x, z) {
  const rx = riverCenterX(z);
  if (Math.abs(x - rx) < 14) return "River";
  if (z > 192) return "Sunehri Beach";
  if (z < -170 && x < 55) return "Mountains & Secret Cave";
  if (Math.abs(z + 136) < 14) return "Railway Junction";
  if (x > rx + 14) return "Surajpur Village & Farms";
  if (Math.abs(x - 120) < 20) return "Express Highway";
  if (z < -40 && z > -92 && Math.abs(x) < 88) return "Bazaar Chowk Market";
  if (x < -105 && z > 45) return "Construction Site";
  if (x < -40 && z > -5 && z < 55) return "Lotus Park";
  if (Math.abs(x) < 95 && Math.abs(z) < 110) return "Mohalla Neighbourhood";
  return "Outskirts Forest";
}

export function getTerrainHeight(x, z) {
  // River channel carving around x = riverCenterX(z)
  const rx = riverCenterX(z);
  const distRiver = Math.abs(x - rx);

  // Beach & ocean slope in the far south (z > 186)
  if (z > 186) {
    const t = Math.min(1, (z - 186) / 68);
    const waveSlope = -t * 3.2 + (fbm2D(x * 0.02, z * 0.02, 2, 7) - 0.5) * 0.4;
    if (distRiver < 16) return Math.min(waveSlope, -1.7);
    return waveSlope;
  }

  // Northern mountain range (z < -165)
  let baseH = 0;
  if (z < -165) {
    const mt = Math.min(1, (-165 - z) / 110);
    const ridge = fbm2D(x * 0.015, z * 0.015, 3, 19);
    baseH = mt * (3.5 + ridge * 17);
    // Keep Secret Cave approach & entrance flat around (-92, -228)
    const dCave = Math.hypot(x + 92, z + 215);
    if (dCave < 26) {
      const flatten = smoothstep(Math.max(0, (dCave - 10) / 16));
      baseH = 1.6 + (baseH - 1.6) * flatten;
    }
  } else {
    // Gentle outer countryside undulations outside town core
    const distTown = Math.max(0, Math.hypot(x, z) - 95);
    const roll = (fbm2D(x * 0.014, z * 0.014, 2, 5) - 0.45) * 3.2;
    baseH = Math.min(1, distTown / 90) * Math.max(0, roll);
  }

  // Flatten main roads, railway, and town core
  if (isOnRoad(x, z) || isOnRailway(z) || (Math.abs(x) < 92 && Math.abs(z) < 92)) {
    baseH *= 0.05;
  }

  // Riverbed carve
  if (distRiver < 16) {
    const bank = smoothstep(Math.max(0, (distRiver - 7) / 9));
    const bedDepth = -2.1;
    baseH = bedDepth + (baseH - bedDepth) * bank;
  }

  return baseH;
}

export function getSurfaceHeight(x, z) {
  let h = getTerrainHeight(x, z);
  // River bridge decks at z=0 and z=-64
  const rx = riverCenterX(z);
  if (Math.abs(x - rx) < 18 && (Math.abs(z) < 6.5 || Math.abs(z + 64) < 5.5)) {
    h = Math.max(h, 1.35);
  }
  // Flyover deck along x = 120, z in [-54, 54]
  if (Math.abs(x - 120) < 5.8 && Math.abs(z) < 54) {
    const absZ = Math.abs(z);
    const deckH = absZ < 24 ? 5.2 : 5.2 * (1 - (absZ - 24) / 30);
    h = Math.max(h, deckH);
  }
  return h;
}

export function isWaterAt(x, z) {
  return getTerrainHeight(x, z) < WATER_LEVEL && getSurfaceHeight(x, z) < WATER_LEVEL + 0.1;
}

export function chunkKey(cx, cz) {
  return `${cx},${cz}`;
}

export function worldToChunk(x, z) {
  return [Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE)];
}
