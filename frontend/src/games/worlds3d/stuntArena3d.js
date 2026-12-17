import * as THREE from "three";
import { buildStylizedCar, sfx3d, stdMat } from "./audio3d";

/**
 * Stunt Arena 3D (Madalin Stunt Cars 2 / Real Car Driving style):
 * Free-roam 3D stunt park + city loop with launch ramps, boost pads, air-flip stunts, and 3 switchable cars.
 */
export function startStuntArena3D(container, callbacks) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#60a5fa");
  scene.fog = new THREE.Fog("#60a5fa", 75, 250);

  const camera = new THREE.PerspectiveCamera(64, container.clientWidth / Math.max(1, container.clientHeight), 0.1, 290);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.shadowMap.enabled = true;
  container.appendChild(renderer.domElement);

  const hemi = new THREE.HemisphereLight("#fef9c3", "#334155", 0.9);
  const sun = new THREE.DirectionalLight("#fff7ed", 1.3);
  sun.position.set(55, 85, 40);
  sun.castShadow = true;
  scene.add(hemi, sun);

  // Checkerboard stunt asphalt pad + perimeter ring road
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(280, 280), stdMat("#334155", { roughness: 0.92 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const gridHelper = new THREE.GridHelper(260, 26, "#ffda57", "#475569");
  gridHelper.position.y = 0.03;
  scene.add(gridHelper);

  // Stunt ramps + Boost pads
  const ramps = [];
  const boostPads = [];
  const addRamp = (x, z, rotY, width = 8, len = 14, height = 4.2, color = "#f97316") => {
    const g = new THREE.Group();
    const slopeAngle = Math.atan2(height, len);
    const slabLen = Math.hypot(len, height);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(width, 0.4, slabLen), stdMat(color));
    slab.position.set(0, height / 2, 0);
    slab.rotation.x = -slopeAngle;
    slab.castShadow = true;
    slab.receiveShadow = true;
    g.add(slab);
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    scene.add(g);
    ramps.push({ x, z, rotY, width, len, height });
  };

  addRamp(0, 28, 0, 10, 14, 4.4, "#f97316");
  addRamp(0, 58, Math.PI, 10, 14, 4.4, "#ef4444");
  addRamp(36, 0, Math.PI / 2, 10, 16, 5.2, "#a855f7");
  addRamp(-42, -28, -Math.PI / 4, 10, 15, 4.8, "#10b981");
  addRamp(-42, 32, Math.PI / 6, 9, 13, 3.8, "#facc15");

  // Giant Decorative + Drive-Through Stunt Arch Loop at (68, 0)
  const loopRing = new THREE.Mesh(
    new THREE.TorusGeometry(13, 1.8, 12, 32),
    stdMat("#ec4899", { roughness: 0.4 }),
  );
  loopRing.position.set(68, 13, 0);
  loopRing.rotation.y = Math.PI / 2;
  scene.add(loopRing);

  // Boost pads
  for (const [bx, bz] of [[0, 12], [0, -24], [20, 0], [-20, -14], [48, 0]]) {
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(5, 0.12, 7),
      stdMat("#22c55e", { emissive: "#4ade80", emissiveIntensity: 0.55 }),
    );
    pad.position.set(bx, 0.06, bz);
    scene.add(pad);
    boostPads.push({ x: bx, z: bz });
  }

  // Collectibles floating stunt stars above ramps
  const stars = [];
  for (const [sx, sy, sz] of [[0, 6.2, 42], [48, 7.2, 0], [-42, 6.2, -16], [68, 4.0, 0], [-36, 5.5, 42]]) {
    const st = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.15, 0),
      stdMat("#ffda57", { emissive: "#f59e0b", emissiveIntensity: 0.5 }),
    );
    st.position.set(sx, sy, sz);
    scene.add(st);
    stars.push({ m: st, x: sx, y: sy, z: sz });
  }

  const CAR_TYPES = [
    { name: "Apex Hypercar", color: "#ef4444", variant: "hyper", maxSp: 42, accel: 34 },
    { name: "Drift Coupe", color: "#38bdf8", variant: "sport", maxSp: 36, accel: 30 },
    { name: "Baja Monster", color: "#eab308", variant: "truck", maxSp: 34, accel: 28 },
  ];
  let carIdx = 0;
  let carMesh = buildStylizedCar(CAR_TYPES[0].color, CAR_TYPES[0].variant);
  scene.add(carMesh.group);

  const car = { x: 0, y: 0, z: -10, vy: 0, yaw: 0, speed: 0, pitch: 0, nitro: 100, score: 0, airTime: 0 };
  let camYaw = Math.PI;
  let camPitch = 0.25;
  let dragCam = false;
  let lx = 0;
  let ly = 0;
  let raf = 0;

  const switchCar = (nextIdx) => {
    carIdx = typeof nextIdx === "number" ? nextIdx : (carIdx + 1) % CAR_TYPES.length;
    scene.remove(carMesh.group);
    const spec = CAR_TYPES[carIdx];
    carMesh = buildStylizedCar(spec.color, spec.variant);
    carMesh.group.position.set(car.x, car.y, car.z);
    carMesh.group.rotation.y = car.yaw;
    scene.add(carMesh.group);
    sfx3d.coin();
  };

  const getRampHeight = (wx, wz) => {
    let bestH = 0;
    let slopePitch = 0;
    for (const r of ramps) {
      const dx = wx - r.x;
      const dz = wz - r.z;
      const cos = Math.cos(-r.rotY);
      const sin = Math.sin(-r.rotY);
      const lxR = dx * cos - dz * sin;
      const lzR = dx * sin + dz * cos;
      if (Math.abs(lxR) < r.width / 2 + 0.4 && Math.abs(lzR) < r.len / 2) {
        const frac = (lzR + r.len / 2) / r.len;
        const h = frac * r.height;
        if (h > bestH) {
          bestH = h;
          slopePitch = Math.atan2(r.height, r.len);
        }
      }
    }
    return { h: bestH, slopePitch };
  };

  const keys = {};
  const touch = { up: false, down: false, left: false, right: false };
  const onKeyDown = (e) => {
    const k = e.key.toLowerCase();
    keys[k] = true;
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
    if (e.repeat) return;
    if (k === "1") switchCar(0);
    else if (k === "2") switchCar(1);
    else if (k === "3") switchCar(2);
    else if (k === "c") switchCar();
  };
  const onKeyUp = (e) => { keys[e.key.toLowerCase()] = false; };
  const onPointerDown = (e) => {
    if (e.target !== renderer.domElement) return;
    dragCam = true;
    lx = e.clientX;
    ly = e.clientY;
  };
  const onPointerMove = (e) => {
    if (!dragCam) return;
    camYaw -= (e.clientX - lx) * 0.006;
    camPitch = Math.max(0.08, Math.min(0.95, camPitch + (e.clientY - ly) * 0.0045));
    lx = e.clientX;
    ly = e.clientY;
  };
  const onPointerUp = () => { dragCam = false; };
  const onResize = () => {
    camera.aspect = container.clientWidth / Math.max(1, container.clientHeight);
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
  };

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("resize", onResize);

  let prev = performance.now();
  let hudClock = 0;
  const tick = (now) => {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.035, Math.max(0.004, (now - prev) / 1000));
    prev = now;

    const spec = CAR_TYPES[carIdx];
    const fwd = (keys.w || keys.arrowup || touch.up ? 1 : 0) - (keys.s || keys.arrowdown || touch.down ? 1 : 0);
    const side = (keys.d || keys.arrowright || touch.right ? 1 : 0) - (keys.a || keys.arrowleft || touch.left ? 1 : 0);
    const nitroOn = Boolean(keys.shift || keys.n) && car.nitro > 2 && fwd > 0;

    if (nitroOn) {
      car.nitro = Math.max(0, car.nitro - 28 * dt);
      car.speed += spec.accel * 1.65 * dt;
    } else {
      car.nitro = Math.min(100, car.nitro + 12 * dt);
      if (Math.abs(fwd) > 0.05) car.speed += fwd * spec.accel * dt;
      else car.speed *= Math.pow(0.32, dt);
    }
    if (keys[" "]) car.speed *= Math.pow(0.05, dt);
    const cap = nitroOn ? spec.maxSp * 1.35 : spec.maxSp;
    car.speed = Math.max(-16, Math.min(cap, car.speed));

    const turn = Math.min(1, (Math.abs(car.speed) + 0.6) / 3.5);
    car.yaw -= side * 2.4 * turn * (car.speed >= -0.2 ? 1 : -1) * dt;

    const prevH = getRampHeight(car.x, car.z).h;
    car.x = Math.max(-132, Math.min(132, car.x + Math.sin(car.yaw) * car.speed * dt));
    car.z = Math.max(-132, Math.min(132, car.z + Math.cos(car.yaw) * car.speed * dt));
    const { h: surfH, slopePitch } = getRampHeight(car.x, car.z);

    if (car.y <= surfH + 0.15 && surfH > prevH + 0.05) {
      car.vy = Math.max(car.vy, (surfH - prevH) / dt * 0.92);
    }
    car.vy -= 21 * dt;
    car.y += car.vy * dt;

    if (car.y <= surfH) {
      if (car.airTime > 0.55) {
        const bonus = Math.round(car.airTime * 45);
        car.score += bonus;
        sfx3d.coin();
      }
      car.y = surfH;
      car.vy = 0;
      car.airTime = 0;
      car.pitch += (-slopePitch - car.pitch) * Math.min(1, 10 * dt);
    } else {
      car.airTime += dt;
      car.pitch += (fwd * 1.4 * dt);
    }

    // Boost pads
    for (const bp of boostPads) {
      if (Math.hypot(bp.x - car.x, bp.z - car.z) < 3.6 && car.y < 1.2) {
        car.speed = spec.maxSp * 1.38;
        sfx3d.boost();
      }
    }

    // Stars
    for (const st of stars) {
      st.m.rotation.y += dt * 3;
      if (Math.hypot(st.x - car.x, st.z - car.z) < 3.5 && Math.abs(st.y - car.y) < 4.5) {
        car.score += 100;
        sfx3d.coin();
        st.x = (Math.random() - 0.5) * 140;
        st.z = (Math.random() - 0.5) * 140;
        st.y = getRampHeight(st.x, st.z).h + 1.8;
        st.m.position.set(st.x, st.y, st.z);
      }
    }

    carMesh.group.position.set(car.x, car.y, car.z);
    carMesh.group.rotation.y = car.yaw;
    carMesh.group.rotation.x = car.pitch;
    carMesh.group.rotation.z = side * Math.min(1, Math.abs(car.speed) / 18) * 0.08;
    for (const w of carMesh.wheels) w.rotation.x += car.speed * dt * 2.1;

    if (!dragCam && Math.abs(car.speed) > 1.2) {
      let diff = car.yaw + Math.PI - camYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      camYaw += diff * Math.min(1, 3.2 * dt);
    }

    const cx = car.x + Math.sin(camYaw) * Math.cos(camPitch) * 9.5;
    const cy = Math.max(surfH + 1.5, car.y + 2.2 + Math.sin(camPitch) * 8.5);
    const cz = car.z + Math.cos(camYaw) * Math.cos(camPitch) * 9.5;
    camera.position.lerp(new THREE.Vector3(cx, cy, cz), Math.min(1, 10 * dt));
    camera.lookAt(car.x, car.y + 1.4, car.z);
    renderer.render(scene, camera);

    hudClock += dt;
    if (hudClock > 0.1) {
      hudClock = 0;
      callbacks.onHud({
        score: car.score,
        stat: `${spec.name} · Nitro ${Math.round(car.nitro)}%`,
        speedKmh: Math.round(Math.abs(car.speed) * 4.2),
        vehicleName: spec.name,
        prompt: "Shift: Nitro · C or 1/2/3: Switch Car · Jump Ramps!",
      });
    }
  };
  raf = requestAnimationFrame(tick);

  return {
    actionPrimary: () => switchCar(),
    actionSecondary: () => { car.speed = CAR_TYPES[carIdx].maxSp * 1.3; sfx3d.boost(); },
    setTouch: (dir, val) => { touch[dir] = val; },
    dispose: () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("resize", onResize);
      renderer.dispose();
    },
  };
}
