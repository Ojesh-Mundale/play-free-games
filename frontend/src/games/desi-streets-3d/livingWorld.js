import * as THREE from "three";
import { WEATHER_MODES } from "./constants";
import { getSurfaceHeight } from "./math";
import {
  animateCharacter,
  buildAnimalMesh,
  buildCharacterMesh,
  buildTrainMesh,
  buildVehicleMesh,
  stdMat,
} from "./worldModels";
import { desiAudio } from "./audio";

export function createLivingWorld(scene, sunLight, hemiLight, waterMesh) {
  // 1. Traffic Signals at key junctions
  const signals = [];
  const signalSpots = [
    [7, -7],
    [7, -57],
    [113, -7],
  ];
  for (const [sx, sz] of signalSpots) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 4.2, 6), stdMat("#334155"));
    pole.position.set(sx, 2.1, sz);
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.25, 0.45), stdMat("#0f172a"));
    box.position.set(sx, 4.1, sz);
    const redL = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), new THREE.MeshBasicMaterial({ color: "#ef4444" }));
    redL.position.set(sx, 4.45, sz + 0.24);
    const grnL = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), new THREE.MeshBasicMaterial({ color: "#22c55e" }));
    grnL.position.set(sx, 3.85, sz + 0.24);
    scene.add(pole, box, redL, grnL);
    signals.push({ redL, grnL });
  }

  // 2. Moving Indian Passenger Train on z = -136
  const trainMesh = buildTrainMesh();
  trainMesh.position.set(-160, 0.2, -136);
  scene.add(trainMesh);
  let trainX = -160;

  // 3. AI Traffic Vehicles (can be stopped/hailed and entered by the player)
  let trafficSeq = 1;
  const trafficRoutes = [
    { axis: "z", fixed: 2.6, dir: 1, pos: -42, type: "auto", color: "#facc15" },
    { axis: "z", fixed: -2.6, dir: -1, pos: 38, type: "car", color: "#38bdf8" },
    { axis: "x", fixed: 2.6, dir: 1, pos: -65, type: "bus", color: "#dc2626" },
    { axis: "x", fixed: -64, dir: -1, pos: 72, type: "scooter", color: "#f97316" },
    { axis: "z", fixed: 12, dir: -1, pos: 64, type: "motorcycle", color: "#22c55e" },
    { axis: "x", fixed: -2.6, dir: -1, pos: 54, type: "suv", color: "#8b5cf6" },
  ];
  const trafficList = trafficRoutes.map((r) => {
    const v = buildVehicleMesh(r.type, r.color);
    v.group.rotation.y = r.axis === "z" ? (r.dir > 0 ? 0 : Math.PI) : r.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    scene.add(v.group);
    return {
      id: `traffic-${trafficSeq++}`,
      ...r,
      meshObj: v,
      maxSpeed: r.type === "bus" ? 8.5 : 11,
      curSpeed: r.type === "bus" ? 8.5 : 11,
      stoppedByPlayer: false,
      hailedUntil: 0,
      beepedForStop: false,
      getX() {
        return this.axis === "z" ? this.fixed : this.pos;
      },
      getZ() {
        return this.axis === "z" ? this.pos : this.fixed;
      },
      getYaw() {
        return this.axis === "z" ? (this.dir > 0 ? 0 : Math.PI) : this.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      },
    };
  });

  // 4. Pedestrians & Street Vendors
  const peds = [];
  const pedPresets = [
    { x: -7, z: 12, axis: "z", min: -55, max: 55, shirt: "kurta-mint" },
    { x: 7, z: -20, axis: "z", min: -55, max: 55, shirt: "festive-pink" },
    { x: -20, z: -58, axis: "x", min: -45, max: 45, shirt: "street-jacket" },
    { x: -50, z: 22, axis: "z", min: 6, max: 38, shirt: "rider-gold" },
  ];
  for (const p of pedPresets) {
    const ch = buildCharacterMesh({ outfit: p.shirt, headgear: "hair" });
    scene.add(ch.group);
    peds.push({ ...p, dir: 1, ch, speed: 2.1 });
  }

  // Street vendors standing at market stalls
  for (const vx of [-28, -14, 14, 28]) {
    const vendor = buildCharacterMesh({ outfit: "kurta-saffron", headgear: "turban" });
    vendor.group.position.set(vx, 0, -70.5);
    scene.add(vendor.group);
  }

  // 5. Animals: Cows, Dogs & Birds
  const animals = [];
  for (const [kind, x, z] of [
    ["cow", 242, 8],
    ["cow", -46, 18],
    ["dog", 9, 20],
    ["dog", -14, -56],
  ]) {
    const mesh = buildAnimalMesh(kind);
    mesh.position.set(x, getSurfaceHeight(x, z), z);
    scene.add(mesh);
    animals.push({ kind, mesh, baseX: x, baseZ: z, angle: Math.random() * Math.PI * 2 });
  }

  const birds = [];
  for (let i = 0; i < 8; i++) {
    const b = buildAnimalMesh("bird");
    scene.add(b);
    birds.push({ mesh: b, cx: (i - 4) * 24, cz: (i % 3 - 1) * 32, r: 16 + (i % 3) * 8, speed: 0.45 + i * 0.05 });
  }

  // 6. Clouds
  const clouds = [];
  const cloudGeo = new THREE.SphereGeometry(4.5, 7, 6);
  const cloudMat = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.85 });
  for (let i = 0; i < 18; i++) {
    const cg = new THREE.Group();
    const c1 = new THREE.Mesh(cloudGeo, cloudMat);
    const c2 = new THREE.Mesh(cloudGeo, cloudMat);
    c2.scale.set(0.8, 0.7, 0.8);
    c2.position.set(4.5, -0.5, 1);
    cg.add(c1, c2);
    cg.position.set((i - 9) * 34, 46 + (i % 4) * 5, ((i * 47) % 240) - 120);
    scene.add(cg);
    clouds.push(cg);
  }

  // 7. Rain particle system
  const rainCount = 650;
  const rainGeo = new THREE.BufferGeometry();
  const rainPos = new Float32Array(rainCount * 3);
  for (let i = 0; i < rainCount; i++) {
    rainPos[i * 3] = (Math.random() - 0.5) * 70;
    rainPos[i * 3 + 1] = Math.random() * 26;
    rainPos[i * 3 + 2] = (Math.random() - 0.5) * 70;
  }
  rainGeo.setAttribute("position", new THREE.BufferAttribute(rainPos, 3));
  const rainPoints = new THREE.Points(
    rainGeo,
    new THREE.PointsMaterial({ color: "#bae6fd", size: 0.25, transparent: true, opacity: 0.7 }),
  );
  rainPoints.visible = false;
  scene.add(rainPoints);

  let weatherIndex = 0;
  let weatherTimer = 45;
  let lightningFlash = 0;
  let trafficClock = 0;
  let lastElapsed = 0;

  function setWeather(mode) {
    const idx = WEATHER_MODES.indexOf(mode);
    if (idx >= 0) weatherIndex = idx;
  }

  function hailTraffic(playerPos, radius = 26) {
    let best = null;
    let bestD = radius;
    for (const tv of trafficList) {
      const d = Math.hypot(tv.getX() - playerPos.x, tv.getZ() - playerPos.z);
      if (d < bestD) {
        bestD = d;
        best = tv;
      }
    }
    if (best) {
      best.hailedUntil = lastElapsed + 10;
      desiAudio.horn(best.type === "bus" ? 185 : 340);
      return best;
    }
    return null;
  }

  function claimTrafficVehicle(tv) {
    const idx = trafficList.indexOf(tv);
    if (idx === -1) return null;
    trafficList.splice(idx, 1);
    return {
      id: `v-${tv.id}`,
      type: tv.type,
      x: tv.getX(),
      z: tv.getZ(),
      yaw: tv.getYaw(),
      meshObj: tv.meshObj,
    };
  }

  function update(dt, elapsed, playerPos, timeOfDay, district) {
    lastElapsed = elapsed;
    // Traffic signal cycle (12s green, 8s red)
    trafficClock = (trafficClock + dt) % 20;
    const isRed = trafficClock >= 12;
    for (const s of signals) {
      s.redL.material.color.set(isRed ? "#ef4444" : "#450a0a");
      s.grnL.material.color.set(isRed ? "#052e16" : "#22c55e");
    }

    // Train moving along z = -136
    trainX += 26 * dt;
    if (trainX > 280) trainX = -260;
    trainMesh.position.set(trainX, 0.2, -136);

    // Traffic vehicles (brake smoothly for red signal, player in road, or hail signal)
    for (const tv of trafficList) {
      const vx = tv.getX();
      const vz = tv.getZ();
      const dxP = playerPos.x - vx;
      const dzP = playerPos.z - vz;
      const distP = Math.hypot(dxP, dzP);
      // Forward dot check along traffic axis so vehicles stop cleanly when player steps in front or stands beside them
      const aheadDist = tv.axis === "z" ? dzP * tv.dir : dxP * tv.dir;
      const lateralDist = Math.abs(tv.axis === "z" ? dxP : dzP);
      const blockedByPlayer = distP < 7.5 || (aheadDist > -1.0 && aheadDist < 13.0 && lateralDist < 3.4);
      const hailed = tv.hailedUntil > elapsed;
      const nearSignal = Math.abs(tv.pos) < 18 && isRed;

      const shouldStop = nearSignal || blockedByPlayer || hailed;
      tv.stoppedByPlayer = blockedByPlayer || hailed;

      if (blockedByPlayer && !tv.beepedForStop && tv.curSpeed > 2) {
        tv.beepedForStop = true;
        desiAudio.horn(tv.type === "bus" ? 185 : 320);
      } else if (!blockedByPlayer) {
        tv.beepedForStop = false;
      }

      const targetSpeed = shouldStop ? 0 : tv.maxSpeed;
      const rate = shouldStop ? 26 : 11;
      if (tv.curSpeed < targetSpeed) tv.curSpeed = Math.min(targetSpeed, tv.curSpeed + rate * dt);
      else tv.curSpeed = Math.max(targetSpeed, tv.curSpeed - rate * dt);

      tv.pos += tv.dir * tv.curSpeed * dt;
      if (tv.pos > 160) tv.pos = -160;
      if (tv.pos < -160) tv.pos = 160;

      const x = tv.getX();
      const z = tv.getZ();
      const y = getSurfaceHeight(x, z);
      tv.meshObj.group.position.set(x, y, z);
      for (const w of tv.meshObj.wheels) w.rotation.x += dt * tv.curSpeed * 1.4;
      const isNight = timeOfDay < 6.2 || timeOfDay > 18.5;
      tv.meshObj.beam.visible = isNight;
    }

    // Pedestrians
    for (const p of peds) {
      p.pos = (p.pos ?? (p.axis === "z" ? p.z : p.x)) + p.dir * p.speed * dt;
      if (p.pos > p.max) { p.pos = p.max; p.dir = -1; }
      if (p.pos < p.min) { p.pos = p.min; p.dir = 1; }
      const x = p.axis === "z" ? p.x : p.pos;
      const z = p.axis === "z" ? p.pos : p.z;
      p.ch.group.position.set(x, getSurfaceHeight(x, z), z);
      p.ch.group.rotation.y = p.axis === "z" ? (p.dir > 0 ? 0 : Math.PI) : p.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      animateCharacter(p.ch, "walk", elapsed, 1);
    }

    // Animals
    for (const a of animals) {
      a.angle += dt * (a.kind === "dog" ? 0.55 : 0.25);
      const rad = a.kind === "dog" ? 6 : 4;
      const nx = a.baseX + Math.cos(a.angle) * rad;
      const nz = a.baseZ + Math.sin(a.angle) * rad;
      a.mesh.position.set(nx, getSurfaceHeight(nx, nz), nz);
      a.mesh.rotation.y = -a.angle;
    }
    for (const b of birds) {
      const ang = elapsed * b.speed;
      b.mesh.position.set(
        b.cx + Math.cos(ang) * b.r,
        16 + Math.sin(ang * 2) * 1.5,
        b.cz + Math.sin(ang) * b.r,
      );
      b.mesh.rotation.y = -ang;
    }

    // Clouds & Water shimmer
    for (const c of clouds) {
      c.position.x += dt * 1.4;
      if (c.position.x > 300) c.position.x = -300;
    }
    if (waterMesh) {
      waterMesh.position.y = -0.35 + Math.sin(elapsed * 2.1) * 0.06;
    }

    // Weather cycle
    weatherTimer -= dt;
    if (weatherTimer <= 0) {
      weatherTimer = 50;
      weatherIndex = (weatherIndex + 1) % WEATHER_MODES.length;
    }
    const weather = WEATHER_MODES[weatherIndex];
    const inRain = weather === "rain" || weather === "thunderstorm";
    rainPoints.visible = inRain;
    if (inRain) {
      rainPoints.position.set(playerPos.x, 0, playerPos.z);
      const arr = rainGeo.attributes.position.array;
      for (let i = 0; i < rainCount; i++) {
        arr[i * 3 + 1] -= 28 * dt;
        if (arr[i * 3 + 1] < 0) arr[i * 3 + 1] = 25;
      }
      rainGeo.attributes.position.needsUpdate = true;
    }

    if (weather === "thunderstorm" && Math.random() < dt * 0.16) {
      lightningFlash = 1.0;
      desiAudio.thunder();
    }
    lightningFlash = Math.max(0, lightningFlash - dt * 3.5);

    // Day/Night & Sunrise/Sunset lighting
    const angle = ((timeOfDay - 6) / 24) * Math.PI * 2;
    const sunElev = Math.sin(angle);
    sunLight.position.set(Math.cos(angle) * 75, Math.max(12, sunElev * 80 + 18), 35);

    const skyColor = new THREE.Color();
    if (timeOfDay >= 5.5 && timeOfDay < 7.8) {
      skyColor.set("#fb923c").lerp(new THREE.Color("#7dd3fc"), (timeOfDay - 5.5) / 2.3);
    } else if (timeOfDay >= 7.8 && timeOfDay < 17.3) {
      skyColor.set(inRain ? "#64748b" : "#7dd3fc");
    } else if (timeOfDay >= 17.3 && timeOfDay < 19.6) {
      skyColor.set("#fb7185").lerp(new THREE.Color("#1e1b4b"), (timeOfDay - 17.3) / 2.3);
    } else {
      skyColor.set("#0f172a");
    }

    if (lightningFlash > 0.1) {
      skyColor.lerp(new THREE.Color("#f8fafc"), lightningFlash * 0.7);
    }

    scene.background = skyColor;
    if (scene.fog) scene.fog.color.copy(skyColor);

    const dayFactor = Math.max(0.18, sunElev * 0.8 + 0.35);
    sunLight.intensity = (inRain ? 0.65 : 1.35) * dayFactor + lightningFlash * 2.0;
    hemiLight.intensity = 0.55 + dayFactor * 0.45;

    desiAudio.tickAmbient(dt, inRain, district);

    return { weather, isNight: timeOfDay < 6.2 || timeOfDay > 18.5 };
  }

  return {
    update,
    setWeather,
    getWeather: () => WEATHER_MODES[weatherIndex],
    getTraffic: () => trafficList,
    hailTraffic,
    claimTrafficVehicle,
  };
}
