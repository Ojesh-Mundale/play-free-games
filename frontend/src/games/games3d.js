import * as THREE from "three";

let renderer = null;
let glFailed = false;
let glCanvas = null;

function getRenderer() {
  if (glFailed) return null;
  if (renderer) return renderer;
  try {
    glCanvas = document.createElement("canvas");
    glCanvas.width = 540;
    glCanvas.height = 540;
    renderer = new THREE.WebGLRenderer({
      canvas: glCanvas,
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
    renderer.setSize(540, 540, false);
    renderer.setPixelRatio(1);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    return renderer;
  } catch {
    glFailed = true;
    return null;
  }
}

function disposeScene(scene) {
  if (!scene) return;
  scene.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
      if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
      else obj.material.dispose();
    }
  });
}

function makeFallbackBox(ctx, x, y, w, h, topCol, sideCol) {
  ctx.fillStyle = sideCol;
  ctx.fillRect(x, y + 6, w, h);
  ctx.fillStyle = topCol;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "#201e30";
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
}

/* ==========================================================================
   ID 20: ROOFTOP COURIER (3D Isometric Rooftop Route-Planning & Delivery)
   ========================================================================== */
function buildRooftopCourier(api) {
  const { ctx, cl, rand, int, dist, label, box, dot, line, colors, ink, white, yellow, red, mint, blue, violet } = api;
  const r = getRenderer();
  const scene = r ? new THREE.Scene() : null;
  const camera = r ? new THREE.PerspectiveCamera(42, 1, 0.5, 90) : null;

  if (scene) {
    scene.background = new THREE.Color(0x1b1a36);
    scene.fog = new THREE.Fog(0x1b1a36, 18, 42);
    const amb = new THREE.AmbientLight(0xdcd6ff, 0.75);
    const sun = new THREE.DirectionalLight(0xfff4d6, 1.15);
    sun.position.set(10, 18, 12);
    sun.castShadow = true;
    sun.shadow.mapSize.set(512, 512);
    sun.shadow.camera.left = -12;
    sun.shadow.camera.right = 12;
    sun.shadow.camera.top = 12;
    sun.shadow.camera.bottom = -12;
    scene.add(amb, sun);
  }

  let district = 1;
  let roofs = [];
  let bridges = [];
  let pickups = [];
  let drops = [];
  let batteries = [];
  let player = { x: 0, y: 0.4, z: 0, vx: 0, vy: 0, vz: 0, grounded: true, yaw: 0 };
  let carrying = []; // up to 2 color indices
  let battery = 38;
  let maxBattery = 42;
  let joyOrigin = null;
  let joyVec = [0, 0];
  let levelMeshes = new THREE.Group();
  let playerMesh = null;
  let shadowMesh = null;
  let camPos = new THREE.Vector3(0, 11, 11);

  if (scene) {
    scene.add(levelMeshes);
    playerMesh = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 0.45, 0.65),
      new THREE.MeshStandardMaterial({ color: 0xffda57, roughness: 0.35 }),
    );
    body.castShadow = true;
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.18, 0.12),
      new THREE.MeshStandardMaterial({ color: 0x201e30 }),
    );
    visor.position.set(0, 0.05, 0.3);
    const rotor = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 0.06, 0.14),
      new THREE.MeshStandardMaterial({ color: 0x7ff0c7 }),
    );
    rotor.position.set(0, 0.32, 0);
    rotor.name = "rotor";
    playerMesh.add(body, visor, rotor);
    scene.add(playerMesh);

    shadowMesh = new THREE.Mesh(
      new THREE.CircleGeometry(0.42, 16),
      new THREE.MeshBasicMaterial({ color: 0x090814, transparent: true, opacity: 0.45 }),
    );
    shadowMesh.rotation.x = -Math.PI / 2;
    scene.add(shadowMesh);
  }

  const padHex = [0xffda57, 0x7ff0c7, 0xff716c, 0x82bfff];
  const padCss = [yellow, mint, red, blue];

  function buildDistrict() {
    if (scene) {
      while (levelMeshes.children.length) {
        const c = levelMeshes.children[0];
        levelMeshes.remove(c);
        c.traverse((n) => {
          if (n.geometry) n.geometry.dispose();
          if (n.material) n.material.dispose();
        });
      }
    }
    roofs = [];
    bridges = [];
    pickups = [];
    drops = [];
    batteries = [];
    carrying = [];

    // Generate 5–6 connected rooftops in a navigable layout
    const templates = [
      [
        { x: 0, z: 0, w: 4.4, d: 4.4, h: 0 },
        { x: 6.2, z: -0.4, w: 3.8, d: 3.8, h: 0.5 },
        { x: 0.3, z: -6.4, w: 4.0, d: 3.6, h: 0.5 },
        { x: 6.4, z: -6.5, w: 4.0, d: 4.0, h: 1.0 },
        { x: -5.8, z: -3.2, w: 3.4, d: 4.2, h: 0.5 },
      ],
      [
        { x: 0, z: 0, w: 4.0, d: 4.0, h: 0 },
        { x: 5.8, z: 0.2, w: 3.6, d: 3.6, h: 0 },
        { x: 5.8, z: -6.2, w: 4.0, d: 4.0, h: 0.8 },
        { x: -0.4, z: -6.4, w: 3.8, d: 3.6, h: 0.8 },
        { x: -6.0, z: -6.0, w: 3.6, d: 3.8, h: 1.3 },
        { x: -5.8, z: 0.4, w: 3.4, d: 3.4, h: 0.5 },
      ],
    ];
    const layout = templates[(district - 1) % templates.length];
    roofs = layout.map((r0, idx) => ({ ...r0, id: idx }));

    // Connect adjacent roofs with either narrow skybridges or jump-gap launch pads
    const pairs =
      roofs.length === 5
        ? [
            [0, 1, "bridge"],
            [0, 2, "jump"],
            [1, 3, "bridge"],
            [2, 3, "bridge"],
            [0, 4, "jump"],
            [4, 2, "bridge"],
          ]
        : [
            [0, 1, "bridge"],
            [1, 2, "jump"],
            [2, 3, "bridge"],
            [3, 4, "jump"],
            [4, 5, "bridge"],
            [5, 0, "bridge"],
            [0, 3, "jump"],
          ];

    for (const [a, b, kind] of pairs) {
      const ra = roofs[a],
        rb = roofs[b];
      if (kind === "bridge") {
        bridges.push({
          x1: ra.x,
          z1: ra.z,
          h1: ra.h,
          x2: rb.x,
          z2: rb.z,
          h2: rb.h,
          w: 1.15,
        });
      }
    }

    const orderCount = Math.min(4, 2 + Math.floor(district / 2));
    const usedRoofs = [];
    for (let k = 0; k < orderCount; k++) {
      const pIdx = 1 + ((k * 2) % (roofs.length - 1));
      const dIdx = 1 + ((k * 2 + 2) % (roofs.length - 1));
      const pr = roofs[pIdx];
      const dr = roofs[dIdx === pIdx ? (dIdx + 1) % roofs.length : dIdx];
      pickups.push({
        id: k,
        color: k,
        x: pr.x + (k % 2 ? 0.7 : -0.7),
        z: pr.z + (k < 2 ? 0.6 : -0.6),
        y: pr.h,
        taken: false,
      });
      drops.push({
        id: k,
        color: k,
        x: dr.x + (k % 2 ? -0.7 : 0.7),
        z: dr.z + (k < 2 ? -0.6 : 0.6),
        y: dr.h,
        done: false,
      });
      usedRoofs.push(pIdx, dIdx);
    }

    // Battery recharge cell on far roof
    const batRoof = roofs[roofs.length - 1];
    batteries.push({ x: batRoof.x, z: batRoof.z, y: batRoof.h, taken: false });

    player = { x: roofs[0].x, y: roofs[0].h + 0.3, z: roofs[0].z, vx: 0, vy: 0, vz: 0, grounded: true, yaw: 0 };

    if (scene) {
      const roofTopMat = new THREE.MeshStandardMaterial({ color: 0x383a5c, roughness: 0.7 });
      const towerMat = new THREE.MeshStandardMaterial({ color: 0x262642, roughness: 0.85 });
      const trimMat = new THREE.MeshStandardMaterial({ color: 0x62679c, roughness: 0.5 });

      for (const rf of roofs) {
        const towerH = 9 + rf.h;
        const tower = new THREE.Mesh(new THREE.BoxGeometry(rf.w, towerH, rf.d), towerMat);
        tower.position.set(rf.x, rf.h - towerH / 2, rf.z);
        tower.receiveShadow = true;
        levelMeshes.add(tower);

        const cap = new THREE.Mesh(new THREE.BoxGeometry(rf.w + 0.16, 0.22, rf.d + 0.16), roofTopMat);
        cap.position.set(rf.x, rf.h - 0.11, rf.z);
        cap.receiveShadow = true;
        levelMeshes.add(cap);

        const edge = new THREE.Mesh(new THREE.BoxGeometry(rf.w + 0.22, 0.08, rf.d + 0.22), trimMat);
        edge.position.set(rf.x, rf.h - 0.24, rf.z);
        levelMeshes.add(edge);
      }

      const bridgeMat = new THREE.MeshStandardMaterial({ color: 0xffa65c, roughness: 0.5 });
      for (const br of bridges) {
        const dx = br.x2 - br.x1,
          dz = br.z2 - br.z1,
          dy = br.h2 - br.h1;
        const len = Math.hypot(dx, dz);
        const plank = new THREE.Mesh(new THREE.BoxGeometry(br.w, 0.16, len), bridgeMat);
        plank.position.set((br.x1 + br.x2) / 2, (br.h1 + br.h2) / 2 - 0.08, (br.z1 + br.z2) / 2);
        plank.rotation.y = Math.atan2(dx, dz);
        plank.rotation.x = -Math.atan2(dy, len);
        plank.receiveShadow = true;
        levelMeshes.add(plank);
      }

      for (const pk of pickups) {
        const g = new THREE.Group();
        const crate = new THREE.Mesh(
          new THREE.BoxGeometry(0.6, 0.6, 0.6),
          new THREE.MeshStandardMaterial({ color: padHex[pk.color], emissive: padHex[pk.color], emissiveIntensity: 0.2 }),
        );
        crate.position.y = 0.45;
        crate.castShadow = true;
        g.add(crate);
        g.position.set(pk.x, pk.y, pk.z);
        pk.mesh = g;
        levelMeshes.add(g);
      }

      for (const dp of drops) {
        const g = new THREE.Group();
        const ring = new THREE.Mesh(
          new THREE.CylinderGeometry(0.7, 0.7, 0.08, 18),
          new THREE.MeshStandardMaterial({ color: padHex[dp.color], emissive: padHex[dp.color], emissiveIntensity: 0.3 }),
        );
        const beam = new THREE.Mesh(
          new THREE.CylinderGeometry(0.18, 0.4, 2.8, 12, 1, true),
          new THREE.MeshBasicMaterial({ color: padHex[dp.color], transparent: true, opacity: 0.28, side: THREE.DoubleSide }),
        );
        beam.position.y = 1.4;
        g.add(ring, beam);
        g.position.set(dp.x, dp.y + 0.04, dp.z);
        dp.mesh = g;
        levelMeshes.add(g);
      }

      for (const bt of batteries) {
        const m = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.38),
          new THREE.MeshStandardMaterial({ color: 0x7ff0c7, emissive: 0x7ff0c7, emissiveIntensity: 0.45 }),
        );
        m.position.set(bt.x, bt.y + 0.55, bt.z);
        bt.mesh = m;
        levelMeshes.add(m);
      }
    }
  }

  function floorHeightAt(px, pz) {
    let best = -99;
    for (const rf of roofs) {
      if (Math.abs(px - rf.x) <= rf.w * 0.5 + 0.22 && Math.abs(pz - rf.z) <= rf.d * 0.5 + 0.22) {
        best = Math.max(best, rf.h);
      }
    }
    for (const br of bridges) {
      const vx = br.x2 - br.x1,
        vz = br.z2 - br.z1;
      const len2 = vx * vx + vz * vz;
      if (len2 < 0.01) continue;
      const t = cl(((px - br.x1) * vx + (pz - br.z1) * vz) / len2, 0, 1);
      const cx = br.x1 + vx * t,
        cz = br.z1 + vz * t;
      if (Math.hypot(px - cx, pz - cz) <= br.w * 0.5 + 0.22) {
        best = Math.max(best, br.h1 + (br.h2 - br.h1) * t);
      }
    }
    return best;
  }

  function triggerJump() {
    if (player.grounded) {
      player.vy = 7.4;
      player.grounded = false;
      api.beep(480);
    }
  }

  buildDistrict();

  api.setButtons([
    { label: "←", key: "Left" },
    { label: "↑", key: "Up" },
    { label: "↓", key: "Down" },
    { label: "→", key: "Right" },
    { label: "Jump", key: "Space", color: "#ffda57", onPress: triggerJump },
  ]);

  api.setHandlers({
    action(k, x, y) {
      if (k === "Space") triggerJump();
      if (k === "Touch") {
        joyOrigin = [x, y];
        joyVec = [0, 0];
      }
    },
    drag(x, y) {
      if (!joyOrigin) return;
      const dx = x - joyOrigin[0],
        dy = y - joyOrigin[1];
      const d = Math.hypot(dx, dy);
      if (d > 6) {
        const mag = Math.min(1, d / 42);
        joyVec = [(dx / d) * mag, (dy / d) * mag];
      } else joyVec = [0, 0];
    },
    release() {
      joyOrigin = null;
      joyVec = [0, 0];
    },
    update(dt) {
      battery -= dt;
      if (battery <= 0) {
        battery = 0;
        return api.end("Battery depleted");
      }

      const [kx, kz] = api.padMove(1);
      const ix = kx !== 0 || kz !== 0 ? kx : joyVec[0];
      const iz = kx !== 0 || kz !== 0 ? kz : joyVec[1];
      const mag = Math.hypot(ix, iz);
      const speed = 5.6;
      if (mag > 0.05) {
        const nx = ix / Math.max(1, mag),
          nz = iz / Math.max(1, mag);
        player.vx = nx * speed;
        player.vz = nz * speed;
        player.yaw = Math.atan2(nx, nz);
      } else {
        player.vx *= 0.8;
        player.vz *= 0.8;
      }

      player.x += player.vx * dt;
      player.z += player.vz * dt;
      player.vy -= 18.5 * dt;
      player.y += player.vy * dt;

      const fh = floorHeightAt(player.x, player.z);
      if (fh > -50 && player.y <= fh + 0.3 && player.y >= fh - 0.55 && player.vy <= 0) {
        player.y = fh + 0.3;
        player.vy = 0;
        player.grounded = true;
      } else if (player.y > fh + 0.34) {
        player.grounded = false;
      }

      if (player.y < -4.2) return api.end("Fell off skyline");

      // Pickups (carry up to 2)
      for (const pk of pickups) {
        if (!pk.taken && carrying.length < 2 && Math.hypot(player.x - pk.x, player.z - pk.z) < 0.95 && Math.abs(player.y - (pk.y + 0.3)) < 0.9) {
          pk.taken = true;
          carrying.push(pk.color);
          if (pk.mesh) pk.mesh.visible = false;
          api.add(15, 180, 180);
        }
        if (pk.mesh && !pk.taken) pk.mesh.rotation.y += dt * 2.2;
      }

      // Dropoffs
      for (const dp of drops) {
        if (!dp.done && carrying.includes(dp.color) && Math.hypot(player.x - dp.x, player.z - dp.z) < 1.1 && Math.abs(player.y - (dp.y + 0.3)) < 1.0) {
          dp.done = true;
          carrying.splice(carrying.indexOf(dp.color), 1);
          if (dp.mesh) dp.mesh.visible = false;
          api.add(40, 180, 150);
        }
        if (dp.mesh && !dp.done) dp.mesh.rotation.y -= dt * 1.5;
      }

      // Battery cell
      for (const bt of batteries) {
        if (!bt.taken && Math.hypot(player.x - bt.x, player.z - bt.z) < 0.95 && Math.abs(player.y - (bt.y + 0.3)) < 0.9) {
          bt.taken = true;
          battery = Math.min(maxBattery, battery + 12);
          if (bt.mesh) bt.mesh.visible = false;
          api.beep(720);
        }
        if (bt.mesh && !bt.taken) bt.mesh.rotation.y += dt * 3;
      }

      // District complete?
      if (drops.every((d) => d.done)) {
        const bonus = Math.round(battery * 3);
        api.add(bonus, 180, 120);
        district++;
        battery = Math.min(maxBattery, battery + 16);
        buildDistrict();
      }

      // Render 3D
      if (r && scene && camera) {
        playerMesh.position.set(player.x, player.y, player.z);
        playerMesh.rotation.y = player.yaw;
        const rotor = playerMesh.getObjectByName("rotor");
        if (rotor && !api.reducedMotion) rotor.rotation.y += dt * 18;
        if (fh > -50) {
          shadowMesh.visible = true;
          shadowMesh.position.set(player.x, fh + 0.03, player.z);
        } else shadowMesh.visible = false;

        const targetCamX = player.x * 0.72 + 1.5;
        const targetCamY = player.y + 8.6;
        const targetCamZ = player.z * 0.72 + 10.5;
        camPos.x += (targetCamX - camPos.x) * Math.min(1, dt * 6);
        camPos.y += (targetCamY - camPos.y) * Math.min(1, dt * 6);
        camPos.z += (targetCamZ - camPos.z) * Math.min(1, dt * 6);
        camera.position.copy(camPos);
        camera.lookAt(player.x * 0.85, player.y * 0.5, player.z * 0.85);
        r.render(scene, camera);
        ctx.drawImage(glCanvas, 0, 0, 360, 360);
      } else {
        // Software isometric fallback if WebGL disabled
        const ox = 180 - player.x * 18,
          oy = 180 - player.z * 18;
        for (const br of bridges) line(ox + br.x1 * 18, oy + br.z1 * 18, ox + br.x2 * 18, oy + br.z2 * 18, "#ffa65c", 14);
        for (const rf of roofs) makeFallbackBox(ctx, ox + (rf.x - rf.w / 2) * 18, oy + (rf.z - rf.d / 2) * 18, rf.w * 18, rf.d * 18, "#383a5c", "#262642");
        for (const pk of pickups) if (!pk.taken) box(ox + pk.x * 18 - 6, oy + pk.z * 18 - 6, 12, 12, padCss[pk.color], 2);
        for (const dp of drops) if (!dp.done) dot(ox + dp.x * 18, oy + dp.z * 18, 9, padCss[dp.color]);
        dot(ox + player.x * 18, oy + player.z * 18 - (player.y - 0.3) * 10, 8, yellow);
      }

      // 2D Neobrutalist HUD overlay: District, Battery bar, Carrying cargo, Minimap
      box(10, 10, 155, 28, "#161529d8", 7);
      label("District " + district, 52, 24, white, 12);
      box(95, 19, 60, 10, "#ffffff22", 4);
      box(95, 19, Math.max(0, (60 * battery) / maxBattery), 10, battery < 10 ? red : mint, 4);

      // Cargo slots
      box(174, 10, 96, 28, "#161529d8", 7);
      label("Cargo", 198, 24, white, 11);
      for (let s = 0; s < 2; s++) {
        box(224 + s * 20, 16, 15, 15, carrying[s] != null ? padCss[carrying[s]] : "#ffffff22", 4);
      }

      // Minimap top-right
      box(282, 10, 68, 68, "#161529d8", 8);
      for (const rf of roofs) {
        box(316 + rf.x * 3.4 - rf.w * 1.7, 44 + rf.z * 3.4 - rf.d * 1.7, rf.w * 3.4, rf.d * 3.4, "#5a5d8a", 2);
      }
      for (const pk of pickups) if (!pk.taken) box(314 + pk.x * 3.4, 42 + pk.z * 3.4, 4, 4, padCss[pk.color], 1);
      for (const dp of drops) if (!dp.done) dot(316 + dp.x * 3.4, 44 + dp.z * 3.4, 3, padCss[dp.color]);
      dot(316 + player.x * 3.4, 44 + player.z * 3.4, 3, white);

      if (joyOrigin) {
        dot(joyOrigin[0], joyOrigin[1], 24, "#ffffff22");
        dot(joyOrigin[0] + joyVec[0] * 24, joyOrigin[1] + joyVec[1] * 24, 10, yellow);
      }
    },
    cleanup() {
      disposeScene(scene);
    },
  });

  return "Plan your route across 3D rooftops! Pick up colored crates (max 2) and deliver to matching beacons before battery runs out. Drag/Arrows to move, Space/Button to jump.";
}

/* ==========================================================================
   ID 21: TILT LABYRINTH 3D (3D Board-Tilting Marble Physics Maze)
   ========================================================================== */
function buildTiltLabyrinth(api) {
  const { ctx, cl, label, box, dot, line, ink, white, yellow, red, mint, blue } = api;
  const r = getRenderer();
  const scene = r ? new THREE.Scene() : null;
  const camera = r ? new THREE.PerspectiveCamera(40, 1, 0.5, 60) : null;
  const boardGroup = r ? new THREE.Group() : null;

  if (scene) {
    scene.background = new THREE.Color(0x1c1b33);
    const amb = new THREE.AmbientLight(0xfff5e4, 0.8);
    const sun = new THREE.DirectionalLight(0xffffff, 1.0);
    sun.position.set(5, 14, 7);
    sun.castShadow = true;
    scene.add(amb, sun, boardGroup);
    camera.position.set(0, 12.2, 6.2);
    camera.lookAt(0, 0, 0.3);
  }

  // Board coordinates: -4.2 to +4.2
  let stage = 1;
  let lives = 3;
  let timer = 45;
  let walls = []; // [x, z, w, d]
  let holes = []; // [x, z, r]
  let movers = []; // { x, z, w, d, axis, min, max, speed, dir }
  let goal = { x: 3.3, z: -3.3 };
  let startPos = { x: -3.3, z: 3.3 };
  let ball = { x: -3.3, z: 3.3, vx: 0, vz: 0 };
  let tiltX = 0,
    tiltZ = 0; // radians
  let dragAnchor = null,
    dragTilt = [0, 0];
  let ballMesh = null,
    goalMesh = null,
    moverMeshes = [];

  function loadStage(n) {
    if (boardGroup) {
      while (boardGroup.children.length) {
        const c = boardGroup.children[0];
        boardGroup.remove(c);
        c.traverse((m) => {
          if (m.geometry) m.geometry.dispose();
          if (m.material) m.material.dispose();
        });
      }
    }
    moverMeshes = [];
    timer = Math.max(30, 50 - (n - 1) * 3);

    const layouts = [
      {
        start: [-3.2, 3.2],
        goal: [3.2, -3.2],
        walls: [
          [-1.5, 1.5, 0.5, 5.2],
          [1.5, -1.5, 0.5, 5.2],
          [0, 0, 2.5, 0.5],
        ],
        holes: [
          [-2.8, -2.5, 0.48],
          [0.1, 2.6, 0.48],
          [2.8, 1.8, 0.48],
        ],
        movers: [{ x: 0, z: -2.4, w: 1.4, d: 0.45, axis: "x", min: -0.9, max: 0.9, speed: 1.3, dir: 1 }],
      },
      {
        start: [-3.3, -3.3],
        goal: [3.3, 3.3],
        walls: [
          [-1.7, -1.2, 0.5, 5.6],
          [0, 1.4, 0.5, 5.2],
          [1.8, -1.3, 0.5, 5.4],
        ],
        holes: [
          [-2.7, 2.8, 0.48],
          [-0.8, -2.8, 0.48],
          [0.9, 2.8, 0.48],
          [2.8, -2.7, 0.48],
        ],
        movers: [
          { x: -0.8, z: 0, w: 1.1, d: 0.42, axis: "z", min: -1.8, max: 1.8, speed: 1.6, dir: 1 },
          { x: 2.7, z: 0, w: 1.1, d: 0.42, axis: "z", min: -1.6, max: 1.6, speed: 1.8, dir: -1 },
        ],
      },
      {
        start: [0, 3.3],
        goal: [0, -3.3],
        walls: [
          [-2.2, 1.4, 3.2, 0.48],
          [2.2, 1.4, 3.2, 0.48],
          [0, -0.4, 4.4, 0.48],
          [-2.4, -2.2, 2.8, 0.48],
          [2.4, -2.2, 2.8, 0.48],
        ],
        holes: [
          [-3.1, 2.6, 0.46],
          [3.1, 2.6, 0.46],
          [-1.3, 0.5, 0.46],
          [1.3, 0.5, 0.46],
          [-2.8, -1.3, 0.46],
          [2.8, -1.3, 0.46],
        ],
        movers: [{ x: 0, z: -1.3, w: 1.5, d: 0.44, axis: "x", min: -1.6, max: 1.6, speed: 2.0, dir: 1 }],
      },
    ];
    const L = layouts[(n - 1) % layouts.length];
    startPos = { x: L.start[0], z: L.start[1] };
    goal = { x: L.goal[0], z: L.goal[1] };
    // Perimeter walls + interior walls
    walls = [
      [0, -4.25, 9.0, 0.5],
      [0, 4.25, 9.0, 0.5],
      [-4.25, 0, 0.5, 9.0],
      [4.25, 0, 0.5, 9.0],
      ...L.walls,
    ];
    holes = L.holes;
    movers = L.movers.map((m) => ({ ...m }));
    ball = { x: startPos.x, z: startPos.z, vx: 0, vz: 0 };
    tiltX = tiltZ = 0;

    if (boardGroup) {
      const deck = new THREE.Mesh(
        new THREE.BoxGeometry(8.8, 0.36, 8.8),
        new THREE.MeshStandardMaterial({ color: 0xf4e3be, roughness: 0.65 }),
      );
      deck.position.y = -0.18;
      deck.receiveShadow = true;
      boardGroup.add(deck);

      const wallMat = new THREE.MeshStandardMaterial({ color: 0x32304c, roughness: 0.45 });
      const rimMat = new THREE.MeshStandardMaterial({ color: 0xff716c, roughness: 0.45 });
      walls.forEach(([wx, wz, ww, wd], idx) => {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(ww, 0.65, wd), idx < 4 ? wallMat : rimMat);
        mesh.position.set(wx, 0.32, wz);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        boardGroup.add(mesh);
      });

      const holeMat = new THREE.MeshBasicMaterial({ color: 0x100f1f });
      for (const [hx, hz, hr] of holes) {
        const hm = new THREE.Mesh(new THREE.CylinderGeometry(hr, hr, 0.05, 18), holeMat);
        hm.position.set(hx, 0.01, hz);
        boardGroup.add(hm);
      }

      goalMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.52, 0.52, 0.08, 20),
        new THREE.MeshStandardMaterial({ color: 0x7ff0c7, emissive: 0x7ff0c7, emissiveIntensity: 0.45 }),
      );
      goalMesh.position.set(goal.x, 0.02, goal.z);
      boardGroup.add(goalMesh);

      const moverMat = new THREE.MeshStandardMaterial({ color: 0x82bfff, roughness: 0.35 });
      for (const mv of movers) {
        const mm = new THREE.Mesh(new THREE.BoxGeometry(mv.w, 0.62, mv.d), moverMat);
        mm.position.set(mv.x, 0.31, mv.z);
        mm.castShadow = true;
        boardGroup.add(mm);
        moverMeshes.push(mm);
      }

      ballMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 20, 20),
        new THREE.MeshStandardMaterial({ color: 0xffda57, metalness: 0.35, roughness: 0.25 }),
      );
      ballMesh.castShadow = true;
      ballMesh.position.set(ball.x, 0.32, ball.z);
      boardGroup.add(ballMesh);
    }
  }

  function resolveBoxCollision(bx, bz, hw, hd) {
    const rad = 0.32;
    const cx = cl(ball.x, bx - hw, bx + hw);
    const cz = cl(ball.z, bz - hd, bz + hd);
    const dx = ball.x - cx,
      dz = ball.z - cz;
    const d2 = dx * dx + dz * dz;
    if (d2 < rad * rad && d2 > 1e-6) {
      const d = Math.sqrt(d2);
      const nx = dx / d,
        nz = dz / d;
      ball.x = cx + nx * rad;
      ball.z = cz + nz * rad;
      const vn = ball.vx * nx + ball.vz * nz;
      if (vn < 0) {
        ball.vx -= 1.45 * vn * nx;
        ball.vz -= 1.45 * vn * nz;
      }
    }
  }

  loadStage(1);
  api.setButtons(["←", "↑", "↓", "→"]);

  api.setHandlers({
    action(k, x, y) {
      if (k === "Touch") {
        dragAnchor = [x, y];
        dragTilt = [0, 0];
      }
    },
    drag(x, y) {
      if (!dragAnchor) return;
      dragTilt = [
        cl((x - dragAnchor[0]) / 55, -1, 1),
        cl((y - dragAnchor[1]) / 55, -1, 1),
      ];
    },
    release() {
      dragAnchor = null;
      dragTilt = [0, 0];
    },
    update(dt) {
      timer -= dt;
      if (timer <= 0) return api.end("Time is up");

      const [kx, kz] = api.padMove(1);
      const tx = kx !== 0 || kz !== 0 ? kx : dragTilt[0];
      const tz = kx !== 0 || kz !== 0 ? kz : dragTilt[1];
      const maxTilt = 0.27;
      tiltZ += (-tx * maxTilt - tiltZ) * Math.min(1, dt * 8);
      tiltX += (tz * maxTilt - tiltX) * Math.min(1, dt * 8);

      // Gravity along tilted board
      const g = 24;
      ball.vx += Math.sin(-tiltZ) * g * dt;
      ball.vz += Math.sin(tiltX) * g * dt;
      ball.vx *= Math.pow(0.45, dt);
      ball.vz *= Math.pow(0.45, dt);

      ball.x += ball.vx * dt;
      ball.z += ball.vz * dt;

      // Update movers
      movers.forEach((mv, idx) => {
        mv[mv.axis] += mv.speed * mv.dir * dt;
        if (mv[mv.axis] > mv.max) {
          mv[mv.axis] = mv.max;
          mv.dir = -1;
        } else if (mv[mv.axis] < mv.min) {
          mv[mv.axis] = mv.min;
          mv.dir = 1;
        }
        if (moverMeshes[idx]) moverMeshes[idx].position.set(mv.x, 0.31, mv.z);
        resolveBoxCollision(mv.x, mv.z, mv.w / 2, mv.d / 2);
      });

      for (const [wx, wz, ww, wd] of walls) resolveBoxCollision(wx, wz, ww / 2, wd / 2);

      // Check pitfalls
      for (const [hx, hz, hr] of holes) {
        if (Math.hypot(ball.x - hx, ball.z - hz) < hr * 0.88) {
          lives--;
          api.beep(180);
          if (lives <= 0) return api.end("Fell into pit");
          ball = { x: startPos.x, z: startPos.z, vx: 0, vz: 0 };
          tiltX = tiltZ = 0;
          break;
        }
      }

      // Goal reached
      if (Math.hypot(ball.x - goal.x, ball.z - goal.z) < 0.56) {
        api.add(80 + Math.round(timer * 2), 180, 180);
        stage++;
        loadStage(stage);
      }

      if (r && scene && camera) {
        boardGroup.rotation.x = tiltX;
        boardGroup.rotation.z = tiltZ;
        ballMesh.position.set(ball.x, 0.32, ball.z);
        r.render(scene, camera);
        ctx.drawImage(glCanvas, 0, 0, 360, 360);
      } else {
        box(32, 32, 296, 296, "#f4e3be", 10);
        const map = (v) => 180 + v * 33;
        for (const [wx, wz, ww, wd] of walls) box(map(wx - ww / 2), map(wz - wd / 2), ww * 33, wd * 33, red, 2);
        for (const [hx, hz, hr] of holes) dot(map(hx), map(hz), hr * 33, ink);
        for (const mv of movers) box(map(mv.x - mv.w / 2), map(mv.z - mv.d / 2), mv.w * 33, mv.d * 33, blue, 3);
        dot(map(goal.x), map(goal.z), 16, mint);
        dot(map(ball.x), map(ball.z), 10, yellow);
      }

      // HUD
      box(10, 10, 200, 26, "#161529d8", 7);
      label("Board " + stage + "  ·  " + Math.ceil(timer) + "s", 74, 23, white, 12);
      for (let l = 0; l < 3; l++) dot(158 + l * 16, 23, 5, l < lives ? yellow : "#ffffff33");

      // Tilt indicator
      box(296, 10, 54, 54, "#161529d8", 8);
      line(323, 18, 323, 56, "#ffffff33", 1.5);
      line(304, 37, 342, 37, "#ffffff33", 1.5);
      dot(323 - (tiltZ / 0.27) * 16, 37 + (tiltX / 0.27) * 16, 5, mint);
    },
    cleanup() {
      disposeScene(scene);
    },
  });

  return "Tilt the 3D board to guide the gold marble into the mint goal without falling into pits. Drag on board or use arrow keys.";
}

/* ==========================================================================
   ID 22: SKYHOPPER 3D (3D Third-Person Perspective Platform Runner)
   ========================================================================== */
function buildSkyhopper3D(api) {
  const { ctx, cl, rand, label, box, dot, white, yellow, red, mint, blue, violet } = api;
  const r = getRenderer();
  const scene = r ? new THREE.Scene() : null;
  const camera = r ? new THREE.PerspectiveCamera(56, 1, 0.3, 85) : null;
  const world = r ? new THREE.Group() : null;

  if (scene) {
    scene.background = new THREE.Color(0x21294a);
    scene.fog = new THREE.Fog(0x21294a, 14, 48);
    const amb = new THREE.AmbientLight(0xd9e8ff, 0.85);
    const sun = new THREE.DirectionalLight(0xfff1c9, 1.0);
    sun.position.set(6, 14, 8);
    scene.add(amb, sun, world);
  }

  let pads = [];
  let rings = [];
  let runner = { x: 0, y: 0.6, z: 0, vy: 0, jumps: 0, grounded: true };
  let combo = 0;
  let nextZ = 0;
  let speed = 7.2;
  let dragX = null;
  let runnerMesh = null;
  let shadowDisc = null;

  if (scene) {
    runnerMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.7, 0.7, 0.7),
      new THREE.MeshStandardMaterial({ color: 0xffda57, roughness: 0.3 }),
    );
    scene.add(runnerMesh);
    shadowDisc = new THREE.Mesh(
      new THREE.CircleGeometry(0.45, 16),
      new THREE.MeshBasicMaterial({ color: 0x090b17, transparent: true, opacity: 0.45 }),
    );
    shadowDisc.rotation.x = -Math.PI / 2;
    scene.add(shadowDisc);
  }

  const kindColor = { solid: 0x7ff0c7, boost: 0xffda57, crumble: 0xff716c, move: 0x82bfff };

  function spawnPad(isFirst = false) {
    const w = isFirst ? 3.2 : Math.max(1.5, 2.6 - api.getScore() * 0.008);
    const d = isFirst ? 4.4 : 2.5 + rand(1.4);
    const x = isFirst ? 0 : cl((pads.at(-1)?.x || 0) + (rand(4.2) - 2.1), -3.2, 3.2);
    const y = isFirst ? 0 : cl((pads.at(-1)?.y || 0) + (rand(1.4) - 0.65), -1.2, 2.2);
    const roll = rand(1);
    const kind = isFirst ? "solid" : roll < 0.18 ? "boost" : roll < 0.42 ? "crumble" : roll < 0.62 ? "move" : "solid";

    const pad = {
      x,
      baseX: x,
      y,
      z: nextZ,
      w,
      d,
      kind,
      touched: false,
      crumbleT: 0.52,
      phase: rand(6),
      scored: isFirst,
      mesh: null,
    };

    if (world) {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(w, 0.32, d),
        new THREE.MeshStandardMaterial({ color: kindColor[kind], roughness: 0.45 }),
      );
      m.position.set(x, y - 0.16, nextZ);
      world.add(m);
      pad.mesh = m;
    }
    pads.push(pad);

    if (!isFirst && rand(1) < 0.55) {
      const rg = { x, y: y + (kind === "boost" ? 2.1 : 1.15), z: nextZ, taken: false, mesh: null };
      if (world) {
        const rm = new THREE.Mesh(
          new THREE.TorusGeometry(0.45, 0.1, 10, 20),
          new THREE.MeshStandardMaterial({ color: 0xffda57, emissive: 0xffda57, emissiveIntensity: 0.35 }),
        );
        rm.position.set(rg.x, rg.y, rg.z);
        world.add(rm);
        rg.mesh = rm;
      }
      rings.push(rg);
    }

    nextZ -= d + 1.85 + rand(1.3);
  }

  for (let k = 0; k < 12; k++) spawnPad(k === 0);

  function jump() {
    if (runner.grounded || runner.jumps < 2) {
      runner.vy = runner.jumps === 0 ? 8.8 : 7.4;
      runner.grounded = false;
      runner.jumps++;
      api.beep(runner.jumps === 1 ? 460 : 620);
    }
  }

  api.setButtons([
    { label: "←", key: "Left" },
    { label: "Jump", key: "Space", color: "#ffda57", onPress: jump },
    { label: "→", key: "Right" },
  ]);

  api.setHandlers({
    action(k, x) {
      if (k === "Space" || k === "Up") jump();
      if (k === "Touch") {
        dragX = x;
        if (x > 110 && x < 250) jump();
      }
    },
    drag(x) {
      if (dragX == null) return;
      runner.x = cl(runner.x + (x - dragX) * 0.025, -4.4, 4.4);
      dragX = x;
    },
    release() {
      dragX = null;
    },
    update(dt) {
      const [kx] = api.padMove(1);
      runner.x = cl(runner.x + kx * 6.4 * dt, -4.4, 4.4);

      speed = Math.min(12.5, 7.2 + api.getTime() * 0.09);
      runner.z -= speed * dt;
      runner.vy -= 21 * dt;
      runner.y += runner.vy * dt;

      if (runnerMesh) {
        runnerMesh.position.set(runner.x, runner.y, runner.z);
        runnerMesh.rotation.x -= dt * (runner.grounded ? 4 : 7);
      }

      let underY = -99;
      for (const p of pads) {
        if (p.kind === "move") {
          p.x = p.baseX + Math.sin(api.getTime() * 2 + p.phase) * 1.4;
          if (p.mesh) p.mesh.position.x = p.x;
        }
        if (p.touched && p.kind === "crumble") {
          p.crumbleT -= dt;
          if (p.crumbleT <= 0) {
            p.y -= 9 * dt;
            if (p.mesh) p.mesh.position.y = p.y - 0.16;
          } else if (p.mesh && !api.reducedMotion) {
            p.mesh.position.x = p.x + Math.sin(api.getTime() * 50) * 0.05;
          }
        }
        if (Math.abs(runner.x - p.x) <= p.w * 0.5 + 0.3 && Math.abs(runner.z - p.z) <= p.d * 0.5 + 0.3) {
          if (p.y > underY) underY = p.y;
          if (runner.vy <= 0 && runner.y >= p.y + 0.15 && runner.y <= p.y + 0.65) {
            runner.y = p.y + 0.35;
            runner.vy = 0;
            runner.grounded = true;
            runner.jumps = 0;
            p.touched = true;
            if (!p.scored) {
              p.scored = true;
              const centered = Math.abs(runner.x - p.x) < p.w * 0.25;
              combo = centered ? combo + 1 : 0;
              api.add(centered ? 10 + combo * 2 : 6, 180, 220);
            }
            if (p.kind === "boost") {
              runner.vy = 11.4;
              runner.grounded = false;
              runner.jumps = 1;
              api.beep(760);
            }
          }
        }
      }
      if (runner.y > underY + 0.42) runner.grounded = false;

      for (const rg of rings) {
        if (!rg.taken && Math.abs(runner.z - rg.z) < 0.75 && Math.hypot(runner.x - rg.x, runner.y - rg.y) < 0.95) {
          rg.taken = true;
          if (rg.mesh) rg.mesh.visible = false;
          api.add(20, 180, 130);
        }
        if (rg.mesh && !rg.taken) rg.mesh.rotation.y += dt * 3;
      }

      if (runner.y < -4.5) return api.end("Fell into the clouds");

      // Recycle behind-camera pads & spawn ahead
      while (pads.length && pads[0].z > runner.z + 7) {
        const old = pads.shift();
        if (old.mesh && world) {
          world.remove(old.mesh);
          old.mesh.geometry.dispose();
          old.mesh.material.dispose();
        }
      }
      while (rings.length && rings[0].z > runner.z + 7) {
        const old = rings.shift();
        if (old.mesh && world) {
          world.remove(old.mesh);
          old.mesh.geometry.dispose();
          old.mesh.material.dispose();
        }
      }
      while (nextZ > runner.z - 36) spawnPad(false);

      if (r && scene && camera) {
        if (underY > -20) {
          shadowDisc.visible = true;
          shadowDisc.position.set(runner.x, underY + 0.03, runner.z);
        } else shadowDisc.visible = false;

        camera.position.set(runner.x * 0.45, Math.max(2.4, runner.y + 2.8), runner.z + 5.6);
        camera.lookAt(runner.x * 0.6, runner.y + 0.2, runner.z - 6);
        r.render(scene, camera);
        ctx.drawImage(glCanvas, 0, 0, 360, 360);
      } else {
        for (const p of pads) {
          const dz = runner.z - p.z;
          if (dz < -1 || dz > 26) continue;
          const sc = 1 / (1 + dz * 0.14);
          const sx = 180 + (p.x - runner.x) * 32 * sc;
          const sy = 220 - dz * 7 - p.y * 16 * sc;
          box(sx - (p.w * 16 * sc), sy, p.w * 32 * sc, 12 * sc, p.kind === "crumble" ? red : p.kind === "boost" ? yellow : mint, 3);
        }
        box(168, 210 - runner.y * 16, 24, 24, yellow, 4);
      }

      if (combo > 1) {
        box(116, 12, 128, 24, "#161529d8", 6);
        label("Center x" + combo, 180, 24, yellow, 12);
      }
    },
    cleanup() {
      disposeScene(scene);
    },
  });

  return "Steer left/right in 3D and double-jump across floating sky platforms! Gold pads launch higher, coral pads crumble.";
}

export function build3DGame(id, api) {
  if (id === 20) return buildRooftopCourier(api);
  if (id === 21) return buildTiltLabyrinth(api);
  if (id === 22) return buildSkyhopper3D(api);
  return null;
}
