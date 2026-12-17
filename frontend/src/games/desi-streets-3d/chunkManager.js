import * as THREE from "three";
import { CHUNK_SIZE, WATER_LEVEL } from "./constants";
import {
  chunkKey,
  getTerrainHeight,
  hash2D,
  isOnRailway,
  isOnRoad,
  mulberry32,
  riverCenterX,
} from "./math";
import {
  buildConstructionSite,
  buildIndianBuilding,
  buildMarketStall,
  buildPetrolPump,
  buildRailwayStation,
  buildSecretCave,
  buildVillageHut,
  stdMat,
} from "./worldModels";
import { getAsphaltTexture, getCropFieldTexture } from "./textures";

const WALL_COLORS = ["#fde68a", "#fed7aa", "#fbcfe8", "#bae6fd", "#bbf7d0", "#ddd6fe"];
const TRIM_COLORS = ["#ea580c", "#db2777", "#0284c7", "#16a34a", "#7c3aed", "#dc2626"];

export function createChunkManager(scene, physics) {
  const loadedChunks = new Map();
  const ladders = []; // { x, z, minY, maxY }
  const collectibles = []; // { id, kind, x, y, z, value, mesh, collected }
  const landmarkBuilt = new Set();

  // Shared geometries for instancing
  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.34, 2.2, 6);
  const canopyGeo = new THREE.DodecahedronGeometry(1.45, 0);
  const palmTrunkGeo = new THREE.CylinderGeometry(0.18, 0.28, 4.4, 6);
  const palmCrownGeo = new THREE.ConeGeometry(1.8, 0.9, 7);
  const rockGeo = new THREE.DodecahedronGeometry(0.9, 0);
  const coinGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.12, 12);
  coinGeo.rotateX(Math.PI / 2);

  const trunkMat = stdMat("#78350f");
  const canopyMat = stdMat("#22c55e");
  const palmMat = stdMat("#16a34a");
  const rockMat = stdMat("#78716c", { roughness: 0.9 });
  const coinMat = stdMat("#facc15", { emissive: "#eab308", emissiveIntensity: 0.45, metalness: 0.3 });
  const treasureMat = stdMat("#a855f7", { emissive: "#c084fc", emissiveIntensity: 0.7, metalness: 0.2 });

  function addStaticSolid(cKey, group, x, y, z, hx, hy, hz) {
    physics.addStaticBox(cKey, x, y, z, hx, hy, hz);
  }

  function addCollectible(cKey, id, kind, x, y, z, value, collectedSet, chunkGroup) {
    if (collectedSet.has(id)) return;
    const mesh = new THREE.Mesh(
      kind === "treasure" ? new THREE.OctahedronGeometry(0.68, 0) : coinGeo,
      kind === "treasure" ? treasureMat : coinMat,
    );
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    chunkGroup.add(mesh);
    collectibles.push({
      id,
      chunkKey: cKey,
      kind,
      x,
      y,
      z,
      value,
      mesh,
      collected: false,
    });
  }

  function buildTerrainMesh(cx, cz) {
    const segs = 20;
    const geo = new THREE.PlaneGeometry(CHUNK_SIZE, CHUNK_SIZE, segs, segs);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const startX = cx * CHUNK_SIZE;
    const startZ = cz * CHUNK_SIZE;
    const c = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i);
      const lz = pos.getZ(i);
      const wx = startX + CHUNK_SIZE / 2 + lx;
      const wz = startZ + CHUNK_SIZE / 2 + lz;
      const h = getTerrainHeight(wx, wz);
      pos.setY(i, h);

      const rx = riverCenterX(wz);
      const dRiv = Math.abs(wx - rx);
      if (wz > 186 || dRiv < 12.5) {
        c.set(h < WATER_LEVEL ? "#d6b37c" : "#fde68a"); // Sand & riverbed
      } else if (wz < -175 && h > 4.5) {
        c.set(h > 11 ? "#94a3b8" : "#4d7c0f"); // Mountain slate & forest
      } else if (wx > 205 && Math.abs(wz) > 15) {
        c.set("#84cc16"); // Countryside farmland
      } else {
        c.set("#4ade80"); // Vibrant cartoon grass
      }
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.0,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(startX + CHUNK_SIZE / 2, 0, startZ + CHUNK_SIZE / 2);
    mesh.receiveShadow = true;
    return mesh;
  }

  function buildRoadStripsForChunk(cx, cz, group) {
    const startX = cx * CHUNK_SIZE;
    const startZ = cz * CHUNK_SIZE;
    const centerX = startX + CHUNK_SIZE / 2;
    const centerZ = startZ + CHUNK_SIZE / 2;
    const roadMat = new THREE.MeshStandardMaterial({ map: getAsphaltTexture(), roughness: 0.85 });

    // North-south road x=0
    if (startX <= 6 && startX + CHUNK_SIZE >= -6 && centerZ < 192 && centerZ > -185) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.08, CHUNK_SIZE), roadMat);
      strip.position.set(0, 0.05, centerZ);
      strip.receiveShadow = true;
      group.add(strip);
    }
    // East-west road z=0
    if (startZ <= 6 && startZ + CHUNK_SIZE >= -6 && centerX > -185 && centerX < 290) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(CHUNK_SIZE, 0.08, 11.5), roadMat);
      strip.position.set(centerX, 0.06, 0);
      strip.receiveShadow = true;
      group.add(strip);
    }
    // Market road z=-64
    if (startZ <= -58 && startZ + CHUNK_SIZE >= -70 && Math.abs(centerX) < 140) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(CHUNK_SIZE, 0.08, 10), roadMat);
      strip.position.set(centerX, 0.06, -64);
      strip.receiveShadow = true;
      group.add(strip);
    }
    // Highway x=120
    if (startX <= 126 && startX + CHUNK_SIZE >= 114 && Math.abs(centerZ) < 195) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(12, 0.08, CHUNK_SIZE), roadMat);
      strip.position.set(120, 0.06, centerZ);
      strip.receiveShadow = true;
      group.add(strip);
    }
    // Railway track z=-136
    if (startZ <= -130 && startZ + CHUNK_SIZE >= -142) {
      const bed = new THREE.Mesh(new THREE.BoxGeometry(CHUNK_SIZE, 0.16, 5.2), stdMat("#78716c"));
      bed.position.set(centerX, 0.08, -136);
      const rail1 = new THREE.Mesh(new THREE.BoxGeometry(CHUNK_SIZE, 0.14, 0.18), stdMat("#cbd5e1", { metalness: 0.6 }));
      rail1.position.set(centerX, 0.22, -137.1);
      const rail2 = rail1.clone();
      rail2.position.z = -134.9;
      group.add(bed, rail1, rail2);
    }
  }

  function populateSpecialLandmarks(cx, cz, cKey, group, collectedSet) {
    const startX = cx * CHUNK_SIZE;
    const endX = startX + CHUNK_SIZE;
    const startZ = cz * CHUNK_SIZE;
    const endZ = startZ + CHUNK_SIZE;
    const inChunk = (x, z) => x >= startX && x < endX && z >= startZ && z < endZ;

    // 1. Indian Residential Neighbourhood around (0, 12)
    const houses = [
      { id: "h1", x: -16, z: 16, f: 2, w: 8, d: 8, wc: "#fde68a", tc: "#ea580c", lad: true, ent: false },
      { id: "h2", x: 16, z: 16, f: 2, w: 8.5, d: 8, wc: "#bae6fd", tc: "#0284c7", lad: true, ent: false },
      { id: "h3", x: -16, z: 36, f: 3, w: 9, d: 8, wc: "#fbcfe8", tc: "#db2777", lad: true, ent: true },
      { id: "h4", x: 16, z: 36, f: 2, w: 8, d: 8, wc: "#bbf7d0", tc: "#16a34a", lad: false, ent: false },
      { id: "h5", x: -16, z: -22, f: 2, w: 8.5, d: 8, wc: "#fed7aa", tc: "#dc2626", lad: true, ent: false },
    ];
    for (const h of houses) {
      if (!inChunk(h.x, h.z)) continue;
      const { group: bg, totalH } = buildIndianBuilding({
        width: h.w,
        depth: h.d,
        floors: h.f,
        wallColor: h.wc,
        trimColor: h.tc,
        hasBalcony: true,
        hasWaterTank: true,
        hasLadder: h.lad,
        enterable: h.ent,
      });
      bg.position.set(h.x, 0, h.z);
      if (h.x > 0) bg.rotation.y = -Math.PI / 2;
      else bg.rotation.y = Math.PI / 2;
      group.add(bg);
      if (h.ent) {
        // Leave front doorway open, collide back & side walls + roof
        addStaticSolid(cKey, group, h.x, totalH + 0.2, h.z, h.w / 2, 0.25, h.d / 2);
      } else {
        addStaticSolid(cKey, group, h.x, totalH / 2, h.z, h.w / 2, totalH / 2, h.d / 2);
      }
      if (h.lad) {
        const lx = h.x + (h.x > 0 ? 0 : h.w / 2 + 0.35);
        const lz = h.z + (h.x > 0 ? -(h.w / 2 + 0.35) : 0);
        ladders.push({ chunkKey: cKey, x: lx, z: lz, minY: 0, maxY: totalH + 0.5 });
        addCollectible(cKey, `roof-coin-${h.id}`, "coin", h.x, totalH + 1.1, h.z, 50, collectedSet, group);
      }
    }

    // 2. Colourful Market Street along z = -64
    if (inChunk(0, -64)) {
      for (const sx of [-28, -14, 14, 28]) {
        const stall = buildMarketStall(sx % 28 === 0 ? "#ec4899" : "#f97316", "#fef3c7");
        stall.position.set(sx, 0, -72);
        group.add(stall);
        addStaticSolid(cKey, group, sx, 0.5, -72, 1.8, 0.5, 1.0);
        addCollectible(cKey, `mkt-coin-${sx}`, "coin", sx, 1.3, -69, 25, collectedSet, group);
      }
    }

    // 3. Spice Dhaba Restaurant (52, -24) — enterable!
    if (inChunk(52, -24)) {
      const { group: rest, totalH } = buildIndianBuilding({
        width: 11,
        depth: 9,
        floors: 1,
        wallColor: "#fef08a",
        trimColor: "#ea580c",
        hasBalcony: false,
        hasWaterTank: true,
        enterable: true,
        signText: "SPICE DHABA",
      });
      rest.position.set(52, 0, -24);
      group.add(rest);
      addStaticSolid(cKey, group, 52, totalH + 0.2, -24, 5.5, 0.25, 4.5);
      addCollectible(cKey, "dhaba-coin", "coin", 52, 1.3, -17, 30, collectedSet, group);
    }

    // 4. Petrol Pump (76, 26)
    if (inChunk(76, 26)) {
      const pump = buildPetrolPump();
      pump.position.set(76, 0, 26);
      group.add(pump);
      addStaticSolid(cKey, group, 76, 2.3, 26, 2.2, 1.0, 0.6);
    }

    // 5. Shopping Mall (-94, -24)
    if (inChunk(-94, -24)) {
      const { group: mall, totalH } = buildIndianBuilding({
        width: 18,
        depth: 14,
        floors: 3,
        wallColor: "#e0f2fe",
        trimColor: "#4f46e5",
        hasBalcony: true,
        hasWaterTank: true,
        hasLadder: true,
        enterable: true,
        signText: "METRO MALL",
      });
      mall.position.set(-94, 0, -24);
      group.add(mall);
      addStaticSolid(cKey, group, -94, totalH + 0.2, -24, 9, 0.3, 7);
      ladders.push({ chunkKey: cKey, x: -94 + 9.35, z: -24, minY: 0, maxY: totalH + 0.6 });
      addCollectible(cKey, "mall-treasure", "treasure", -94, totalH + 1.2, -24, 250, collectedSet, group);
    }

    // 6. Lotus Park (-58, 22)
    if (inChunk(-58, 22)) {
      const fountain = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 4.0, 0.8, 16), stdMat("#cbd5e1"));
      fountain.position.set(-58, 0.4, 22);
      const water = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.1, 0.86, 16), stdMat("#38bdf8"));
      water.position.set(-58, 0.43, 22);
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2.2, 10), stdMat("#f472b6"));
      spire.position.set(-58, 1.5, 22);
      group.add(fountain, water, spire);
      addStaticSolid(cKey, group, -58, 0.6, 22, 3.5, 0.6, 3.5);
      addCollectible(cKey, "park-coin", "coin", -52, 1.1, 22, 25, collectedSet, group);
    }

    // 7. Express Flyover at x = 120, z in [-54..54]
    if (inChunk(120, 0) && !landmarkBuilt.has("flyover")) {
      landmarkBuilt.add("flyover");
      const deckMat = stdMat("#475569");
      const deck = new THREE.Mesh(new THREE.BoxGeometry(11, 0.6, 48), deckMat);
      deck.position.set(120, 5.0, 0);
      deck.castShadow = true;
      deck.receiveShadow = true;
      const rampN = new THREE.Mesh(new THREE.BoxGeometry(11, 0.6, 30.5), deckMat);
      rampN.position.set(120, 2.55, -39);
      rampN.rotation.x = 0.171;
      const rampS = rampN.clone();
      rampS.position.z = 39;
      rampS.rotation.x = -0.171;
      group.add(deck, rampN, rampS);
      for (const pz of [-20, 0, 20]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 5.0, 10), stdMat("#94a3b8"));
        col.position.set(120, 2.5, pz);
        group.add(col);
      }
      addCollectible(cKey, "flyover-coin", "coin", 120, 6.2, 0, 75, collectedSet, group);
    }

    // 8. Railway Station (0, -136)
    if (inChunk(0, -136)) {
      const st = buildRailwayStation();
      st.position.set(0, 0, -142);
      group.add(st);
      addStaticSolid(cKey, group, 0, 0.45, -142, 14, 0.45, 3.2);
      addCollectible(cKey, "station-coin", "coin", 0, 1.8, -142, 40, collectedSet, group);
    }

    // 9. Ganga River Bridge (175, 0) & Market Bridge (175, -64)
    for (const bz of [0, -64]) {
      if (inChunk(175, bz)) {
        const bridge = new THREE.Mesh(new THREE.BoxGeometry(36, 0.6, 11), stdMat("#94a3b8"));
        bridge.position.set(175, 1.1, bz);
        bridge.castShadow = true;
        bridge.receiveShadow = true;
        const rail1 = new THREE.Mesh(new THREE.BoxGeometry(36, 0.9, 0.35), stdMat("#f97316"));
        rail1.position.set(175, 1.85, bz - 5.3);
        const rail2 = rail1.clone();
        rail2.position.z = bz + 5.3;
        group.add(bridge, rail1, rail2);
      }
    }

    // 10. Village Area & Agricultural Fields (240..280, -30..40)
    if (inChunk(256, 18)) {
      for (const [vx, vz] of [[246, 16], [268, 22], [255, 34]]) {
        const hut = buildVillageHut();
        hut.position.set(vx, 0, vz);
        group.add(hut);
        addStaticSolid(cKey, group, vx, 1.4, vz, 3.0, 1.4, 3.0);
      }
      const fieldMat = new THREE.MeshStandardMaterial({ map: getCropFieldTexture(), roughness: 0.9 });
      const field = new THREE.Mesh(new THREE.BoxGeometry(32, 0.14, 24), fieldMat);
      field.position.set(256, 0.08, -24);
      field.receiveShadow = true;
      group.add(field);
      addCollectible(cKey, "village-treasure", "treasure", 256, 1.2, -24, 200, collectedSet, group);
    }

    // 11. Construction Site (-138, 82)
    if (inChunk(-138, 82)) {
      const site = buildConstructionSite();
      site.position.set(-138, 0, 82);
      group.add(site);
      addStaticSolid(cKey, group, -138, 2.5, 82, 0.8, 2.5, 0.8);
      addCollectible(cKey, "site-coin", "coin", -130, 1.2, 87, 60, collectedSet, group);
    }

    // 12. Secret Cave (-92, -228)
    if (inChunk(-92, -228)) {
      const baseH = getTerrainHeight(-92, -220);
      const cave = buildSecretCave();
      cave.position.set(-92, baseH, -226);
      group.add(cave);
      addCollectible(cKey, "cave-treasure", "treasure", -92, baseH + 1.4, -231, 350, collectedSet, group);
    }

    // 13. Sunehri Beach Treasure (16, 218)
    if (inChunk(16, 218)) {
      const bh = getTerrainHeight(16, 206);
      addCollectible(cKey, "beach-treasure", "treasure", 16, Math.max(0.6, bh + 0.9), 206, 250, collectedSet, group);
    }
  }

  function loadChunk(cx, cz, graphicsPreset, collectedSet) {
    const key = chunkKey(cx, cz);
    if (loadedChunks.has(key)) return;

    const group = new THREE.Group();
    const startX = cx * CHUNK_SIZE;
    const startZ = cz * CHUNK_SIZE;

    // Terrain & Physics heightfield
    const terrain = buildTerrainMesh(cx, cz);
    group.add(terrain);
    physics.addStaticHeightfield(key, cx, cz, CHUNK_SIZE, 16);

    // Roads & Railway
    buildRoadStripsForChunk(cx, cz, group);

    // Landmarks
    populateSpecialLandmarks(cx, cz, key, group, collectedSet);

    // Seeded Instanced Trees, Palms, Rocks & Procedural Outer Buildings
    const rng = mulberry32(Math.floor(hash2D(cx, cz, 99) * 1e9));
    const maxTrees = Math.round(18 * graphicsPreset.foliageDensity);
    const treeMatrices = [];
    const palmMatrices = [];
    const rockMatrices = [];
    const dummy = new THREE.Object3D();

    for (let i = 0; i < maxTrees; i++) {
      const wx = startX + 4 + rng() * (CHUNK_SIZE - 8);
      const wz = startZ + 4 + rng() * (CHUNK_SIZE - 8);
      if (isOnRoad(wx, wz) || isOnRailway(wz)) continue;
      if (Math.abs(wx) < 34 && Math.abs(wz) < 48) continue; // Keep spawn neighbourhood clear
      const h = getTerrainHeight(wx, wz);
      if (h < WATER_LEVEL + 0.15) continue;

      const scale = 0.8 + rng() * 0.65;
      dummy.position.set(wx, h, wz);
      dummy.rotation.y = rng() * Math.PI * 2;
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      if (wz > 180) palmMatrices.push(dummy.matrix.clone());
      else treeMatrices.push(dummy.matrix.clone());
    }

    // Occasional procedural houses outside inner core
    if (Math.hypot(cx, cz) >= 2 && Math.abs(startZ) < 175 && Math.abs(startX - riverCenterX(startZ)) > 30) {
      const hx = startX + 20 + rng() * 40;
      const hz = startZ + 20 + rng() * 40;
      if (!isOnRoad(hx, hz) && !isOnRailway(hz) && getTerrainHeight(hx, hz) > 0) {
        const wIdx = Math.floor(rng() * WALL_COLORS.length);
        const { group: bg, totalH } = buildIndianBuilding({
          width: 7.5,
          depth: 7.5,
          floors: rng() > 0.5 ? 2 : 1,
          wallColor: WALL_COLORS[wIdx],
          trimColor: TRIM_COLORS[wIdx],
          hasBalcony: true,
          hasWaterTank: true,
        });
        const gy = getTerrainHeight(hx, hz);
        bg.position.set(hx, gy, hz);
        group.add(bg);
        addStaticSolid(key, group, hx, gy + totalH / 2, hz, 3.75, totalH / 2, 3.75);
        addCollectible(key, `proc-coin-${cx}-${cz}`, "coin", hx, gy + 1.1, hz + 5.5, 25, collectedSet, group);
      }
    }

    // Mountain / forest rocks
    if (startZ < -140) {
      for (let i = 0; i < 10; i++) {
        const wx = startX + rng() * CHUNK_SIZE;
        const wz = startZ + rng() * CHUNK_SIZE;
        const h = getTerrainHeight(wx, wz);
        dummy.position.set(wx, h + 0.3, wz);
        dummy.rotation.set(rng(), rng(), rng());
        dummy.scale.setScalar(0.7 + rng() * 1.6);
        dummy.updateMatrix();
        rockMatrices.push(dummy.matrix.clone());
      }
    }

    if (treeMatrices.length) {
      const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeMatrices.length);
      const canopies = new THREE.InstancedMesh(canopyGeo, canopyMat, treeMatrices.length);
      trunks.castShadow = true;
      canopies.castShadow = true;
      treeMatrices.forEach((m, idx) => {
        const tm = m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 1.1, 0));
        const cm = m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 2.7, 0));
        trunks.setMatrixAt(idx, tm);
        canopies.setMatrixAt(idx, cm);
      });
      group.add(trunks, canopies);
    }

    if (palmMatrices.length) {
      const ptrunks = new THREE.InstancedMesh(palmTrunkGeo, trunkMat, palmMatrices.length);
      const pcrowns = new THREE.InstancedMesh(palmCrownGeo, palmMat, palmMatrices.length);
      ptrunks.castShadow = true;
      pcrowns.castShadow = true;
      palmMatrices.forEach((m, idx) => {
        const tm = m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 2.2, 0));
        const cm = m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 4.5, 0));
        ptrunks.setMatrixAt(idx, tm);
        pcrowns.setMatrixAt(idx, cm);
      });
      group.add(ptrunks, pcrowns);
    }

    if (rockMatrices.length) {
      const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockMatrices.length);
      rockMatrices.forEach((m, idx) => rocks.setMatrixAt(idx, m));
      group.add(rocks);
    }

    scene.add(group);
    loadedChunks.set(key, group);
  }

  function unloadChunk(key) {
    const group = loadedChunks.get(key);
    if (!group) return;
    scene.remove(group);
    group.traverse((obj) => {
      if (obj.isMesh && obj.geometry && obj.geometry.type === "PlaneGeometry") {
        obj.geometry.dispose();
        obj.material?.dispose();
      }
    });
    physics.unloadChunkColliders(key);
    loadedChunks.delete(key);
    for (let i = ladders.length - 1; i >= 0; i--) {
      if (ladders[i].chunkKey === key) ladders.splice(i, 1);
    }
    for (let i = collectibles.length - 1; i >= 0; i--) {
      if (collectibles[i].chunkKey === key) collectibles.splice(i, 1);
    }
  }

  function update(px, pz, graphicsPreset, collectedSet) {
    const pcx = Math.floor(px / CHUNK_SIZE);
    const pcz = Math.floor(pz / CHUNK_SIZE);
    const rad = graphicsPreset.chunkRadius;
    const needed = new Set();

    for (let dx = -rad; dx <= rad; dx++) {
      for (let dz = -rad; dz <= rad; dz++) {
        const k = chunkKey(pcx + dx, pcz + dz);
        needed.add(k);
        if (!loadedChunks.has(k)) {
          loadChunk(pcx + dx, pcz + dz, graphicsPreset, collectedSet);
        }
      }
    }

    for (const k of loadedChunks.keys()) {
      if (!needed.has(k)) unloadChunk(k);
    }
  }

  function reloadAll(px, pz, graphicsPreset, collectedSet) {
    for (const k of [...loadedChunks.keys()]) unloadChunk(k);
    update(px, pz, graphicsPreset, collectedSet);
  }

  return {
    update,
    reloadAll,
    ladders,
    collectibles,
    getLoadedCount: () => loadedChunks.size,
  };
}
