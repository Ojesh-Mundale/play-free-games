import * as THREE from "three";
import { buildPineTree, sfx3d, stdMat } from "./audio3d";

/**
 * Wild Fox 3D (Fox Simulator 3D style):
 * Play as a 3D cartoon fox exploring forests & hills, hunting rabbits, eating berries, and leveling up.
 */
export function startWildFox3D(container, callbacks) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#7dd3fc");
  scene.fog = new THREE.Fog("#7dd3fc", 40, 155);

  const camera = new THREE.PerspectiveCamera(62, container.clientWidth / Math.max(1, container.clientHeight), 0.1, 200);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.shadowMap.enabled = true;
  container.appendChild(renderer.domElement);

  const hemi = new THREE.HemisphereLight("#fef9c3", "#15803d", 0.9);
  const sun = new THREE.DirectionalLight("#fff7ed", 1.2);
  sun.position.set(45, 70, 35);
  sun.castShadow = true;
  scene.add(hemi, sun);

  const getGroundY = (x, z) => {
    const hill = Math.sin(x * 0.045) * Math.cos(z * 0.045) * 3.2;
    const riverDist = Math.abs(z - Math.sin(x * 0.03) * 18 - 18);
    if (riverDist < 6.5) return -0.75 * (1 - riverDist / 6.5);
    return Math.max(0, hill);
  };

  // Terrain mesh
  const geo = new THREE.PlaneGeometry(240, 240, 48, 48);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    pos.setY(i, getGroundY(pos.getX(i), pos.getZ(i)));
  }
  geo.computeVertexNormals();
  const terrain = new THREE.Mesh(geo, stdMat("#4ade80", { roughness: 0.95 }));
  terrain.receiveShadow = true;
  scene.add(terrain);

  // Winding river ribbon
  const river = new THREE.Mesh(
    new THREE.PlaneGeometry(240, 12),
    stdMat("#38bdf8", { roughness: 0.25, metalness: 0.15 }),
  );
  river.rotation.x = -Math.PI / 2;
  river.position.set(0, -0.25, 18);
  scene.add(river);

  // Forest pine trees & rocks
  for (let i = 0; i < 68; i++) {
    const tx = (Math.sin(i * 78.23) * 0.5) * 200;
    const tz = (Math.cos(i * 45.16) * 0.5) * 200;
    if (Math.hypot(tx, tz) < 8) continue;
    const tree = buildPineTree(0.85 + (i % 4) * 0.28);
    tree.position.set(tx, getGroundY(tx, tz), tz);
    scene.add(tree);
  }

  // Animated 3D Fox mesh
  const fox = new THREE.Group();
  const orangeMat = stdMat("#ea580c", { roughness: 0.65 });
  const whiteMat = stdMat("#f8fafc", { roughness: 0.7 });
  const darkMat = stdMat("#1e293b");

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.52, 1.15), orangeMat);
  torso.position.y = 0.62;
  torso.castShadow = true;
  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.4, 0.42), whiteMat);
  chest.position.set(0, 0.56, 0.42);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.44, 0.52), orangeMat);
  head.position.set(0, 0.88, 0.7);
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.34), orangeMat);
  snout.position.set(0, 0.8, 1.02);
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), darkMat);
  nose.position.set(0, 0.82, 1.2);
  const earL = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.26, 4), orangeMat);
  earL.position.set(-0.16, 1.2, 0.66);
  const earR = earL.clone();
  earR.position.x = 0.16;

  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.72, -0.58);
  const tailBody = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.75), orangeMat);
  tailBody.position.z = -0.35;
  const tailTip = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.25), whiteMat);
  tailTip.position.z = -0.78;
  tailGroup.add(tailBody, tailTip);

  const legs = [];
  for (const [lx, lz] of [[-0.2, 0.38], [0.2, 0.38], [-0.2, -0.38], [0.2, -0.38]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.44, 0.16), darkMat);
    leg.position.set(lx, 0.24, lz);
    fox.add(leg);
    legs.push(leg);
  }
  fox.add(torso, chest, head, snout, nose, earL, earR, tailGroup);
  scene.add(fox);

  // Wild Berries & Hopping Rabbits
  const berries = [];
  const rabbits = [];
  for (let i = 0; i < 20; i++) {
    const bx = (Math.random() - 0.5) * 160;
    const bz = (Math.random() - 0.5) * 160;
    const bm = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 8, 8),
      stdMat("#ec4899", { emissive: "#be185d", emissiveIntensity: 0.3 }),
    );
    bm.position.set(bx, getGroundY(bx, bz) + 0.35, bz);
    scene.add(bm);
    berries.push({ m: bm, x: bx, z: bz });
  }

  for (let i = 0; i < 10; i++) {
    const rg = new THREE.Group();
    const rb = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.34, 0.58), stdMat("#f8fafc"));
    rb.position.y = 0.22;
    const reL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.26, 0.08), stdMat("#fbcfe8"));
    reL.position.set(-0.1, 0.48, 0.16);
    const reR = reL.clone();
    reR.position.x = 0.1;
    rg.add(rb, reL, reR);
    const rx = (Math.random() - 0.5) * 140;
    const rz = (Math.random() - 0.5) * 140;
    rg.position.set(rx, getGroundY(rx, rz), rz);
    scene.add(rg);
    rabbits.push({ g: rg, x: rx, z: rz, dir: Math.random() * Math.PI * 2, timer: 1 });
  }

  const state = { x: 0, z: 0, y: 0, vy: 0, yaw: 0, stamina: 100, xp: 0, level: 1, score: 0 };
  let camYaw = Math.PI;
  let camPitch = 0.28;
  let dragCam = false;
  let lx = 0;
  let ly = 0;
  let raf = 0;

  const keys = {};
  const touch = { up: false, down: false, left: false, right: false };
  const onKeyDown = (e) => {
    const k = e.key.toLowerCase();
    keys[k] = true;
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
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

  const pounceJump = () => {
    const gY = getGroundY(state.x, state.z);
    if (state.y <= gY + 0.08) {
      state.vy = 9.5;
      sfx3d.jump();
    }
  };

  let prev = performance.now();
  let hudClock = 0;
  const tick = (now) => {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.035, Math.max(0.004, (now - prev) / 1000));
    prev = now;

    const fwd = (keys.w || keys.arrowup || touch.up ? 1 : 0) - (keys.s || keys.arrowdown || touch.down ? 1 : 0);
    const side = (keys.d || keys.arrowright || touch.right ? 1 : 0) - (keys.a || keys.arrowleft || touch.left ? 1 : 0);
    const sprint = Boolean(keys.shift) && state.stamina > 2;

    const mx = -Math.sin(camYaw) * fwd + Math.cos(camYaw) * side;
    const mz = -Math.cos(camYaw) * fwd - Math.sin(camYaw) * side;
    const ml = Math.hypot(mx, mz);
    const speed = (sprint ? 14.5 : 8.5) + state.level * 0.4;

    if (ml > 0.06) {
      state.x = Math.max(-110, Math.min(110, state.x + (mx / ml) * speed * dt));
      state.z = Math.max(-110, Math.min(110, state.z + (mz / ml) * speed * dt));
      state.yaw = Math.atan2(mx, mz);
      if (sprint) state.stamina = Math.max(0, state.stamina - 22 * dt);
    }
    if (!sprint) state.stamina = Math.min(100, state.stamina + 14 * dt);

    const groundY = getGroundY(state.x, state.z);
    if (keys[" "] && state.y <= groundY + 0.08) pounceJump();
    state.vy -= 23 * dt;
    state.y += state.vy * dt;
    if (state.y < groundY) {
      state.y = groundY;
      state.vy = 0;
    }

    // Drink river boosts stamina
    if (groundY < -0.1) state.stamina = Math.min(100, state.stamina + 35 * dt);

    const stride = ml > 0.08 ? Math.sin(now * 0.018) * 0.55 : 0;
    legs[0].rotation.x = stride;
    legs[3].rotation.x = stride;
    legs[1].rotation.x = -stride;
    legs[2].rotation.x = -stride;
    tailGroup.rotation.y = Math.sin(now * 0.009) * 0.3;

    const scale = 1 + Math.min(0.45, (state.level - 1) * 0.07);
    fox.scale.set(scale, scale, scale);
    fox.position.set(state.x, state.y, state.z);
    fox.rotation.y = state.yaw;

    // Collect berries
    for (const b of berries) {
      b.m.rotation.y += dt * 2;
      if (Math.hypot(b.x - state.x, b.z - state.z) < 1.6 * scale) {
        state.xp += 20;
        state.score += 15;
        state.stamina = Math.min(100, state.stamina + 25);
        sfx3d.coin();
        b.x = (Math.random() - 0.5) * 160;
        b.z = (Math.random() - 0.5) * 160;
        b.m.position.set(b.x, getGroundY(b.x, b.z) + 0.35, b.z);
      }
    }

    // Rabbits hop & flee when close
    for (const r of rabbits) {
      r.timer -= dt;
      const distFox = Math.hypot(r.x - state.x, r.z - state.z);
      if (distFox < 14) {
        r.dir = Math.atan2(r.x - state.x, r.z - state.z);
      } else if (r.timer <= 0) {
        r.timer = 1.5 + Math.random() * 2;
        r.dir += (Math.random() - 0.5) * 2.2;
      }
      const rsp = distFox < 14 ? 7.2 : 2.8;
      r.x = Math.max(-105, Math.min(105, r.x + Math.sin(r.dir) * rsp * dt));
      r.z = Math.max(-105, Math.min(105, r.z + Math.cos(r.dir) * rsp * dt));
      r.g.position.set(r.x, getGroundY(r.x, r.z) + Math.abs(Math.sin(now * 0.012)) * 0.35, r.z);
      r.g.rotation.y = r.dir;

      if (distFox < 1.65 * scale) {
        state.xp += 45;
        state.score += 40;
        sfx3d.hit();
        r.x = (Math.random() - 0.5) * 150;
        r.z = (Math.random() - 0.5) * 150;
      }
    }

    const reqXp = state.level * 100;
    if (state.xp >= reqXp) {
      state.xp -= reqXp;
      state.level++;
      sfx3d.boost();
    }

    const cx = state.x + Math.sin(camYaw) * Math.cos(camPitch) * 6.5;
    const cy = Math.max(getGroundY(state.x, state.z) + 1.0, state.y + 1.2 + Math.sin(camPitch) * 6.5);
    const cz = state.z + Math.cos(camYaw) * Math.cos(camPitch) * 6.5;
    camera.position.lerp(new THREE.Vector3(cx, cy, cz), Math.min(1, 10 * dt));
    camera.lookAt(state.x, state.y + 0.9, state.z);
    renderer.render(scene, camera);

    hudClock += dt;
    if (hudClock > 0.1) {
      hudClock = 0;
      callbacks.onHud({
        score: state.score,
        stat: `Lvl ${state.level} Fox · Stamina ${Math.round(state.stamina)}%`,
        speedKmh: ml > 0.08 ? Math.round(speed * 2.5) : 0,
        vehicleName: "Forest Valley",
        prompt: "Catch Rabbits (+40) & Eat Berries (+15) · Shift: Sprint",
      });
    }
  };
  raf = requestAnimationFrame(tick);

  return {
    actionPrimary: pounceJump,
    actionSecondary: () => {},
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
