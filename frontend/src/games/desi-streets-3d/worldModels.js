import * as THREE from "three";
import {
  VEHICLES,
  CHARACTER_OUTFITS,
  SKIN_TONES,
} from "./constants";
import { getAwningTexture, getWindowWallTexture } from "./textures";

const matCache = new Map();
export function stdMat(color, opts = {}) {
  const key = `${color}-${opts.roughness ?? 0.78}-${opts.metalness ?? 0.05}-${opts.emissive ?? 0}`;
  if (matCache.has(key)) return matCache.get(key);
  const m = new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.78,
    metalness: opts.metalness ?? 0.05,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
  });
  matCache.set(key, m);
  return m;
}

export function buildIndianBuilding({
  width = 8,
  depth = 8,
  floors = 2,
  wallColor = "#fde68a",
  trimColor = "#ea580c",
  hasBalcony = true,
  hasWaterTank = true,
  hasLadder = false,
  enterable = false,
  signText = "",
} = {}) {
  const group = new THREE.Group();
  const floorH = 3.2;
  const totalH = floors * floorH;
  const wallTex = getWindowWallTexture(wallColor);
  const wallMat = new THREE.MeshStandardMaterial({
    map: wallTex,
    roughness: 0.8,
  });
  const trimMat = stdMat(trimColor, { roughness: 0.65 });

  if (enterable) {
    // Open-front shop/house shell with interior floor & back/side walls so player can walk inside!
    const back = new THREE.Mesh(new THREE.BoxGeometry(width, totalH, 0.45), wallMat);
    back.position.set(0, totalH / 2, -depth / 2 + 0.22);
    back.castShadow = true;
    back.receiveShadow = true;
    group.add(back);

    const leftW = new THREE.Mesh(new THREE.BoxGeometry(0.45, totalH, depth), wallMat);
    leftW.position.set(-width / 2 + 0.22, totalH / 2, 0);
    leftW.castShadow = true;
    leftW.receiveShadow = true;
    group.add(leftW);

    const rightW = new THREE.Mesh(new THREE.BoxGeometry(0.45, totalH, depth), wallMat);
    rightW.position.set(width / 2 - 0.22, totalH / 2, 0);
    rightW.castShadow = true;
    rightW.receiveShadow = true;
    group.add(rightW);

    // Front lintel above wide doorway
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(width, Math.max(1.2, totalH - 2.7), 0.5), wallMat);
    lintel.position.set(0, totalH - Math.max(1.2, totalH - 2.7) / 2, depth / 2 - 0.25);
    lintel.castShadow = true;
    group.add(lintel);

    const floorSlab = new THREE.Mesh(new THREE.BoxGeometry(width, 0.25, depth), stdMat("#fef3c7"));
    floorSlab.position.set(0, 0.12, 0);
    floorSlab.receiveShadow = true;
    group.add(floorSlab);

    const counter = new THREE.Mesh(new THREE.BoxGeometry(width * 0.55, 1.0, 1.1), trimMat);
    counter.position.set(0, 0.6, -depth / 2 + 1.6);
    counter.castShadow = true;
    group.add(counter);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(width + 0.6, 0.4, depth + 0.6), trimMat);
    roof.position.set(0, totalH + 0.2, 0);
    roof.castShadow = true;
    roof.receiveShadow = true;
    group.add(roof);
  } else {
    const body = new THREE.Mesh(new THREE.BoxGeometry(width, totalH, depth), wallMat);
    body.position.y = totalH / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Door & Entrance overhang
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.3, 0.2), stdMat("#78350f"));
    door.position.set(0, 1.15, depth / 2 + 0.05);
    group.add(door);

    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 0.2, 1.2),
      new THREE.MeshStandardMaterial({ map: getAwningTexture(trimColor, "#fffdf6"), roughness: 0.7 }),
    );
    awning.position.set(0, 2.55, depth / 2 + 0.6);
    awning.rotation.x = 0.22;
    awning.castShadow = true;
    group.add(awning);

    // Parapet & Rooftop deck
    const roof = new THREE.Mesh(new THREE.BoxGeometry(width + 0.4, 0.35, depth + 0.4), stdMat("#e2e8f0"));
    roof.position.y = totalH + 0.17;
    roof.receiveShadow = true;
    group.add(roof);

    const parapetMat = trimMat;
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(width + 0.4, 0.65, 0.25), parapetMat);
    p1.position.set(0, totalH + 0.55, depth / 2 + 0.08);
    const p2 = p1.clone();
    p2.position.z = -depth / 2 - 0.08;
    const p3 = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.65, depth + 0.4), parapetMat);
    p3.position.set(-width / 2 - 0.08, totalH + 0.55, 0);
    const p4 = p3.clone();
    p4.position.x = width / 2 + 0.08;
    group.add(p1, p2, p3, p4);
  }

  // Indian Balconies on upper floors
  if (hasBalcony && floors >= 2) {
    for (let f = 1; f < floors; f++) {
      const by = f * floorH + 0.1;
      const slab = new THREE.Mesh(new THREE.BoxGeometry(width * 0.68, 0.2, 1.35), stdMat("#f8fafc"));
      slab.position.set(0, by, depth / 2 + 0.65);
      slab.castShadow = true;
      group.add(slab);

      const rail = new THREE.Mesh(new THREE.BoxGeometry(width * 0.68, 0.72, 0.12), trimMat);
      rail.position.set(0, by + 0.45, depth / 2 + 1.25);
      group.add(rail);
    }
  }

  // Classic rooftop water tank (Sintex style)
  if (hasWaterTank) {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 1.3, 12), stdMat("#111827"));
    tank.position.set(width * 0.22, totalH + 0.95, -depth * 0.2);
    tank.castShadow = true;
    group.add(tank);
  }

  // Climbable side ladder to reach the rooftop
  if (hasLadder) {
    const ladderX = width / 2 + 0.28;
    const railMat = stdMat("#475569", { metalness: 0.4 });
    const lRail = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, totalH + 0.8, 6), railMat);
    lRail.position.set(ladderX, (totalH + 0.8) / 2, -0.45);
    const rRail = lRail.clone();
    rRail.position.z = 0.45;
    group.add(lRail, rRail);
    for (let ry = 0.6; ry <= totalH + 0.4; ry += 0.55) {
      const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.95, 6), railMat);
      rung.rotation.x = Math.PI / 2;
      rung.position.set(ladderX, ry, 0);
      group.add(rung);
    }
  }

  if (signText) {
    const board = new THREE.Mesh(new THREE.BoxGeometry(width * 0.72, 0.85, 0.22), stdMat("#1e293b"));
    board.position.set(0, 3.3, depth / 2 + 0.25);
    group.add(board);
    const glow = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.64, 0.55, 0.06),
      stdMat("#facc15", { emissive: "#f59e0b", emissiveIntensity: 0.35 }),
    );
    glow.position.set(0, 3.3, depth / 2 + 0.36);
    group.add(glow);
  }

  return { group, totalH };
}

export function buildMarketStall(c1 = "#ec4899", c2 = "#fef3c7") {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.0, 2.0), stdMat("#b45309"));
  base.position.y = 0.5;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  const postMat = stdMat("#78350f");
  for (const px of [-1.6, 1.6]) {
    for (const pz of [-0.85, 0.85]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.5, 6), postMat);
      post.position.set(px, 1.75, pz);
      g.add(post);
    }
  }

  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(4.1, 0.16, 2.6),
    new THREE.MeshStandardMaterial({ map: getAwningTexture(c1, c2), roughness: 0.75 }),
  );
  roof.position.set(0, 3.0, 0.1);
  roof.rotation.x = 0.16;
  roof.castShadow = true;
  g.add(roof);

  // Colorful fruit/spice crates
  const crateColors = ["#ef4444", "#facc15", "#22c55e", "#f97316"];
  for (let i = 0; i < 4; i++) {
    const crate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.24, 0.34, 8),
      stdMat(crateColors[i]),
    );
    crate.position.set(-1.1 + i * 0.74, 1.17, 0.35);
    g.add(crate);
  }
  return g;
}

export function buildPetrolPump() {
  const g = new THREE.Group();
  const pad = new THREE.Mesh(new THREE.BoxGeometry(12, 0.2, 9), stdMat("#cbd5e1"));
  pad.position.y = 0.1;
  pad.receiveShadow = true;
  g.add(pad);

  const pillarMat = stdMat("#f8fafc");
  for (const px of [-4.2, 4.2]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.35, 4.2, 8), pillarMat);
    p.position.set(px, 2.2, 0);
    p.castShadow = true;
    g.add(p);
  }

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(12.5, 0.7, 8.5), stdMat("#ef4444"));
  canopy.position.y = 4.55;
  canopy.castShadow = true;
  g.add(canopy);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.24, 8.6), stdMat("#facc15"));
  stripe.position.y = 4.25;
  g.add(stripe);

  for (const dx of [-2.0, 2.0]) {
    const pump = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.65, 0.7), stdMat("#2563eb"));
    pump.position.set(dx, 1.0, 0);
    pump.castShadow = true;
    g.add(pump);
    const screen = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.45, 0.74), stdMat("#bbf7d0", { emissive: "#22c55e", emissiveIntensity: 0.3 }));
    screen.position.set(dx, 1.35, 0);
    g.add(screen);
  }
  return g;
}

export function buildRailwayStation() {
  const g = new THREE.Group();
  const platform = new THREE.Mesh(new THREE.BoxGeometry(28, 0.9, 6.5), stdMat("#e2e8f0"));
  platform.position.set(0, 0.45, 0);
  platform.receiveShadow = true;
  platform.castShadow = true;
  g.add(platform);

  const edgeLine = new THREE.Mesh(new THREE.BoxGeometry(28, 0.06, 0.35), stdMat("#facc15"));
  edgeLine.position.set(0, 0.92, 3.0);
  g.add(edgeLine);

  for (const px of [-10, 0, 10]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 3.6, 8), stdMat("#0284c7"));
    col.position.set(px, 2.6, -1.2);
    g.add(col);
  }
  const shade = new THREE.Mesh(new THREE.BoxGeometry(26, 0.25, 5.2), stdMat("#0369a1"));
  shade.position.set(0, 4.4, -0.5);
  shade.castShadow = true;
  g.add(shade);

  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(5.5, 1.0, 0.25), stdMat("#facc15"));
  signBoard.position.set(0, 3.4, 1.8);
  g.add(signBoard);
  return g;
}

export function buildTrainMesh() {
  const g = new THREE.Group();
  // Locomotive + 2 coaches
  const loco = new THREE.Mesh(new THREE.BoxGeometry(11, 3.2, 3.1), stdMat("#2563eb"));
  loco.position.set(0, 2.0, 0);
  loco.castShadow = true;
  g.add(loco);

  const band = new THREE.Mesh(new THREE.BoxGeometry(11.1, 0.55, 3.16), stdMat("#facc15"));
  band.position.set(0, 1.8, 0);
  g.add(band);

  const nose = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.2, 2.8), stdMat("#ef4444"));
  nose.position.set(5.8, 1.5, 0);
  g.add(nose);

  const headLight = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.35, 0.2, 10),
    stdMat("#fef08a", { emissive: "#facc15", emissiveIntensity: 0.9 }),
  );
  headLight.rotation.z = Math.PI / 2;
  headLight.position.set(6.5, 2.1, 0);
  g.add(headLight);

  for (const cx of [-13, -26]) {
    const coach = new THREE.Mesh(new THREE.BoxGeometry(11.5, 3.0, 3.0), stdMat("#0284c7"));
    coach.position.set(cx, 1.9, 0);
    coach.castShadow = true;
    g.add(coach);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.45, 3.05), stdMat("#f8fafc"));
    stripe.position.set(cx, 2.2, 0);
    g.add(stripe);
  }
  return g;
}

export function buildVillageHut() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.3, 2.6, 10), stdMat("#fef3c7"));
  base.position.y = 1.3;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.0, 2.2, 10), stdMat("#c2410c"));
  roof.position.y = 3.55;
  roof.castShadow = true;
  g.add(roof);

  const door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.9, 0.3), stdMat("#78350f"));
  door.position.set(0, 0.95, 3.1);
  g.add(door);
  return g;
}

export function buildConstructionSite() {
  const g = new THREE.Group();
  // Yellow tower crane
  const mast = new THREE.Mesh(new THREE.BoxGeometry(1.1, 16, 1.1), stdMat("#eab308"));
  mast.position.set(0, 8, 0);
  mast.castShadow = true;
  g.add(mast);

  const jib = new THREE.Mesh(new THREE.BoxGeometry(15, 0.9, 0.9), stdMat("#facc15"));
  jib.position.set(4.5, 16.2, 0);
  jib.castShadow = true;
  g.add(jib);

  const counter = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.6, 1.6), stdMat("#475569"));
  counter.position.set(-2.8, 16.1, 0);
  g.add(counter);

  // Ramp & half-built concrete frame
  const slab = new THREE.Mesh(new THREE.BoxGeometry(9, 0.4, 9), stdMat("#94a3b8"));
  slab.position.set(8, 0.2, 5);
  slab.receiveShadow = true;
  g.add(slab);

  for (const px of [4.2, 11.8]) {
    for (const pz of [1.2, 8.8]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.65, 5.5, 0.65), stdMat("#64748b"));
      col.position.set(px, 2.9, pz);
      col.castShadow = true;
      g.add(col);
    }
  }
  const upperDeck = new THREE.Mesh(new THREE.BoxGeometry(9, 0.4, 9), stdMat("#cbd5e1"));
  upperDeck.position.set(8, 5.6, 5);
  g.add(upperDeck);

  // Orange safety cones
  for (let i = 0; i < 4; i++) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.65, 8), stdMat("#f97316"));
    cone.position.set(-4 + i * 2.5, 0.32, 9);
    g.add(cone);
  }
  return g;
}

export function buildSecretCave() {
  const g = new THREE.Group();
  const rockMat = stdMat("#57534e", { roughness: 0.92 });
  // Arch rocks
  const leftRock = new THREE.Mesh(new THREE.DodecahedronGeometry(4.2, 1), rockMat);
  leftRock.position.set(-4.2, 2.4, 0);
  leftRock.castShadow = true;
  const rightRock = new THREE.Mesh(new THREE.DodecahedronGeometry(4.2, 1), rockMat);
  rightRock.position.set(4.2, 2.4, 0);
  rightRock.castShadow = true;
  const topRock = new THREE.Mesh(new THREE.DodecahedronGeometry(5.2, 1), rockMat);
  topRock.position.set(0, 5.6, -1.5);
  topRock.scale.set(1.3, 0.8, 1.2);
  topRock.castShadow = true;
  const backWall = new THREE.Mesh(new THREE.DodecahedronGeometry(6.0, 1), rockMat);
  backWall.position.set(0, 3.2, -9.5);
  g.add(leftRock, rightRock, topRock, backWall);

  // Glowing crystals inside cave
  const crystalMat = stdMat("#c084fc", { emissive: "#a855f7", emissiveIntensity: 0.85, roughness: 0.25 });
  for (const [cx, cz, h] of [[-2.2, -4.5, 1.9], [2.4, -5.2, 2.2], [0.2, -6.5, 2.6]]) {
    const crys = new THREE.Mesh(new THREE.OctahedronGeometry(0.65, 0), crystalMat);
    crys.scale.set(0.7, h, 0.7);
    crys.position.set(cx, h * 0.5, cz);
    g.add(crys);
  }
  return g;
}

export function buildVehicleMesh(type, colorOverride) {
  const cfg = VEHICLES[type] || VEHICLES.car;
  const mainCol = colorOverride || cfg.defaultColor;
  const accentCol = cfg.accentColor;
  const mainMat = stdMat(mainCol, { roughness: 0.45, metalness: 0.15 });
  const accentMat = stdMat(accentCol, { roughness: 0.5 });
  const glassMat = stdMat("#bae6fd", { roughness: 0.15, metalness: 0.25 });
  const darkMat = stdMat("#1e293b", { roughness: 0.8 });
  const tireMat = stdMat("#111827", { roughness: 0.85 });
  const rimMat = stdMat("#e2e8f0", { metalness: 0.4 });

  const group = new THREE.Group();
  const wheels = [];

  const addWheel = (x, y, z, r = 0.36, w = 0.24) => {
    const wg = new THREE.Group();
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 14), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.52, r * 0.52, w + 0.03, 10), rimMat);
    rim.rotation.z = Math.PI / 2;
    wg.add(tire, rim);
    wg.position.set(x, y, z);
    group.add(wg);
    wheels.push(wg);
    return wg;
  };

  if (type === "auto") {
    const lower = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.75, 2.35), accentMat);
    lower.position.set(0, 0.65, 0);
    lower.castShadow = true;
    const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.65, 0.9, 8), accentMat);
    nose.position.set(0, 0.75, 1.05);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.85, 1.85), mainMat);
    canopy.position.set(0, 1.5, -0.15);
    canopy.castShadow = true;
    const wind = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.62, 0.1), glassMat);
    wind.position.set(0, 1.4, 0.8);
    group.add(lower, nose, canopy, wind);
    addWheel(0, 0.3, 1.05, 0.3, 0.2);
    addWheel(-0.76, 0.3, -0.82, 0.3, 0.2);
    addWheel(0.76, 0.3, -0.82, 0.3, 0.2);
  } else if (type === "scooter" || type === "motorcycle" || type === "bicycle") {
    const isBike = type === "bicycle";
    const r = isBike ? 0.38 : 0.34;
    const w = isBike ? 0.1 : 0.2;
    addWheel(0, r, 0.78, r, w);
    addWheel(0, r, -0.78, r, w);
    if (isBike) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.5, 1.25), mainMat);
      frame.position.set(0, 0.68, 0);
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.08, 0.08), accentMat);
      handle.position.set(0, 1.12, 0.58);
      const basket = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.26, 0.3), stdMat("#d97706"));
      basket.position.set(0, 0.92, 0.74);
      group.add(frame, handle, basket);
    } else if (type === "scooter") {
      const deck = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.22, 1.3), mainMat);
      deck.position.set(0, 0.42, -0.1);
      const shield = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.8, 0.28), mainMat);
      shield.position.set(0, 0.85, 0.56);
      shield.rotation.x = -0.22;
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.72), darkMat);
      seat.position.set(0, 0.8, -0.35);
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.1, 0.14), accentMat);
      handle.position.set(0, 1.22, 0.48);
      group.add(deck, shield, seat, handle);
    } else {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.46, 1.35), mainMat);
      body.position.set(0, 0.68, -0.05);
      const tank = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 0.52), accentMat);
      tank.position.set(0, 0.96, 0.25);
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.08, 0.12), accentMat);
      handle.position.set(0, 1.12, 0.58);
      group.add(body, tank, handle);
    }
  } else if (type === "tractor") {
    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, 1.7), mainMat);
    hood.position.set(0, 1.0, 0.6);
    hood.castShadow = true;
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.95, 8), darkMat);
    exhaust.position.set(0.35, 1.75, 1.05);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.2, 1.3), accentMat);
    cabin.position.set(0, 1.45, -0.65);
    group.add(hood, exhaust, cabin);
    addWheel(-0.75, 0.38, 1.05, 0.38, 0.28);
    addWheel(0.75, 0.38, 1.05, 0.38, 0.28);
    addWheel(-0.88, 0.68, -0.75, 0.68, 0.42);
    addWheel(0.88, 0.68, -0.75, 0.68, 0.42);
  } else if (type === "bus" || type === "truck") {
    const isBus = type === "bus";
    if (isBus) {
      const body = new THREE.Mesh(new THREE.BoxGeometry(2.35, 2.35, 6.2), mainMat);
      body.position.set(0, 1.65, 0);
      body.castShadow = true;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.38, 6.24), accentMat);
      stripe.position.set(0, 1.25, 0);
      const wind = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.95, 0.12), glassMat);
      wind.position.set(0, 2.15, 3.08);
      const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.72, 4.9), glassMat);
      sideGlass.position.set(0, 2.15, -0.2);
      group.add(body, stripe, wind, sideGlass);
    } else {
      const cab = new THREE.Mesh(new THREE.BoxGeometry(2.25, 2.0, 2.0), mainMat);
      cab.position.set(0, 1.5, 1.85);
      cab.castShadow = true;
      const wind = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.8, 0.12), glassMat);
      wind.position.set(0, 1.9, 2.84);
      const cargo = new THREE.Mesh(new THREE.BoxGeometry(2.38, 2.25, 4.0), accentMat);
      cargo.position.set(0, 1.68, -1.15);
      cargo.castShadow = true;
      group.add(cab, wind, cargo);
    }
    addWheel(-1.12, 0.48, 2.05, 0.48, 0.36);
    addWheel(1.12, 0.48, 2.05, 0.48, 0.36);
    addWheel(-1.12, 0.48, -1.85, 0.48, 0.36);
    addWheel(1.12, 0.48, -1.85, 0.48, 0.36);
  } else {
    // Car or SUV
    const isSuv = type === "suv";
    const w = isSuv ? 2.05 : 1.85;
    const l = isSuv ? 4.35 : 3.9;
    const h = isSuv ? 0.85 : 0.68;
    const base = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), mainMat);
    base.position.set(0, 0.68, 0);
    base.castShadow = true;
    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.86, isSuv ? 0.82 : 0.68, l * 0.56),
      isSuv ? mainMat : accentMat,
    );
    cabin.position.set(0, isSuv ? 1.45 : 1.3, -0.18);
    cabin.castShadow = true;
    const glass = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.88, isSuv ? 0.56 : 0.48, l * 0.48),
      glassMat,
    );
    glass.position.set(0, isSuv ? 1.45 : 1.3, -0.16);
    group.add(base, cabin, glass);
    if (isSuv) {
      const spare = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.22, 12), tireMat);
      spare.rotation.x = Math.PI / 2;
      spare.position.set(0, 1.0, -l / 2 - 0.12);
      group.add(spare);
    }
    const wr = isSuv ? 0.44 : 0.36;
    addWheel(-w / 2 + 0.05, wr, l * 0.31, wr, 0.28);
    addWheel(w / 2 - 0.05, wr, l * 0.31, wr, 0.28);
    addWheel(-w / 2 + 0.05, wr, -l * 0.31, wr, 0.28);
    addWheel(w / 2 - 0.05, wr, -l * 0.31, wr, 0.28);
  }

  // Headlight bulbs + volumetric light beams
  const bulbMat = new THREE.MeshStandardMaterial({
    color: "#fef08a",
    emissive: "#fde047",
    emissiveIntensity: 0.4,
  });
  const frontZ = type === "bus" || type === "truck" ? 3.05 : type === "car" || type === "suv" ? 1.95 : 0.95;
  const spreadX = type === "scooter" || type === "motorcycle" || type === "bicycle" ? 0 : 0.55;
  const hlLeft = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), bulbMat);
  hlLeft.position.set(-spreadX, 0.88, frontZ);
  group.add(hlLeft);

  let hlRight = null;
  if (spreadX > 0) {
    hlRight = hlLeft.clone();
    hlRight.position.x = spreadX;
    group.add(hlRight);
  }

  const beamMat = new THREE.MeshBasicMaterial({
    color: "#fef9c3",
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
  });
  const beam = new THREE.Mesh(new THREE.ConeGeometry(1.4, 6.5, 10, 1, true), beamMat);
  beam.rotation.x = -Math.PI / 2;
  beam.position.set(0, 0.78, frontZ + 3.2);
  beam.visible = false;
  group.add(beam);

  return { group, wheels, bulbMat, beam };
}

export function buildCharacterMesh({ outfit = "kurta-saffron", headgear = "hair", skinTone = SKIN_TONES[1] } = {}) {
  const out = CHARACTER_OUTFITS.find((o) => o.id === outfit) || CHARACTER_OUTFITS[0];
  const group = new THREE.Group();

  const skinMat = stdMat(skinTone, { roughness: 0.7 });
  const shirtMat = stdMat(out.shirt, { roughness: 0.72 });
  const pantsMat = stdMat(out.pants, { roughness: 0.8 });
  const darkMat = stdMat("#1e293b");

  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.27, 0.42, 4, 8), shirtMat);
  torso.position.y = 1.08;
  torso.castShadow = true;
  bodyPivot.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 12, 10), skinMat);
  head.position.y = 1.62;
  head.castShadow = true;
  bodyPivot.add(head);

  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), darkMat);
  eyeL.position.set(-0.08, 1.64, 0.2);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.08;
  bodyPivot.add(eyeL, eyeR);

  // Headgear
  if (headgear === "turban") {
    const pagdi = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.09, 8, 14), stdMat("#f97316"));
    pagdi.rotation.x = Math.PI / 2;
    pagdi.position.y = 1.76;
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), stdMat("#ea580c"));
    crown.position.y = 1.79;
    bodyPivot.add(pagdi, crown);
  } else if (headgear === "cap") {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), stdMat("#2563eb"));
    cap.position.y = 1.65;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.22), stdMat("#1d4ed8"));
    visor.position.set(0, 1.68, 0.22);
    bodyPivot.add(cap, visor);
  } else if (headgear === "helmet") {
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.27, 12, 10), stdMat("#eab308"));
    helm.position.y = 1.65;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.14), stdMat("#0f172a"));
    visor.position.set(0, 1.63, 0.2);
    bodyPivot.add(helm, visor);
  } else {
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58), darkMat);
    hair.position.y = 1.65;
    bodyPivot.add(hair);
  }

  // Pivoted arms & legs
  const armL = new THREE.Group();
  armL.position.set(-0.34, 1.3, 0);
  const armLMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.36, 4, 6), shirtMat);
  armLMesh.position.y = -0.22;
  armLMesh.castShadow = true;
  armL.add(armLMesh);

  const armR = new THREE.Group();
  armR.position.set(0.34, 1.3, 0);
  const armRMesh = armLMesh.clone();
  armR.add(armRMesh);

  const legL = new THREE.Group();
  legL.position.set(-0.13, 0.72, 0);
  const legLMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.42, 4, 6), pantsMat);
  legLMesh.position.y = -0.32;
  legLMesh.castShadow = true;
  legL.add(legLMesh);

  const legR = new THREE.Group();
  legR.position.set(0.13, 0.72, 0);
  const legRMesh = legLMesh.clone();
  legR.add(legRMesh);

  bodyPivot.add(armL, armR, legL, legR);

  return { group, bodyPivot, armL, armR, legL, legR };
}

export function animateCharacter(charObj, mode, time, speedRatio = 0) {
  const { bodyPivot, armL, armR, legL, legR } = charObj;
  if (mode === "sit") {
    bodyPivot.position.y = -0.36;
    legL.rotation.x = -Math.PI / 2.2;
    legR.rotation.x = -Math.PI / 2.2;
    armL.rotation.x = -0.75;
    armR.rotation.x = -0.75;
    return;
  }
  bodyPivot.position.y = 0;
  if (mode === "swim") {
    bodyPivot.rotation.x = 0.85;
    const sw = Math.sin(time * 7);
    armL.rotation.x = -1.6 + sw * 0.8;
    armR.rotation.x = -1.6 - sw * 0.8;
    legL.rotation.x = sw * 0.5;
    legR.rotation.x = -sw * 0.5;
    return;
  }
  bodyPivot.rotation.x = 0;
  if (mode === "climb") {
    const cl = Math.sin(time * 9);
    armL.rotation.x = -2.2 + cl * 0.6;
    armR.rotation.x = -2.2 - cl * 0.6;
    legL.rotation.x = -cl * 0.55;
    legR.rotation.x = cl * 0.55;
    return;
  }
  if (mode === "jump") {
    armL.rotation.x = -2.1;
    armR.rotation.x = -2.1;
    legL.rotation.x = 0.4;
    legR.rotation.x = -0.45;
    return;
  }
  if (speedRatio > 0.05) {
    const freq = mode === "run" ? 13 : 8.5;
    const amp = mode === "run" ? 0.95 : 0.62;
    const s = Math.sin(time * freq) * amp * Math.min(1, speedRatio);
    legL.rotation.x = s;
    legR.rotation.x = -s;
    armL.rotation.x = -s * 0.85;
    armR.rotation.x = s * 0.85;
    bodyPivot.position.y = Math.abs(Math.cos(time * freq)) * 0.06;
  } else {
    const idle = Math.sin(time * 2.2) * 0.05;
    legL.rotation.x = 0;
    legR.rotation.x = 0;
    armL.rotation.x = idle;
    armR.rotation.x = -idle;
  }
}

export function buildAnimalMesh(kind) {
  const g = new THREE.Group();
  if (kind === "cow") {
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.45, 0.95, 4, 8), stdMat("#f8fafc"));
    body.rotation.x = Math.PI / 2;
    body.position.y = 0.9;
    body.castShadow = true;
    const spot = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), stdMat("#475569"));
    spot.position.set(0.2, 1.05, 0.1);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.56), stdMat("#f8fafc"));
    head.position.set(0, 1.05, 0.85);
    const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.25, 6), stdMat("#fde68a"));
    hornL.position.set(-0.2, 1.32, 0.82);
    hornL.rotation.z = 0.4;
    const hornR = hornL.clone();
    hornR.position.x = 0.2;
    hornR.rotation.z = -0.4;
    g.add(body, spot, head, hornL, hornR);
    for (const lx of [-0.25, 0.25]) {
      for (const lz of [-0.45, 0.45]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.72, 6), stdMat("#e2e8f0"));
        leg.position.set(lx, 0.36, lz);
        g.add(leg);
      }
    }
  } else if (kind === "dog") {
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.5, 4, 8), stdMat("#d97706"));
    body.rotation.x = Math.PI / 2;
    body.position.y = 0.46;
    body.castShadow = true;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), stdMat("#b45309"));
    head.position.set(0, 0.62, 0.42);
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.03, 0.32, 6), stdMat("#b45309"));
    tail.position.set(0, 0.62, -0.44);
    tail.rotation.x = -0.7;
    g.add(body, head, tail);
    for (const lx of [-0.14, 0.14]) {
      for (const lz of [-0.22, 0.22]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.38, 6), stdMat("#d97706"));
        leg.position.set(lx, 0.19, lz);
        g.add(leg);
      }
    }
  } else {
    // Bird
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.46, 6), stdMat("#f8fafc"));
    body.rotation.x = Math.PI / 2;
    const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.04, 0.22), stdMat("#e2e8f0"));
    wingL.position.set(-0.28, 0, 0);
    const wingR = wingL.clone();
    wingR.position.x = 0.28;
    g.add(body, wingL, wingR);
  }
  return g;
}

export function disposeMaterialCache() {
  for (const m of matCache.values()) {
    m.dispose();
  }
  matCache.clear();
}
