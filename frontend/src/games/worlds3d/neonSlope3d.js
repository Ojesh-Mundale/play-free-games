import * as THREE from "three";
import { sfx3d, stdMat } from "./audio3d";

/**
 * Neon Slope 3D (Slope style):
 * High-speed glowing neon ball rolling down endless downhill floating tracks with red blocks & gaps.
 */
export function startNeonSlope3D(container, callbacks) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#020617");
  scene.fog = new THREE.Fog("#020617", 30, 120);

  const camera = new THREE.PerspectiveCamera(68, container.clientWidth / Math.max(1, container.clientHeight), 0.1, 160);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  container.appendChild(renderer.domElement);

  const hemi = new THREE.HemisphereLight("#86efac", "#0f172a", 1.1);
  const dir = new THREE.DirectionalLight("#ffffff", 1.0);
  dir.position.set(15, 40, -10);
  scene.add(hemi, dir);

  const SLOPE = 0.24; // Downward drop per meter in +Z
  const SEG_LEN = 14;

  // Player glowing neon ball
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.65, 16, 16),
    new THREE.MeshStandardMaterial({
      color: "#22c55e",
      emissive: "#4ade80",
      emissiveIntensity: 0.75,
      roughness: 0.2,
    }),
  );
  scene.add(ball);

  const chunks = [];
  const platMat = new THREE.MeshStandardMaterial({
    color: "#0f172a",
    emissive: "#052e16",
    emissiveIntensity: 0.5,
    roughness: 0.6,
  });
  const edgeMat = new THREE.MeshBasicMaterial({ color: "#4ade80" });
  const redMat = new THREE.MeshStandardMaterial({
    color: "#ef4444",
    emissive: "#dc2626",
    emissiveIntensity: 0.7,
  });

  let nextIdx = 0;
  let lastOffset = 0;

  const spawnChunk = () => {
    const idx = nextIdx++;
    const zStart = idx * SEG_LEN;
    const isGapBefore = idx > 3 && idx % 6 === 0;
    const shiftX = idx < 3 ? 0 : Math.max(-6, Math.min(6, lastOffset + (Math.random() - 0.5) * 4.5));
    lastOffset = shiftX;

    const width = idx < 4 ? 10 : Math.max(5.5, 9.2 - idx * 0.04);
    const tilt = idx < 4 ? 0 : ((idx % 5) - 2) * 0.035;
    const g = new THREE.Group();

    const deckLen = isGapBefore ? SEG_LEN - 3.6 : SEG_LEN;
    const zCenter = zStart + (isGapBefore ? 1.8 : 0) + deckLen / 2;
    const yCenter = -zCenter * SLOPE;

    const deck = new THREE.Mesh(new THREE.BoxGeometry(width, 0.4, deckLen), platMat);
    const borderL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.5, deckLen), edgeMat);
    borderL.position.x = -width / 2;
    const borderR = borderL.clone();
    borderR.position.x = width / 2;
    g.add(deck, borderL, borderR);

    const obstacles = [];
    if (idx >= 3) {
      const numBlocks = 1 + (idx > 12 ? 1 : 0);
      for (let b = 0; b < numBlocks; b++) {
        const bx = (Math.random() - 0.5) * (width - 2.2);
        const bz = (Math.random() - 0.5) * (deckLen - 3.0);
        const bm = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 1.4), redMat);
        bm.position.set(bx, 0.9, bz);
        g.add(bm);
        obstacles.push({ localX: bx, localZ: bz, half: 0.72 });
      }
    }

    g.position.set(shiftX, yCenter, zCenter);
    g.rotation.x = SLOPE;
    g.rotation.z = tilt;
    scene.add(g);
    chunks.push({
      g,
      idx,
      zMin: zStart + (isGapBefore ? 3.6 : 0),
      zMax: zStart + SEG_LEN,
      centerX: shiftX,
      width,
      tilt,
      zCenter,
      yCenter,
      obstacles,
      passed: false,
    });
  };

  for (let i = 0; i < 16; i++) spawnChunk();

  let bx = 0;
  let by = 0.65;
  let bz = 2;
  let vx = 0;
  let vy = 0;
  let speed = 22;
  let gameOver = false;
  let score = 0;
  let raf = 0;

  const keys = {};
  const touch = { left: false, right: false };
  const onKeyDown = (e) => {
    const k = e.key.toLowerCase();
    keys[k] = true;
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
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
    if (gameOver) {
      renderer.render(scene, camera);
      return;
    }

    speed = Math.min(54, 22 + score * 0.45);
    const steer = (keys.a || keys.arrowleft || touch.left ? 1 : 0) - (keys.d || keys.arrowright || touch.right ? 1 : 0);
    vx += steer * 34 * dt;
    vx *= Math.pow(0.18, dt);
    bx += vx * dt;
    bz += speed * dt;

    // Ground & obstacle check
    const curChunk = chunks.find((c) => bz >= c.zMin && bz <= c.zMax);
    let supported = false;
    if (curChunk) {
      const dx = bx - curChunk.centerX;
      if (Math.abs(dx) <= curChunk.width / 2 + 0.3) {
        const surfY = -bz * SLOPE + dx * Math.sin(curChunk.tilt) + 0.2;
        if (by <= surfY + 0.72 && by >= surfY - 1.1) {
          supported = true;
          by = surfY + 0.65;
          vy = -speed * SLOPE;
        }
      }
      if (!curChunk.passed && bz > curChunk.zMax - 2) {
        curChunk.passed = true;
        score++;
        sfx3d.coin();
      }
      for (const ob of curChunk.obstacles) {
        const ox = curChunk.centerX + ob.localX;
        const oz = curChunk.zCenter + ob.localZ;
        if (Math.abs(bx - ox) < ob.half + 0.52 && Math.abs(bz - oz) < ob.half + 0.52 && by < (-bz * SLOPE + 2.0)) {
          gameOver = true;
          sfx3d.hit();
          callbacks.onGameOver(score, `Score ${score} · Crashed into Red Block`);
          return;
        }
      }
    }

    if (!supported) {
      vy -= 30 * dt;
      by += vy * dt;
    }

    if (by < -bz * SLOPE - 12) {
      gameOver = true;
      sfx3d.hit();
      callbacks.onGameOver(score, `Score ${score} · Fell off Neon Track`);
      return;
    }

    while (chunks[chunks.length - 1].zMax < bz + 160) spawnChunk();
    while (chunks.length > 0 && chunks[0].zMax < bz - 25) {
      scene.remove(chunks[0].g);
      chunks.shift();
    }

    ball.position.set(bx, by, bz);
    ball.rotation.x += speed * dt * 1.4;
    ball.rotation.z -= vx * dt * 0.4;

    camera.position.lerp(new THREE.Vector3(bx * 0.85, by + 3.4, bz - 6.8), Math.min(1, 14 * dt));
    camera.lookAt(bx, by - 1.8, bz + 10);
    renderer.render(scene, camera);

    hudClock += dt;
    if (hudClock > 0.08) {
      hudClock = 0;
      callbacks.onHud({
        score,
        stat: `Speed ${Math.round(speed * 3)} km/h`,
        speedKmh: Math.round(speed * 3),
        vehicleName: "Neon Sphere",
        prompt: "",
      });
    }
  };
  raf = requestAnimationFrame(tick);

  return {
    actionPrimary: () => {},
    actionSecondary: () => {},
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
