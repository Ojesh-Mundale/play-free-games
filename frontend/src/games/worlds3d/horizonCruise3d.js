import * as THREE from "three";
import { buildPineTree, buildStylizedCar, sfx3d, stdMat } from "./audio3d";

/**
 * Horizon Cruise 3D (Slow Roads style):
 * Endless procedural scenic 3D highway winding across rolling hills, lakes & dusk sky.
 */
export function startHorizonCruise3D(container, callbacks) {
  const scene = new THREE.Scene();
  const skyDay = new THREE.Color("#7dd3fc");
  const skySunset = new THREE.Color("#fb923c");
  const skyNight = new THREE.Color("#0f172a");
  scene.background = skyDay.clone();
  scene.fog = new THREE.Fog("#7dd3fc", 45, 210);

  const camera = new THREE.PerspectiveCamera(64, container.clientWidth / Math.max(1, container.clientHeight), 0.1, 260);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.shadowMap.enabled = true;
  container.appendChild(renderer.domElement);

  const hemi = new THREE.HemisphereLight("#fef9c3", "#15803d", 0.9);
  const sun = new THREE.DirectionalLight("#fff7ed", 1.25);
  sun.position.set(50, 75, -30);
  scene.add(hemi, sun);

  // Endless procedural highway centerline function parameterized by s (distance ahead)
  const getCenterX = (z) => Math.sin(z * 0.015) * 28 + Math.sin(z * 0.0055) * 42;
  const getHillY = (z) => Math.sin(z * 0.018) * 4.5 + Math.cos(z * 0.007) * 5.5;

  // Dynamic road ribbon + terrain segments ahead/behind car
  const SEG_LEN = 4.0;
  const NUM_SEGS = 65;
  const roadSegments = [];
  const treeList = [];

  const roadGeo = new THREE.BoxGeometry(10.5, 0.2, SEG_LEN + 0.35);
  const roadMat = stdMat("#334155", { roughness: 0.9 });
  const stripeGeo = new THREE.BoxGeometry(0.32, 0.22, SEG_LEN * 0.55);
  const stripeMat = stdMat("#facc15");
  const grassGeo = new THREE.PlaneGeometry(180, SEG_LEN + 0.5);
  const grassMat = stdMat("#4ade80", { roughness: 0.95 });

  for (let i = 0; i < NUM_SEGS; i++) {
    const segGroup = new THREE.Group();
    const road = new THREE.Mesh(roadGeo, roadMat);
    const grass = new THREE.Mesh(grassGeo, grassMat);
    grass.rotation.x = -Math.PI / 2;
    grass.position.y = -0.14;
    segGroup.add(grass, road);
    if (i % 2 === 0) {
      const stripe = new THREE.Mesh(stripeGeo, stripeMat);
      segGroup.add(stripe);
    }
    scene.add(segGroup);
    roadSegments.push({ group: segGroup, idx: i - 8 });

    if (i % 2 === 0) {
      const tL = buildPineTree(0.9 + (i % 3) * 0.25);
      const tR = buildPineTree(1.0 + ((i + 1) % 3) * 0.25);
      scene.add(tL, tR);
      treeList.push({ tL, tR, segIdx: i - 8, offL: -11 - (i % 4) * 5, offR: 11 + ((i + 2) % 4) * 5 });
    }
  }

  // Sun sphere in horizon
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(9, 14, 14), new THREE.MeshBasicMaterial({ color: "#fde047" }));
  scene.add(sunDisc);

  const car = buildStylizedCar("#38bdf8", "sport");
  scene.add(car.group);

  let carZ = 0;
  let lateral = 0;
  let speed = 18;
  let autoCruise = false;
  let mood = 0; // 0: Day, 1: Sunset, 2: Night
  let raf = 0;
  const keys = {};
  const touch = { up: false, down: false, left: false, right: false };

  const applyMood = () => {
    const sky = mood === 0 ? skyDay : mood === 1 ? skySunset : skyNight;
    scene.background = sky.clone();
    scene.fog.color.copy(sky);
    sunDisc.visible = mood !== 2;
    sunDisc.material.color.set(mood === 1 ? "#fb7185" : "#fde047");
    sun.intensity = mood === 2 ? 0.35 : mood === 1 ? 0.95 : 1.25;
    hemi.intensity = mood === 2 ? 0.38 : 0.9;
    car.beam.visible = mood === 2;
  };
  applyMood();

  const onKeyDown = (e) => {
    const k = e.key.toLowerCase();
    keys[k] = true;
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
    if (e.repeat) return;
    if (k === "c") {
      autoCruise = !autoCruise;
      sfx3d.coin();
    } else if (k === "l" || k === "m") {
      mood = (mood + 1) % 3;
      applyMood();
    }
  };
  const onKeyUp = (e) => { keys[e.key.toLowerCase()] = false; };
  const onResize = () => {
    camera.aspect = container.clientWidth / Math.max(1, container.clientHeight);
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
  };
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("resize", onResize);

  let prev = performance.now();
  let hudClock = 0;
  const tick = (now) => {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.035, Math.max(0.004, (now - prev) / 1000));
    prev = now;

    const fwd = (keys.w || keys.arrowup || touch.up ? 1 : 0) - (keys.s || keys.arrowdown || touch.down ? 1 : 0);
    const steer = (keys.d || keys.arrowright || touch.right ? 1 : 0) - (keys.a || keys.arrowleft || touch.left ? 1 : 0);

    if (autoCruise) {
      speed += (26 - speed) * 2.0 * dt;
      lateral += (-lateral) * 3.0 * dt;
    } else {
      if (fwd > 0) speed += 18 * dt;
      else if (fwd < 0) speed -= 26 * dt;
      else speed *= Math.pow(0.75, dt);
      if (keys[" "]) speed *= Math.pow(0.08, dt);
      speed = Math.max(0, Math.min(46, speed));
      lateral = Math.max(-7.5, Math.min(7.5, lateral + steer * (7.5 + speed * 0.16) * dt));
    }

    carZ += speed * dt;
    const roadX = getCenterX(carZ);
    const nextRoadX = getCenterX(carZ + 1.5);
    const roadY = getHillY(carZ);
    const nextRoadY = getHillY(carZ + 1.5);
    const roadYaw = Math.atan2(nextRoadX - roadX, 1.5);
    const roadPitch = -Math.atan2(nextRoadY - roadY, 1.5);

    // Keep track segments positioned cleanly around carZ
    const baseIdx = Math.floor(carZ / SEG_LEN) - 8;
    for (let i = 0; i < roadSegments.length; i++) {
      const idx = baseIdx + i;
      const z = idx * SEG_LEN;
      const zNext = (idx + 1) * SEG_LEN;
      const x = getCenterX(z);
      const y = getHillY(z);
      const xN = getCenterX(zNext);
      const yN = getHillY(zNext);
      const seg = roadSegments[i];
      seg.group.position.set(x, y, z);
      seg.group.rotation.y = Math.atan2(xN - x, SEG_LEN);
      seg.group.rotation.x = -Math.atan2(yN - y, SEG_LEN);
    }

    for (let i = 0; i < treeList.length; i++) {
      const tr = treeList[i];
      const idx = baseIdx + i * 2;
      const z = idx * SEG_LEN;
      const x = getCenterX(z);
      const y = getHillY(z);
      tr.tL.position.set(x + tr.offL, y - 0.15, z);
      tr.tR.position.set(x + tr.offR, y - 0.15, z);
    }

    const carX = roadX + lateral;
    car.group.position.set(carX, roadY + 0.1, carZ);
    car.group.rotation.y = roadYaw - steer * 0.12;
    car.group.rotation.x = roadPitch;
    for (const w of car.wheels) w.rotation.x += speed * dt * 2.2;

    sunDisc.position.set(carX + 35, 38, carZ + 185);
    camera.position.set(
      carX - Math.sin(roadYaw) * 8.2,
      roadY + 3.6 - roadPitch * 2.5,
      carZ - Math.cos(roadYaw) * 8.2,
    );
    camera.lookAt(nextRoadX + lateral * 0.7, nextRoadY + 1.4, carZ + 14);
    renderer.render(scene, camera);

    hudClock += dt;
    if (hudClock > 0.1) {
      hudClock = 0;
      const skyLabel = mood === 0 ? "Day" : mood === 1 ? "Sunset" : "Night";
      callbacks.onHud({
        score: Math.floor(carZ * 0.5),
        stat: `${skyLabel}${autoCruise ? " · Cruise ON" : ""}`,
        speedKmh: Math.round(speed * 3.8),
        vehicleName: "Scenic GT",
        prompt: autoCruise ? "Cruise ON (Press C for Manual)" : "Press C for Auto-Cruise · L for Sky",
      });
    }
  };
  raf = requestAnimationFrame(tick);

  return {
    actionPrimary: () => { autoCruise = !autoCruise; },
    actionSecondary: () => { mood = (mood + 1) % 3; applyMood(); },
    setTouch: (dir, val) => { touch[dir] = val; },
    dispose: () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("resize", onResize);
      renderer.dispose();
    },
  };
}
