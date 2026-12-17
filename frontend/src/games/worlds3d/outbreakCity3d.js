import * as THREE from "three";
import { buildStylizedCar, sfx3d, stdMat } from "./audio3d";

/**
 * Outbreak City 3D (Sandbox City style):
 * Explore a low-poly 3D city, enter & drive parked cars, smash zombies, or blast on foot.
 */
export function startOutbreakCity3D(container, callbacks) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#64748b");
  scene.fog = new THREE.FogExp2("#64748b", 0.009);

  const camera = new THREE.PerspectiveCamera(62, container.clientWidth / Math.max(1, container.clientHeight), 0.1, 220);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.shadowMap.enabled = true;
  container.appendChild(renderer.domElement);

  const hemi = new THREE.HemisphereLight("#e2e8f0", "#334155", 0.85);
  const sun = new THREE.DirectionalLight("#fff7ed", 1.2);
  sun.position.set(45, 70, 35);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  scene.add(hemi, sun);

  // City ground + grid avenues
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), stdMat("#334155", { roughness: 0.95 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const roadMat = stdMat("#1e293b", { roughness: 0.9 });
  const stripeMat = stdMat("#facc15", { roughness: 0.6 });
  for (const offset of [-48, 0, 48]) {
    const rH = new THREE.Mesh(new THREE.BoxGeometry(220, 0.04, 12), roadMat);
    rH.position.set(0, 0.02, offset);
    rH.receiveShadow = true;
    const rV = new THREE.Mesh(new THREE.BoxGeometry(12, 0.04, 220), roadMat);
    rV.position.set(offset, 0.02, 0);
    rV.receiveShadow = true;
    scene.add(rH, rV);
    for (let s = -95; s <= 95; s += 12) {
      const d1 = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.05, 0.35), stripeMat);
      d1.position.set(s, 0.03, offset);
      const d2 = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.05, 4.5), stripeMat);
      d2.position.set(offset, 0.03, s);
      scene.add(d1, d2);
    }
  }

  // City buildings with collision AABBs
  const buildings = [];
  const bColors = ["#cbd5e1", "#e2e8f0", "#fca5a5", "#93c5fd", "#fde68a", "#c4b5fd"];
  for (const bx of [-72, -24, 24, 72]) {
    for (const bz of [-72, -24, 24, 72]) {
      const w = 16 + ((Math.abs(bx + bz) * 3) % 7);
      const d = 16 + ((Math.abs(bx * 2 - bz) * 5) % 7);
      const h = 9 + ((Math.abs(bx * bz) % 18));
      const col = bColors[Math.abs(bx + bz) % bColors.length];
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), stdMat(col));
      mesh.position.set(bx, h / 2, bz);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      const win = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.14, h * 0.65, d * 0.72),
        stdMat("#0f172a", { emissive: "#facc15", emissiveIntensity: 0.18 }),
      );
      win.position.set(bx, h * 0.52, bz);
      scene.add(mesh, win);
      buildings.push({ x: bx, z: bz, hx: w / 2 + 0.6, hz: d / 2 + 0.6 });
    }
  }

  // Player character mesh
  const playerGroup = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.85, 0.4), stdMat("#38bdf8"));
  body.position.y = 1.05;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.45), stdMat("#fed7aa"));
  head.position.y = 1.72;
  const blaster = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.6), stdMat("#0f172a"));
  blaster.position.set(0.36, 1.15, 0.35);
  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.58, 0.24), stdMat("#1e293b"));
  legL.position.set(-0.18, 0.32, 0);
  const legR = legL.clone();
  legR.position.x = 0.18;
  playerGroup.add(body, head, blaster, legL, legR);
  scene.add(playerGroup);

  // Drivable cars around city
  const cars = [
    { x: 4, z: 10, yaw: 0, speed: 0, color: "#ef4444", variant: "sport", name: "Street Coupe" },
    { x: -46, z: 12, yaw: Math.PI / 2, speed: 0, color: "#1d4ed8", variant: "police", name: "Patrol Cruiser" },
    { x: 48, z: -18, yaw: Math.PI, speed: 0, color: "#f97316", variant: "truck", name: "Armored Pickup" },
  ].map((c) => {
    const meshObj = buildStylizedCar(c.color, c.variant);
    meshObj.group.position.set(c.x, 0, c.z);
    meshObj.group.rotation.y = c.yaw;
    scene.add(meshObj.group);
    return { ...c, meshObj };
  });

  // Medkit & Zombie entities
  const zombies = [];
  const bullets = [];
  const kits = [];
  const particles = [];

  const spawnZombie = () => {
    const g = new THREE.Group();
    const zBody = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.9, 0.42), stdMat("#22c55e"));
    zBody.position.y = 1.0;
    const zHead = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.46), stdMat("#86efac"));
    zHead.position.y = 1.68;
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.55), stdMat("#16a34a"));
    armL.position.set(-0.36, 1.28, 0.25);
    const armR = armL.clone();
    armR.position.x = 0.36;
    g.add(zBody, zHead, armL, armR);
    const angle = Math.random() * Math.PI * 2;
    const rad = 28 + Math.random() * 45;
    const zx = Math.max(-96, Math.min(96, player.x + Math.cos(angle) * rad));
    const zz = Math.max(-96, Math.min(96, player.z + Math.sin(angle) * rad));
    g.position.set(zx, 0, zz);
    scene.add(g);
    zombies.push({ g, x: zx, z: zz, hp: 2, speed: 3.4 + Math.min(2.6, wave * 0.25) });
  };

  const spawnKit = () => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.7), stdMat("#10b981", { emissive: "#34d399", emissiveIntensity: 0.3 }));
    const kx = ((Math.random() * 3 - 1.5) | 0) * 48 + (Math.random() - 0.5) * 6;
    const kz = (Math.random() - 0.5) * 140;
    m.position.set(kx, 0.6, kz);
    scene.add(m);
    kits.push({ m, x: kx, z: kz });
  };

  const burst = (x, z, color = "#4ade80") => {
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.24), stdMat(color));
      m.position.set(x, 0.9, z);
      scene.add(m);
      particles.push({
        m,
        vx: (Math.random() - 0.5) * 9,
        vy: 3 + Math.random() * 5,
        vz: (Math.random() - 0.5) * 9,
        life: 0.55,
      });
    }
  };

  const player = { x: 0, z: 4, y: 0, vy: 0, yaw: 0, hp: 100 };
  let camYaw = Math.PI;
  let camPitch = 0.32;
  let drivingCar = null;
  let score = 0;
  let wave = 1;
  let waveKills = 0;
  let shootCooldown = 0;
  let hurtCooldown = 0;
  let gameOver = false;
  let raf = 0;

  for (let i = 0; i < 10; i++) spawnZombie();
  for (let i = 0; i < 4; i++) spawnKit();

  const keys = {};
  const touch = { up: false, down: false, left: false, right: false };
  let dragCam = false;
  let lx = 0;
  let ly = 0;

  const resolveCityWalls = (nx, nz, pad = 0.5) => {
    let x = Math.max(-105, Math.min(105, nx));
    let z = Math.max(-105, Math.min(105, nz));
    for (const b of buildings) {
      if (Math.abs(x - b.x) < b.hx + pad && Math.abs(z - b.z) < b.hz + pad) {
        const dx = b.hx + pad - Math.abs(x - b.x);
        const dz = b.hz + pad - Math.abs(z - b.z);
        if (dx < dz) x += x < b.x ? -dx : dx;
        else z += z < b.z ? -dz : dz;
      }
    }
    return [x, z];
  };

  const fireBlaster = () => {
    if (gameOver || drivingCar || shootCooldown > 0) return;
    shootCooldown = 0.22;
    sfx3d.shoot();
    const bMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 6, 6),
      new THREE.MeshBasicMaterial({ color: "#ffda57" }),
    );
    const sx = player.x + Math.sin(player.yaw) * 0.8;
    const sz = player.z + Math.cos(player.yaw) * 0.8;
    bMesh.position.set(sx, 1.2, sz);
    scene.add(bMesh);
    bullets.push({
      m: bMesh,
      x: sx,
      z: sz,
      vx: Math.sin(player.yaw) * 38,
      vz: Math.cos(player.yaw) * 38,
      life: 1.1,
    });
  };

  const toggleVehicle = () => {
    if (gameOver) return;
    if (drivingCar) {
      player.x = drivingCar.x + Math.cos(drivingCar.yaw) * 2.2;
      player.z = drivingCar.z - Math.sin(drivingCar.yaw) * 2.2;
      drivingCar.speed = 0;
      drivingCar = null;
      playerGroup.visible = true;
      return;
    }
    let nearest = null;
    let bestD = 5.4;
    for (const c of cars) {
      const d = Math.hypot(c.x - player.x, c.z - player.z);
      if (d < bestD) {
        bestD = d;
        nearest = c;
      }
    }
    if (nearest) {
      drivingCar = nearest;
      playerGroup.visible = false;
      sfx3d.horn();
    }
  };

  const onKeyDown = (e) => {
    const k = e.key.toLowerCase();
    keys[k] = true;
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
    if (e.repeat) return;
    if (k === "f" || e.code === "KeyF") toggleVehicle();
    if (k === "e" || e.code === "KeyE") fireBlaster();
  };
  const onKeyUp = (e) => {
    keys[e.key.toLowerCase()] = false;
  };
  const onPointerDown = (e) => {
    if (e.target !== renderer.domElement) return;
    dragCam = true;
    lx = e.clientX;
    ly = e.clientY;
    if (!drivingCar) fireBlaster();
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
    if (gameOver) {
      renderer.render(scene, camera);
      return;
    }

    shootCooldown = Math.max(0, shootCooldown - dt);
    hurtCooldown = Math.max(0, hurtCooldown - dt);

    const fwd = (keys.w || keys.arrowup || touch.up ? 1 : 0) - (keys.s || keys.arrowdown || touch.down ? 1 : 0);
    const side = (keys.d || keys.arrowright || touch.right ? 1 : 0) - (keys.a || keys.arrowleft || touch.left ? 1 : 0);

    if (drivingCar) {
      const c = drivingCar;
      if (Math.abs(fwd) > 0.05) c.speed += fwd * 28 * dt;
      else c.speed *= Math.pow(0.25, dt);
      if (keys[" "]) c.speed *= Math.pow(0.04, dt);
      c.speed = Math.max(-12, Math.min(28, c.speed));
      const turn = Math.min(1, (Math.abs(c.speed) + 0.6) / 3.5);
      c.yaw -= side * 2.5 * turn * (c.speed >= -0.2 ? 1 : -1) * dt;
      const [nx, nz] = resolveCityWalls(
        c.x + Math.sin(c.yaw) * c.speed * dt,
        c.z + Math.cos(c.yaw) * c.speed * dt,
        1.45,
      );
      c.x = nx;
      c.z = nz;
      c.meshObj.group.position.set(nx, 0, nz);
      c.meshObj.group.rotation.y = c.yaw;
      for (const w of c.meshObj.wheels) w.rotation.x += c.speed * dt * 2.0;
      player.x = nx;
      player.z = nz;
      if (!dragCam && Math.abs(c.speed) > 1.2) {
        let diff = c.yaw + Math.PI - camYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        camYaw += diff * Math.min(1, 3 * dt);
      }
    } else {
      const sinY = Math.sin(camYaw);
      const cosY = Math.cos(camYaw);
      const mx = -sinY * fwd + cosY * side;
      const mz = -cosY * fwd - sinY * side;
      const ml = Math.hypot(mx, mz);
      const sp = keys.shift ? 11.5 : 7.5;
      const [nx, nz] = resolveCityWalls(
        player.x + (ml > 0.05 ? (mx / ml) * sp * dt : 0),
        player.z + (ml > 0.05 ? (mz / ml) * sp * dt : 0),
        0.55,
      );
      player.x = nx;
      player.z = nz;
      if (ml > 0.08) player.yaw = Math.atan2(mx, mz);
      if (keys[" "] && player.y <= 0.01) {
        player.vy = 9.2;
        sfx3d.jump();
      }
      player.vy -= 22 * dt;
      player.y = Math.max(0, player.y + player.vy * dt);
      if (player.y === 0 && player.vy < 0) player.vy = 0;

      const stride = ml > 0.1 ? Math.sin(now * 0.014) * 0.45 : 0;
      legL.rotation.x = stride;
      legR.rotation.x = -stride;
      playerGroup.position.set(player.x, player.y, player.z);
      playerGroup.rotation.y = player.yaw;
    }

    // Bullets vs zombies
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      b.x += b.vx * dt;
      b.z += b.vz * dt;
      b.life -= dt;
      b.m.position.set(b.x, 1.2, b.z);
      let remove = b.life <= 0;
      for (let j = zombies.length - 1; j >= 0 && !remove; j--) {
        const z = zombies[j];
        if (Math.hypot(b.x - z.x, b.z - z.z) < 0.95) {
          remove = true;
          z.hp -= 1;
          burst(z.x, z.z, "#4ade80");
          sfx3d.hit();
          if (z.hp <= 0) {
            scene.remove(z.g);
            zombies.splice(j, 1);
            score += 25;
            waveKills++;
            sfx3d.coin();
          }
        }
      }
      if (remove) {
        scene.remove(b.m);
        bullets.splice(i, 1);
      }
    }

    // Zombies chase + car smash
    for (let i = zombies.length - 1; i >= 0; i--) {
      const z = zombies[i];
      const dx = player.x - z.x;
      const dz = player.z - z.z;
      const dist = Math.hypot(dx, dz) || 1;
      const [nx, nz] = resolveCityWalls(z.x + (dx / dist) * z.speed * dt, z.z + (dz / dist) * z.speed * dt, 0.45);
      z.x = nx;
      z.z = nz;
      z.g.position.set(nx, 0, nz);
      z.g.rotation.y = Math.atan2(dx, dz);

      if (drivingCar && Math.hypot(drivingCar.x - z.x, drivingCar.z - z.z) < 2.25 && Math.abs(drivingCar.speed) > 4.5) {
        burst(z.x, z.z, "#4ade80");
        scene.remove(z.g);
        zombies.splice(i, 1);
        score += 35;
        waveKills++;
        sfx3d.hit();
        continue;
      }
      if (!drivingCar && dist < 1.05 && hurtCooldown <= 0) {
        player.hp = Math.max(0, player.hp - 18);
        hurtCooldown = 0.85;
        sfx3d.hit();
        if (player.hp <= 0) {
          gameOver = true;
          callbacks.onGameOver(score, `Wave ${wave} · Overrun by Zombies`);
        }
      }
    }

    if (waveKills >= 8 + wave * 2) {
      wave++;
      waveKills = 0;
    }
    while (zombies.length < Math.min(22, 8 + wave * 2)) spawnZombie();

    // Kits pickup
    for (let i = kits.length - 1; i >= 0; i--) {
      const k = kits[i];
      k.m.rotation.y += dt * 2;
      if (Math.hypot(k.x - player.x, k.z - player.z) < 1.7) {
        player.hp = Math.min(100, player.hp + 35);
        score += 15;
        sfx3d.coin();
        scene.remove(k.m);
        kits.splice(i, 1);
        spawnKit();
      }
    }

    // Particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      p.vy -= 14 * dt;
      p.m.position.x += p.vx * dt;
      p.m.position.y = Math.max(0.1, p.m.position.y + p.vy * dt);
      p.m.position.z += p.vz * dt;
      if (p.life <= 0) {
        scene.remove(p.m);
        particles.splice(i, 1);
      }
    }

    // Third-person camera
    const camDist = drivingCar ? 9.5 : 6.6;
    const cx = player.x + Math.sin(camYaw) * Math.cos(camPitch) * camDist;
    const cy = Math.max(1.2, 1.4 + Math.sin(camPitch) * camDist);
    const cz = player.z + Math.cos(camYaw) * Math.cos(camPitch) * camDist;
    camera.position.lerp(new THREE.Vector3(cx, cy, cz), Math.min(1, 10 * dt));
    camera.lookAt(player.x, 1.3, player.z);
    renderer.render(scene, camera);

    hudClock += dt;
    if (hudClock > 0.1) {
      hudClock = 0;
      let prompt = "";
      if (drivingCar) {
        prompt = `Press F or Click to Exit ${drivingCar.name}`;
      } else {
        const nearCar = cars.find((c) => Math.hypot(c.x - player.x, c.z - player.z) < 5.4);
        if (nearCar) prompt = `🚗 Press F or Click to Drive ${nearCar.name}`;
      }
      callbacks.onHud({
        score,
        stat: `HP ${player.hp}% · Wave ${wave}`,
        speedKmh: drivingCar ? Math.round(Math.abs(drivingCar.speed) * 4) : 0,
        vehicleName: drivingCar ? drivingCar.name : "",
        prompt,
      });
    }
  };

  raf = requestAnimationFrame(tick);

  return {
    actionPrimary: fireBlaster,
    actionSecondary: toggleVehicle,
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
